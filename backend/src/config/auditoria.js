const pool = require('./db');

const registrarAuditoria = async (usuario_id, accion, modulo, descripcion, ip) => {
  try {
    await pool.query(
      'INSERT INTO auditoria (usuario_id, accion, modulo, descripcion, ip) VALUES ($1, $2, $3, $4, $5)',
      [usuario_id, accion, modulo, descripcion, ip]
    );
  } catch (error) {
    console.error('Error registrando auditoría:', error.message);
  }
};

module.exports = registrarAuditoria;