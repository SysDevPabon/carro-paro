const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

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

const createEquipo = async (req, res) => {
  try {
    const { servicio_id, nombre, ubicacion, tipo, num_candado } = req.body;
    const result = await pool.query(`
      INSERT INTO equipos_emergencia (servicio_id, nombre, ubicacion, tipo, num_candado)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [servicio_id, nombre, ubicacion, tipo, num_candado]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'equipos', `Creó equipo: ${nombre}`, ip);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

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

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'equipos', `Editó equipo: ${nombre}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteEquipo = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM equipos_emergencia WHERE id = $1', [id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ELIMINAR', 'equipos', `Eliminó equipo ID: ${id}`, ip);

    res.json({ mensaje: 'Equipo eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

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

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ESTADO', 'equipos', `Cambió estado a ${estado} equipo ID: ${id}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getEquipos, getEquipoById, createEquipo, updateEquipo, deleteEquipo, cambiarEstado };