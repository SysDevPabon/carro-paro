const express = require('express');
const router = express.Router();
const {
  getMovimientos,
  getMovimientosByEquipo,
  getMovimientoById,
  getMovimientosPendientes,
  createMovimiento
} = require('../controllers/movimientosController');
const { verificarToken } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

router.get('/', verificarToken, verificarPermisoDinamico('movimientos'), getMovimientos);
// Pendientes lo usa la pantalla de Reposiciones (para elegir qué reponer), no Movimientos
router.get('/pendientes', verificarToken, verificarPermisoDinamico('reposiciones'), getMovimientosPendientes);
router.get('/equipo/:equipo_id', verificarToken, verificarPermisoDinamico('movimientos'), getMovimientosByEquipo);
router.get('/:id', verificarToken, verificarPermisoDinamico('movimientos'), getMovimientoById);
router.post('/', verificarToken, verificarPermisoDinamico('movimientos'), createMovimiento);

module.exports = router;