const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const getEmpresas = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM empresas WHERE activo = true ORDER BY nombre ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createEmpresa = async (req, res) => {
  try {
    const { nombre } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre de la empresa es obligatorio' });
    }
    const result = await pool.query(
      'INSERT INTO empresas (nombre) VALUES ($1) RETURNING *',
      [nombre.trim()]
    );

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'empresas', `Creó empresa: ${nombre.trim()}`, ip);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Ya existe una empresa con ese nombre' });
    }
    res.status(500).json({ error: error.message });
  }
};

const updateEmpresa = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, activo } = req.body;
    const result = await pool.query(
      'UPDATE empresas SET nombre=$1, activo=$2 WHERE id=$3 RETURNING *',
      [nombre.trim(), activo, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Empresa no encontrada' });

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'empresas', `Editó empresa: ${nombre.trim()}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Ya existe una empresa con ese nombre' });
    }
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getEmpresas, createEmpresa, updateEmpresa };