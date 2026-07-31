const express = require('express');
const router = express.Router();
const {
  getVerificaciones,
  getVerificacionesByEquipo,
  getVerificacionById,
  createVerificacion,
  getVerificacionesHoy,
  getUltimaVerificacion
} = require('../controllers/verificacionesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor'];

router.get('/', verificarToken, verificarRol(...LECTURA), getVerificaciones);
router.get('/hoy', verificarToken, verificarRol(...LECTURA), getVerificacionesHoy);
router.get('/equipo/:equipo_id', verificarToken, verificarRol(...LECTURA), getVerificacionesByEquipo);
router.get('/ultima/:equipo_id', verificarToken, verificarRol(...LECTURA), getUltimaVerificacion);
router.get('/:id', verificarToken, verificarRol(...LECTURA), getVerificacionById);
router.post('/', verificarToken, verificarRol('admin', 'enfermeria'), createVerificacion);

module.exports = router;