const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

// Historial de mantenimientos de un equipo biomédico
const getMantenimientosByEquipo = async (req, res) => {
  try {
    const { equipo_biomedico_id } = req.params;
    const result = await pool.query(`
      SELECT m.*, u.nombre AS usuario_nombre
      FROM equipos_biomedicos_mantenimientos m
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.equipo_biomedico_id = $1
      ORDER BY m.fecha_mantenimiento DESC
    `, [equipo_biomedico_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Próximos mantenimientos/calibraciones — una alerta independiente por cada tipo,
// para que un mantenimiento reciente no oculte una calibración vencida (o al revés)
const getProximosMantenimientos = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, eb.nombre AS equipo_biomedico_nombre, eb.serial
      FROM equipos_biomedicos_mantenimientos m
      JOIN equipos_biomedicos eb ON m.equipo_biomedico_id = eb.id
      WHERE m.proxima_fecha IS NOT NULL
        AND m.proxima_fecha <= NOW() + INTERVAL '2 months'
        AND m.id IN (
          SELECT DISTINCT ON (equipo_biomedico_id, tipo) id
          FROM equipos_biomedicos_mantenimientos
          ORDER BY equipo_biomedico_id, tipo, fecha_mantenimiento DESC
        )
      ORDER BY m.proxima_fecha ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createMantenimiento = async (req, res) => {
  try {
    const { equipo_biomedico_id, fecha_mantenimiento, tipo, descripcion, proxima_fecha } = req.body;
    if (!equipo_biomedico_id || !fecha_mantenimiento) {
      return res.status(400).json({ error: 'El equipo biomédico y la fecha son obligatorios' });
    }
    const result = await pool.query(`
      INSERT INTO equipos_biomedicos_mantenimientos
        (equipo_biomedico_id, fecha_mantenimiento, tipo, descripcion, proxima_fecha, usuario_id)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `, [equipo_biomedico_id, fecha_mantenimiento, tipo || null, descripcion || null, proxima_fecha || null, req.usuario.id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'mantenimientos', `Registró mantenimiento en equipo biomédico ID: ${equipo_biomedico_id}`, ip);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getMantenimientosByEquipo, getProximosMantenimientos, createMantenimiento };