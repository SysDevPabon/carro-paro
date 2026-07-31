const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const SELECT_VERIF = `
  SELECT v.*,
    e.nombre AS equipo_nombre, e.tipo AS equipo_tipo, e.ubicacion,
    s.nombre AS servicio_nombre,
    u1.nombre AS usuario_entrega_nombre,
    u2.nombre AS usuario_recepcion_nombre,
    f1.nombre AS responsable_farmacia_nombre,
    f2.nombre AS responsable_servicio_nombre,
    f3.nombre AS jefe_servicio_nombre
  FROM verificaciones v
  LEFT JOIN equipos_emergencia e ON v.equipo_id = e.id
  LEFT JOIN servicios s ON e.servicio_id = s.id
  LEFT JOIN usuarios u1 ON v.usuario_entrega = u1.id
  LEFT JOIN usuarios u2 ON v.usuario_recepcion = u2.id
  LEFT JOIN usuarios f1 ON v.responsable_farmacia = f1.id
  LEFT JOIN usuarios f2 ON v.responsable_servicio = f2.id
  LEFT JOIN usuarios f3 ON v.jefe_servicio = f3.id
`;

const getVerificaciones = async (req, res) => {
  try {
    const result = await pool.query(`${SELECT_VERIF} ORDER BY v.fecha_hora DESC`);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getVerificacionesByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(
      `${SELECT_VERIF} WHERE v.equipo_id = $1 ORDER BY v.fecha_hora DESC`, [equipo_id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getVerificacionById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`${SELECT_VERIF} WHERE v.id = $1`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Verificación no encontrada' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getVerificacionesHoy = async (req, res) => {
  try {
    const result = await pool.query(
      `${SELECT_VERIF} WHERE DATE(v.fecha_hora) = CURRENT_DATE ORDER BY v.fecha_hora DESC`
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Última verificación de un equipo — la que se usa para el reporte impreso
const getUltimaVerificacion = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(
      `${SELECT_VERIF} WHERE v.equipo_id = $1 ORDER BY v.fecha_hora DESC LIMIT 1`, [equipo_id]
    );
    res.json(result.rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createVerificacion = async (req, res) => {
  try {
    const {
      equipo_id, usuario_entrega, usuario_recepcion,
      tipo, estado_carro, num_candado, observaciones,
      items_pendientes, justificacion,
      responsable_farmacia, responsable_servicio, jefe_servicio
    } = req.body;

   if (items_pendientes) {
      const just = (justificacion || '').trim();
      const triviales = ['ninguna', 'ninguno', 'na', 'n/a', 'nada', 'no', 'sin novedad', 'ok', '-', '.'];
      if (!just) {
        return res.status(400).json({
          error: 'Debe ingresar una justificación cuando hay items pendientes de reposición'
        });
      }
      if (triviales.includes(just.toLowerCase()) || just.length < 20) {
        return res.status(400).json({
          error: 'La justificación debe describir la novedad y las acciones tomadas (mínimo 20 caracteres)'
        });
      }
    }
    const result = await pool.query(`
      INSERT INTO verificaciones
        (equipo_id, usuario_entrega, usuario_recepcion, tipo, estado_carro,
         num_candado, observaciones, items_pendientes, justificacion,
         responsable_farmacia, responsable_servicio, jefe_servicio)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *
    `, [equipo_id, usuario_entrega, usuario_recepcion, tipo, estado_carro,
        num_candado, observaciones, items_pendientes || false, justificacion,
        responsable_farmacia || null, responsable_servicio || null, jefe_servicio || null]);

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

module.exports = {
  getVerificaciones, getVerificacionesByEquipo, getVerificacionById,
  createVerificacion, getVerificacionesHoy, getUltimaVerificacion
};