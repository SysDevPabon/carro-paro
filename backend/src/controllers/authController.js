const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const registrarAuditoria = require('../config/auditoria');

// Login con cédula
const login = async (req, res) => {
  try {
    const { cedula, password } = req.body;

    const result = await pool.query(`
      SELECT u.*, e.nombre AS empresa_nombre
      FROM usuarios u
      LEFT JOIN empresas e ON u.empresa_id = e.id
      WHERE u.cedula = $1 AND u.activo = true
    `, [cedula]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const usuario = result.rows[0];

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const token = jwt.sign(
      { id: usuario.id, nombre: usuario.nombre, cedula: usuario.cedula, rol: usuario.rol, empresa_id: usuario.empresa_id },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(usuario.id, 'LOGIN', 'auth', `Inicio de sesión exitoso`, ip);

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        cedula: usuario.cedula,
        email: usuario.email,
        rol: usuario.rol,
        empresa_id: usuario.empresa_id,
        empresa_nombre: usuario.empresa_nombre
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Perfil del usuario autenticado
const perfil = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.nombre, u.cedula, u.email, u.rol, u.activo, u.empresa_id, e.nombre AS empresa_nombre
      FROM usuarios u
      LEFT JOIN empresas e ON u.empresa_id = e.id
      WHERE u.id = $1
    `, [req.usuario.id]);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { login, perfil };