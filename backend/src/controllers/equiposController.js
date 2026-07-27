const pool = require('../config/db');

// Obtener todos los equipos
const getEquipos = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*, s.nombre as servicio_nombre 
      FROM equipos_emergencia e
      LEFT JOIN servicios s ON e.servicio_id = s.id
      ORDER BY e.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Obtener equipo por ID
const getEquipoById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT e.*, s.nombre as servicio_nombre 
      FROM equipos_emergencia e
      LEFT JOIN servicios s ON e.servicio_id = s.id
      WHERE e.id = $1
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Crear equipo
const createEquipo = async (req, res) => {
  try {
    const { servicio_id, nombre, ubicacion, tipo, num_candado } = req.body;
    const result = await pool.query(`
      INSERT INTO equipos_emergencia (servicio_id, nombre, ubicacion, tipo, num_candado)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [servicio_id, nombre, ubicacion, tipo, num_candado]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar equipo
const updateEquipo = async (req, res) => {
  try {
    const { id } = req.params;
    const { servicio_id, nombre, ubicacion, tipo, num_candado, estado, activo } = req.body;
    const result = await pool.query(`
      UPDATE equipos_emergencia 
      SET servicio_id=$1, nombre=$2, ubicacion=$3, tipo=$4, num_candado=$5, estado=$6, activo=$7
      WHERE id=$8 RETURNING *
    `, [servicio_id, nombre, ubicacion, tipo, num_candado, estado, activo, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar equipo
const deleteEquipo = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM equipos_emergencia WHERE id = $1', [id]);
    res.json({ mensaje: 'Equipo eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Abrir o cerrar equipo
const cambiarEstado = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, num_candado } = req.body;
    const result = await pool.query(`
      UPDATE equipos_emergencia 
      SET estado=$1, num_candado=$2
      WHERE id=$3 RETURNING *
    `, [estado, num_candado, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getEquipos, getEquipoById, createEquipo, updateEquipo, deleteEquipo, cambiarEstado };