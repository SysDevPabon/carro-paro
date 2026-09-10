const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');
const obtenerEmpresaFiltro = require('../utils/empresaFiltro');

const SELECT_MOV = `
  SELECT m.*,
    i.nombre AS item_nombre, i.codigo AS item_codigo,
    i.presentacion, i.unidad_medida, i.reg_sanitario,
    l.num_lote, l.fecha_vencimiento,
    e.nombre AS equipo_nombre,
    u.nombre AS usuario_nombre,
    (SELECT COUNT(*)::int FROM reposiciones r WHERE r.movimiento_id = m.id) AS tiene_reposicion
  FROM movimientos m
  LEFT JOIN items_carro i ON m.item_id = i.id
  LEFT JOIN items_lotes l ON m.lote_id = l.id
  LEFT JOIN equipos_emergencia e ON m.equipo_id = e.id
  LEFT JOIN servicios s ON e.servicio_id = s.id
  LEFT JOIN usuarios u ON m.usuario_id = u.id
`;

const getMovimientos = async (req, res) => {
  try {
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = [];
    let where = '';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      where = 'WHERE s.empresa_id = $1';
    }
    const result = await pool.query(`${SELECT_MOV} ${where} ORDER BY m.fecha_hora DESC`, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getMovimientosByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(
      `${SELECT_MOV} WHERE m.equipo_id = $1 ORDER BY m.fecha_hora DESC`, [equipo_id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getMovimientoById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`${SELECT_MOV} WHERE m.id = $1`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Movimiento no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Movimientos sin reposición registrada
const getMovimientosPendientes = async (req, res) => {
  try {
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = [];
    let condicionEmpresa = '';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      condicionEmpresa = 'AND s.empresa_id = $1';
    }

    const result = await pool.query(`
         SELECT m.id, m.folio, m.equipo_id, m.item_id, m.lote_id, m.usuario_id,
             m.cantidad_usada, m.descripcion, m.fecha_hora,
             i.nombre AS item_nombre, i.presentacion, i.unidad_medida,
             i.reg_sanitario,
             l.num_lote,
             e.nombre AS equipo_nombre,
             u.nombre AS usuario_nombre
      FROM movimientos m
      LEFT JOIN items_carro i ON i.id = m.item_id
      LEFT JOIN items_lotes l ON l.id = m.lote_id
      LEFT JOIN equipos_emergencia e ON e.id = m.equipo_id
      LEFT JOIN servicios s ON e.servicio_id = s.id
      LEFT JOIN usuarios u ON u.id = m.usuario_id
      WHERE NOT EXISTS (
        SELECT 1 FROM reposiciones r WHERE r.movimiento_id = m.id
      )
      ${condicionEmpresa}
      ORDER BY m.fecha_hora ASC
    `, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error en getMovimientosPendientes:', error.message);
    res.status(500).json({ error: error.message });
  }
};

// Registrar uso — descuenta de un lote específico
const createMovimiento = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      equipo_id, lote_id, usuario_id, cantidad_usada,
      descripcion, nombre_paciente, observaciones
    } = req.body;

    if (!lote_id) {
      return res.status(400).json({ error: 'Debe seleccionar el lote del que se usó el producto' });
    }

    await client.query('BEGIN');

    const lote = await client.query(`
      SELECT l.id, l.item_id, l.num_lote, l.cantidad, i.nombre, i.unidad_medida
      FROM items_lotes l
      JOIN items_carro i ON i.id = l.item_id
      WHERE l.id = $1
      FOR UPDATE OF l
    `, [lote_id]);

    if (lote.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Lote no encontrado' });
    }

    const { item_id, num_lote, cantidad, nombre, unidad_medida } = lote.rows[0];

    if (cantidad < cantidad_usada) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Cantidad insuficiente en el lote ${num_lote}. Disponible: ${cantidad}`
      });
    }

    const movimiento = await client.query(`
      INSERT INTO movimientos
        (equipo_id, item_id, lote_id, usuario_id, cantidad_usada,
         descripcion, nombre_paciente, observaciones)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [equipo_id, item_id, lote_id, usuario_id, cantidad_usada,
        descripcion, nombre_paciente || null, observaciones || null]);

    await client.query(
      'UPDATE items_lotes SET cantidad = cantidad - $1 WHERE id = $2',
      [cantidad_usada, lote_id]
    );

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'movimientos',
      `Usó ${cantidad_usada} ${unidad_medida} de ${nombre} (lote ${num_lote})`, ip
    );

    res.status(201).json(movimiento.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getMovimientos, getMovimientosByEquipo, createMovimiento,
  getMovimientoById, getMovimientosPendientes
};