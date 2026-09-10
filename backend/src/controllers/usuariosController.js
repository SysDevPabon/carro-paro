const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const SELECT_USUARIO = `
  SELECT u.id, u.nombre, u.cedula, u.email, u.rol, u.activo, u.created_at,
    u.empresa_id, e.nombre AS empresa_nombre
  FROM usuarios u
  LEFT JOIN empresas e ON u.empresa_id = e.id
`;

// Obtener todos los usuarios
const getUsuarios = async (req, res) => {
  try {
    const result = await pool.query(`${SELECT_USUARIO} ORDER BY u.created_at DESC`);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Obtener usuario por ID
const getUsuarioById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`${SELECT_USUARIO} WHERE u.id = $1`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Crear usuario
const createUsuario = async (req, res) => {
  try {
    const { nombre, cedula, email, password, rol, empresa_id } = req.body;

    if (rol === 'enfermeria' && !empresa_id) {
      return res.status(400).json({ error: 'El personal de enfermería debe tener una empresa asignada' });
    }

    const existe = await pool.query('SELECT id FROM usuarios WHERE cedula = $1', [cedula]);
    if (existe.rows.length > 0) {
      return res.status(400).json({ error: 'La cédula ya está registrada' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO usuarios (nombre, cedula, email, password, rol, empresa_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, nombre, cedula, email, rol, activo, empresa_id',
      [nombre, cedula, email, passwordHash, rol, empresa_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar usuario
const updateUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, cedula, email, rol, activo, empresa_id } = req.body;

    if (rol === 'enfermeria' && !empresa_id) {
      return res.status(400).json({ error: 'El personal de enfermería debe tener una empresa asignada' });
    }

    const result = await pool.query(
      'UPDATE usuarios SET nombre=$1, cedula=$2, email=$3, rol=$4, activo=$5, empresa_id=$6 WHERE id=$7 RETURNING id, nombre, cedula, email, rol, activo, empresa_id',
      [nombre, cedula, email, rol, activo, empresa_id || null, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Cambiar contraseña
const cambiarPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query('UPDATE usuarios SET password=$1 WHERE id=$2', [passwordHash, id]);
    res.json({ mensaje: 'Contraseña actualizada correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Activar/desactivar usuario
const toggleActivo = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE usuarios SET activo = NOT activo WHERE id=$1 RETURNING id, nombre, activo',
      [id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Lista simple para selectores (nombre y rol, sin datos sensibles)
const getUsuariosSelector = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nombre, rol FROM usuarios WHERE activo = true ORDER BY nombre ASC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getUsuarios, getUsuarioById, createUsuario, updateUsuario,
  cambiarPassword, toggleActivo, getUsuariosSelector
};