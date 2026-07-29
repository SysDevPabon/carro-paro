const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const getMovimientos = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, 
        i.nombre as item_nombre, i.codigo as item_codigo,
        e.nombre as equipo_nombre,
        u.nombre as usuario_nombre
      FROM movimientos m
      LEFT JOIN items_carro i ON m.item_id = i.id
      LEFT JOIN equipos_emergencia e ON m.equipo_id = e.id
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      ORDER BY m.fecha_hora DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getMovimientosByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(`
      SELECT m.*, 
        i.nombre as item_nombre, i.codigo as item_codigo,
        u.nombre as usuario_nombre
      FROM movimientos m
      LEFT JOIN items_carro i ON m.item_id = i.id
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.equipo_id = $1
      ORDER BY m.fecha_hora DESC
    `, [equipo_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createMovimiento = async (req, res) => {
  const client = await pool.connect();
  try {
    const { equipo_id, item_id, usuario_id, cantidad_usada, descripcion } = req.body;
    await client.query('BEGIN');

    const item = await client.query('SELECT cantidad, nombre FROM items_carro WHERE id = $1', [item_id]);
    if (item.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });
    if (item.rows[0].cantidad < cantidad_usada) {
      return res.status(400).json({ error: 'Cantidad insuficiente en inventario' });
    }

    const movimiento = await client.query(`
      INSERT INTO movimientos (equipo_id, item_id, usuario_id, cantidad_usada, descripcion)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [equipo_id, item_id, usuario_id, cantidad_usada, descripcion]);

    await client.query(
      'UPDATE items_carro SET cantidad = cantidad - $1 WHERE id = $2',
      [cantidad_usada, item_id]
    );

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'movimientos',
      `Registró uso de ${cantidad_usada} unidades de ${item.rows[0].nombre}: ${descripcion}`, ip
    );

    res.status(201).json(movimiento.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

const getMovimientoById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT m.*, 
        i.nombre as item_nombre, i.codigo as item_codigo,
        e.nombre as equipo_nombre,
        u.nombre as usuario_nombre
      FROM movimientos m
      LEFT JOIN items_carro i ON m.item_id = i.id
      LEFT JOIN equipos_emergencia e ON m.equipo_id = e.id
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.id = $1
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Movimiento no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getMovimientos, getMovimientosByEquipo, createMovimiento, getMovimientoById };