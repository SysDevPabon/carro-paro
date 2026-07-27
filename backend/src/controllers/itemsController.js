const pool = require('../config/db');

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
      laboratorio, reg_sanitario, num_lote, fecha_vencimiento
    } = req.body;
    const result = await pool.query(`
      INSERT INTO items_carro 
        (equipo_id, codigo, nombre, cantidad, tipo, alto_riesgo, clase_lassa, 
         tipo_riesgo, laboratorio, reg_sanitario, num_lote, fecha_vencimiento)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *
    `, [equipo_id, codigo, nombre, cantidad, tipo, alto_riesgo, clase_lassa,
        tipo_riesgo, laboratorio, reg_sanitario, num_lote, fecha_vencimiento]);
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
      laboratorio, reg_sanitario, num_lote, fecha_vencimiento
    } = req.body;
    const result = await pool.query(`
      UPDATE items_carro SET
        codigo=$1, nombre=$2, cantidad=$3, tipo=$4, alto_riesgo=$5,
        clase_lassa=$6, tipo_riesgo=$7, laboratorio=$8, reg_sanitario=$9,
        num_lote=$10, fecha_vencimiento=$11
      WHERE id=$12 RETURNING *
    `, [codigo, nombre, cantidad, tipo, alto_riesgo, clase_lassa,
        tipo_riesgo, laboratorio, reg_sanitario, num_lote, fecha_vencimiento, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });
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
    res.json({ mensaje: 'Item eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Items por vencer (próximos 30 días)
const getItemsPorVencer = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.*, e.nombre as equipo_nombre, e.tipo as equipo_tipo
      FROM items_carro i
      LEFT JOIN equipos_emergencia e ON i.equipo_id = e.id
      WHERE i.fecha_vencimiento IS NOT NULL
        AND i.fecha_vencimiento <= NOW() + INTERVAL '30 days'
        AND i.fecha_vencimiento >= NOW()
      ORDER BY i.fecha_vencimiento ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getItemsByEquipo, getItemById, createItem, updateItem, deleteItem, getItemsPorVencer };