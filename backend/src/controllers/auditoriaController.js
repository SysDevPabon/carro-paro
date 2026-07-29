const pool = require('../config/db');

const getAuditoria = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.*,
        u.nombre as usuario_nombre,
        u.cedula as usuario_cedula,
        u.rol as usuario_rol
      FROM auditoria a
      LEFT JOIN usuarios u ON a.usuario_id = u.id
      ORDER BY a.fecha_hora DESC
      LIMIT 500
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getAuditoriaByUsuario = async (req, res) => {
  try {
    const { usuario_id } = req.params;
    const result = await pool.query(`
      SELECT a.*,
        u.nombre as usuario_nombre,
        u.cedula as usuario_cedula
      FROM auditoria a
      LEFT JOIN usuarios u ON a.usuario_id = u.id
      WHERE a.usuario_id = $1
      ORDER BY a.fecha_hora DESC
    `, [usuario_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getAuditoriaByModulo = async (req, res) => {
  try {
    const { modulo } = req.params;
    const result = await pool.query(`
      SELECT a.*,
        u.nombre as usuario_nombre
      FROM auditoria a
      LEFT JOIN usuarios u ON a.usuario_id = u.id
      WHERE a.modulo = $1
      ORDER BY a.fecha_hora DESC
    `, [modulo]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getAuditoria, getAuditoriaByUsuario, getAuditoriaByModulo };