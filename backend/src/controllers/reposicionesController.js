const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const getReposiciones = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*,
        i.nombre as item_nombre, i.codigo as item_codigo,
        e.nombre as equipo_nombre,
        u.nombre as usuario_nombre,
        m.descripcion as movimiento_descripcion
      FROM reposiciones r
      LEFT JOIN items_carro i ON r.item_id = i.id
      LEFT JOIN movimientos m ON r.movimiento_id = m.id
      LEFT JOIN equipos_emergencia e ON m.equipo_id = e.id
      LEFT JOIN usuarios u ON r.usuario_id = u.id
      ORDER BY r.fecha_hora DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getReposicionById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT r.*,
        i.nombre as item_nombre, i.codigo as item_codigo,
        u.nombre as usuario_nombre
      FROM reposiciones r
      LEFT JOIN items_carro i ON r.item_id = i.id
      LEFT JOIN usuarios u ON r.usuario_id = u.id
      WHERE r.id = $1
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Reposicion no encontrada' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createReposicion = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      movimiento_id, item_id, usuario_id, cantidad,
      laboratorio, reg_sanitario, num_lote, fecha_vencimiento
    } = req.body;

    await client.query('BEGIN');

    const reposicion = await client.query(`
      INSERT INTO reposiciones 
        (movimiento_id, item_id, usuario_id, cantidad, laboratorio, reg_sanitario, num_lote, fecha_vencimiento)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
    `, [movimiento_id, item_id, usuario_id, cantidad, laboratorio, reg_sanitario, num_lote, fecha_vencimiento]);

    const item = await client.query('SELECT nombre FROM items_carro WHERE id = $1', [item_id]);

    await client.query(`
      UPDATE items_carro SET 
        cantidad = cantidad + $1,
        laboratorio = $2,
        reg_sanitario = $3,
        num_lote = $4,
        fecha_vencimiento = $5
      WHERE id = $6
    `, [cantidad, laboratorio, reg_sanitario, num_lote, fecha_vencimiento, item_id]);

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'reposiciones',
      `Repuso ${cantidad} unidades de ${item.rows[0].nombre}`, ip
    );

    res.status(201).json(reposicion.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

const getReposicionesByMovimiento = async (req, res) => {
  try {
    const { movimiento_id } = req.params;
    const result = await pool.query(`
      SELECT r.*,
        i.nombre as item_nombre,
        u.nombre as usuario_nombre
      FROM reposiciones r
      LEFT JOIN items_carro i ON r.item_id = i.id
      LEFT JOIN usuarios u ON r.usuario_id = u.id
      WHERE r.movimiento_id = $1
      ORDER BY r.fecha_hora DESC
    `, [movimiento_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getReposiciones, getReposicionById, createReposicion, getReposicionesByMovimiento };