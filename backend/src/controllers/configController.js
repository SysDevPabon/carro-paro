const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

// Obtener la configuración activa del documento
const getConfig = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM config_documento WHERE activo = true ORDER BY updated_at DESC LIMIT 1'
    );
    res.json(result.rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar la configuración
const updateConfig = async (req, res) => {
  try {
    const { id } = req.params;
    const { proceso, titulo, codigo, version, fecha_formato, nombre_institucion, logo_url } = req.body;

    const result = await pool.query(`
      UPDATE config_documento SET
        proceso=$1, titulo=$2, codigo=$3, version=$4,
        fecha_formato=$5, nombre_institucion=$6, logo_url=$7, updated_at=NOW()
      WHERE id=$8 RETURNING *
    `, [proceso, titulo, codigo, version, fecha_formato || null, nombre_institucion, logo_url, id]);

    if (result.rows.length === 0) return res.status(404).json({ error: 'Configuración no encontrada' });

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'EDITAR', 'config',
      `Actualizó encabezado del formato: ${codigo} v${version}`, ip
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getConfig, updateConfig };