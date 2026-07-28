const express = require('express');
const router = express.Router();
const {
  getUsuarios,
  getUsuarioById,
  createUsuario,
  updateUsuario,
  cambiarPassword,
  toggleActivo
} = require('../controllers/usuariosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, verificarRol('admin'), getUsuarios);
router.get('/:id', verificarToken, verificarRol('admin'), getUsuarioById);
router.post('/', verificarToken, verificarRol('admin'), createUsuario);
router.put('/:id', verificarToken, verificarRol('admin'), updateUsuario);
router.patch('/:id/password', verificarToken, verificarRol('admin'), cambiarPassword);
router.patch('/:id/toggle', verificarToken, verificarRol('admin'), toggleActivo);

module.exports = router;