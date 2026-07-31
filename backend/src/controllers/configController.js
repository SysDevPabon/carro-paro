const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

// Todos los formatos configurados
const getConfigs = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM config_documento WHERE activo = true ORDER BY clave ASC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Un formato por su clave
const getConfigByClave = async (req, res) => {
  try {
    const { clave } = req.params;
    const result = await pool.query(
      'SELECT * FROM config_documento WHERE clave = $1 AND activo = true LIMIT 1',
      [clave]
    );
    res.json(result.rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar un formato
const updateConfig = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      proceso, titulo, codigo, version,
      fecha_formato, nombre_institucion, logo_url
    } = req.body;

    const result = await pool.query(`
      UPDATE config_documento SET
        proceso=$1, titulo=$2, codigo=$3, version=$4,
        fecha_formato=$5, nombre_institucion=$6, logo_url=$7, updated_at=NOW()
      WHERE id=$8 RETURNING *
    `, [proceso, titulo, codigo, version, fecha_formato || null,
        nombre_institucion, logo_url, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Formato no encontrado' });
    }

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'EDITAR', 'config',
      `Actualizó formato ${codigo} versión ${version}`, ip
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getConfigs, getConfigByClave, updateConfig };