const express = require('express');
const router = express.Router();
const {
  getUsuarios,
  getUsuarioById,
  createUsuario,
  updateUsuario,
  cambiarPassword,
  toggleActivo,
  getUsuariosSelector
} = require('../controllers/usuariosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

// Lista simple para selectores — cualquier usuario autenticado
router.get('/selector', verificarToken, getUsuariosSelector);

// Gestión completa — solo admin
router.get('/', verificarToken, verificarRol('admin'), getUsuarios);
router.get('/:id', verificarToken, verificarRol('admin'), getUsuarioById);
router.post('/', verificarToken, verificarRol('admin'), createUsuario);
router.put('/:id', verificarToken, verificarRol('admin'), updateUsuario);
router.patch('/:id/password', verificarToken, verificarRol('admin'), cambiarPassword);
router.patch('/:id/toggle', verificarToken, verificarRol('admin'), toggleActivo);

module.exports = router;