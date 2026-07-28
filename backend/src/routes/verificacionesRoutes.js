const express = require('express');
const router = express.Router();
const {
  getVerificaciones,
  getVerificacionesByEquipo,
  getVerificacionById,
  createVerificacion,
  getVerificacionesHoy
} = require('../controllers/verificacionesController');

router.get('/', getVerificaciones);
router.get('/hoy', getVerificacionesHoy);
router.get('/equipo/:equipo_id', getVerificacionesByEquipo);
router.get('/:id', getVerificacionById);
router.post('/', createVerificacion);

module.exports = router;