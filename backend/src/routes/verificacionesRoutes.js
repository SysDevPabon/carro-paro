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
const { verificarToken } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

const PERMISO = verificarPermisoDinamico('verificaciones');

router.get('/', verificarToken, PERMISO, getVerificaciones);
// "Hoy" lo usa el Dashboard, no la pantalla de Verificaciones
router.get('/hoy', verificarToken, verificarPermisoDinamico('dashboard'), getVerificacionesHoy);
router.get('/equipo/:equipo_id', verificarToken, PERMISO, getVerificacionesByEquipo);
// "Última" la usa Reportes para armar el FR-GAH-10, no Verificaciones
router.get('/ultima/:equipo_id', verificarToken, verificarPermisoDinamico('reportes'), getUltimaVerificacion);
router.get('/:id', verificarToken, PERMISO, getVerificacionById);
router.post('/', verificarToken, PERMISO, createVerificacion);

module.exports = router;