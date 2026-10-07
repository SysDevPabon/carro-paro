const express = require('express');
const router = express.Router();
const {
  getMantenimientosByEquipo,
  getProximosMantenimientos,
  createMantenimiento
} = require('../controllers/mantenimientosController');
const { verificarToken } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

// "Próximos" lo usa el Dashboard; el resto pertenece al módulo de Equipos biomédicos
router.get('/proximos', verificarToken, verificarPermisoDinamico('dashboard'), getProximosMantenimientos);
router.get('/equipo/:equipo_biomedico_id', verificarToken, verificarPermisoDinamico('equipos_biomedicos'), getMantenimientosByEquipo);
router.post('/', verificarToken, verificarPermisoDinamico('equipos_biomedicos'), createMantenimiento);

module.exports = router;