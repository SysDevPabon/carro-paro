const express = require('express');
const router = express.Router();
const {
  getMantenimientosByEquipo,
  getProximosMantenimientos,
  createMantenimiento
} = require('../controllers/mantenimientosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];
const GESTION = ['admin', 'regente', 'biomedico'];

router.get('/proximos', verificarToken, verificarRol(...LECTURA), getProximosMantenimientos);
router.get('/equipo/:equipo_biomedico_id', verificarToken, verificarRol(...LECTURA), getMantenimientosByEquipo);
router.post('/', verificarToken, verificarRol(...GESTION), createMantenimiento);

module.exports = router;