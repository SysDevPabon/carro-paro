const pool = require('../config/db');

// Obtener todos los servicios
const getServicios = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM servicios ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Obtener un servicio por ID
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

// Crear servicio
const createServicio = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    const result = await pool.query(
      'INSERT INTO servicios (nombre, descripcion) VALUES ($1, $2) RETURNING *',
      [nombre, descripcion]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar servicio
const updateServicio = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, activo } = req.body;
    const result = await pool.query(
      'UPDATE servicios SET nombre=$1, descripcion=$2, activo=$3 WHERE id=$4 RETURNING *',
      [nombre, descripcion, activo, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Servicio no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar servicio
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