const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const getVerificaciones = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.*,
        e.nombre as equipo_nombre, e.tipo as equipo_tipo,
        u1.nombre as usuario_entrega_nombre,
        u2.nombre as usuario_recepcion_nombre
      FROM verificaciones v
      LEFT JOIN equipos_emergencia e ON v.equipo_id = e.id
      LEFT JOIN usuarios u1 ON v.usuario_entrega = u1.id
      LEFT JOIN usuarios u2 ON v.usuario_recepcion = u2.id
      ORDER BY v.fecha_hora DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getVerificacionesByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(`
      SELECT v.*,
        u1.nombre as usuario_entrega_nombre,
        u2.nombre as usuario_recepcion_nombre
      FROM verificaciones v
      LEFT JOIN usuarios u1 ON v.usuario_entrega = u1.id
      LEFT JOIN usuarios u2 ON v.usuario_recepcion = u2.id
      WHERE v.equipo_id = $1
      ORDER BY v.fecha_hora DESC
    `, [equipo_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getVerificacionById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT v.*,
        e.nombre as equipo_nombre,
        u1.nombre as usuario_entrega_nombre,
        u2.nombre as usuario_recepcion_nombre
      FROM verificaciones v
      LEFT JOIN equipos_emergencia e ON v.equipo_id = e.id
      LEFT JOIN usuarios u1 ON v.usuario_entrega = u1.id
      LEFT JOIN usuarios u2 ON v.usuario_recepcion = u2.id
      WHERE v.id = $1
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Verificacion no encontrada' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createVerificacion = async (req, res) => {
  try {
    const {
      equipo_id, usuario_entrega, usuario_recepcion,
      tipo, estado_carro, num_candado, observaciones,
      items_pendientes, justificacion
    } = req.body;

    if (items_pendientes && !justificacion) {
      return res.status(400).json({
        error: 'Debe ingresar una justificación cuando hay items pendientes de reposición'
      });
    }

    const result = await pool.query(`
      INSERT INTO verificaciones 
        (equipo_id, usuario_entrega, usuario_recepcion, tipo, estado_carro, 
         num_candado, observaciones, items_pendientes, justificacion)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
    `, [equipo_id, usuario_entrega, usuario_recepcion, tipo, estado_carro,
        num_candado, observaciones, items_pendientes || false, justificacion]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'verificaciones',
      `Registró verificación ${tipo} - estado: ${estado_carro} - pendientes: ${items_pendientes ? 'Sí' : 'No'}`, ip
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getVerificacionesHoy = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.*,
        e.nombre as equipo_nombre,
        u1.nombre as usuario_entrega_nombre,
        u2.nombre as usuario_recepcion_nombre
      FROM verificaciones v
      LEFT JOIN equipos_emergencia e ON v.equipo_id = e.id
      LEFT JOIN usuarios u1 ON v.usuario_entrega = u1.id
      LEFT JOIN usuarios u2 ON v.usuario_recepcion = u2.id
      WHERE DATE(v.fecha_hora) = CURRENT_DATE
      ORDER BY v.fecha_hora DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getVerificaciones, getVerificacionesByEquipo, getVerificacionById, createVerificacion, getVerificacionesHoy };