const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const registrarAuditoria = require('../config/auditoria');

// Login con cédula
const login = async (req, res) => {
  try {
    const { cedula, password } = req.body;

    const result = await pool.query(
      'SELECT * FROM usuarios WHERE cedula = $1 AND activo = true',
      [cedula]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const usuario = result.rows[0];

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const token = jwt.sign(
      { id: usuario.id, nombre: usuario.nombre, cedula: usuario.cedula, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Registrar auditoría
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(usuario.id, 'LOGIN', 'auth', `Inicio de sesión exitoso`, ip);

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        cedula: usuario.cedula,
        email: usuario.email,
        rol: usuario.rol
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Perfil del usuario autenticado
const perfil = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nombre, cedula, email, rol, activo FROM usuarios WHERE id = $1',
      [req.usuario.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { login, perfil };