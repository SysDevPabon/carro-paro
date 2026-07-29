const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

// Obtener todos los items de un equipo
const getItemsByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(
      'SELECT * FROM items_carro WHERE equipo_id = $1 ORDER BY nombre ASC',
      [equipo_id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Obtener un item por ID
const getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM items_carro WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Crear item
const createItem = async (req, res) => {
  try {
    const {
      equipo_id, codigo, nombre, cantidad, tipo,
      alto_riesgo, clase_lassa, tipo_riesgo,
      laboratorio, reg_sanitario, num_lote,
      fecha_vencimiento, stock_minimo
    } = req.body;
    const result = await pool.query(`
      INSERT INTO items_carro 
        (equipo_id, codigo, nombre, cantidad, tipo, alto_riesgo, clase_lassa, 
         tipo_riesgo, laboratorio, reg_sanitario, num_lote, fecha_vencimiento, stock_minimo)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *
    `, [equipo_id, codigo, nombre, cantidad, tipo, alto_riesgo, clase_lassa,
        tipo_riesgo, laboratorio, reg_sanitario, num_lote, fecha_vencimiento, stock_minimo || 1]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'items', `Creó item: ${nombre}`, ip);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar item
const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      codigo, nombre, cantidad, tipo,
      alto_riesgo, clase_lassa, tipo_riesgo,
      laboratorio, reg_sanitario, num_lote,
      fecha_vencimiento, stock_minimo
    } = req.body;
    const result = await pool.query(`
      UPDATE items_carro SET
        codigo=$1, nombre=$2, cantidad=$3, tipo=$4, alto_riesgo=$5,
        clase_lassa=$6, tipo_riesgo=$7, laboratorio=$8, reg_sanitario=$9,
        num_lote=$10, fecha_vencimiento=$11, stock_minimo=$12
      WHERE id=$13 RETURNING *
    `, [codigo, nombre, cantidad, tipo, alto_riesgo, clase_lassa,
        tipo_riesgo, laboratorio, reg_sanitario, num_lote,
        fecha_vencimiento, stock_minimo || 1, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'items', `Editó item: ${nombre}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar item
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM items_carro WHERE id = $1', [id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ELIMINAR', 'items', `Eliminó item ID: ${id}`, ip);

    res.json({ mensaje: 'Item eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Items por vencer (próximos 4 meses)
const getItemsPorVencer = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.*, e.nombre as equipo_nombre, e.tipo as equipo_tipo
      FROM items_carro i
      LEFT JOIN equipos_emergencia e ON i.equipo_id = e.id
      WHERE i.fecha_vencimiento IS NOT NULL
        AND i.fecha_vencimiento <= NOW() + INTERVAL '4 months'
        AND i.fecha_vencimiento >= NOW()
      ORDER BY i.fecha_vencimiento ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Items bajo stock mínimo
const getItemsBajoStock = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.*, e.nombre as equipo_nombre, e.tipo as equipo_tipo
      FROM items_carro i
      LEFT JOIN equipos_emergencia e ON i.equipo_id = e.id
      WHERE i.cantidad <= i.stock_minimo
      ORDER BY i.cantidad ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getItemsByEquipo, getItemById, createItem,
  updateItem, deleteItem, getItemsPorVencer, getItemsBajoStock
};