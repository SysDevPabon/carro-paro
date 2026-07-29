const express = require('express');
const router = express.Router();
const {
  getVerificaciones,
  getVerificacionesByEquipo,
  getVerificacionById,
  createVerificacion,
  getVerificacionesHoy
} = require('../controllers/verificacionesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getVerificaciones);
router.get('/hoy', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getVerificacionesHoy);
router.get('/equipo/:equipo_id', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getVerificacionesByEquipo);
router.get('/:id', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getVerificacionById);
router.post('/', verificarToken, verificarRol('admin', 'enfermeria'), createVerificacion);

module.exports = router;