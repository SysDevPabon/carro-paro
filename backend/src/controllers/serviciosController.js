const pool = require('../config/db');

const getServicios = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM servicios ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getServicioById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM servicios WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Servicio no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createServicio = async (req, res) => {
  try {
    const { nombre, descripcion, sede_id, empresa_id } = req.body;
    const result = await pool.query(
      'INSERT INTO servicios (nombre, descripcion, sede_id, empresa_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [nombre, descripcion, sede_id || null, empresa_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateServicio = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, activo, sede_id, empresa_id } = req.body;
    const result = await pool.query(
      'UPDATE servicios SET nombre=$1, descripcion=$2, activo=$3, sede_id=$4, empresa_id=$5 WHERE id=$6 RETURNING *',
      [nombre, descripcion, activo, sede_id || null, empresa_id || null, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Servicio no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteServicio = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM servicios WHERE id = $1', [id]);
    res.json({ mensaje: 'Servicio eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getServicios, getServicioById, createServicio, updateServicio, deleteServicio };