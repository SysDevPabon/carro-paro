const express = require('express');
const router = express.Router();
const {
  getMovimientos,
  getMovimientosByEquipo,
  getMovimientoById,
  getMovimientosPendientes,
  createMovimiento
} = require('../controllers/movimientosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor'];

router.get('/', verificarToken, verificarRol(...LECTURA), getMovimientos);
router.get('/pendientes', verificarToken, verificarRol(...LECTURA), getMovimientosPendientes);
router.get('/equipo/:equipo_id', verificarToken, verificarRol(...LECTURA), getMovimientosByEquipo);
router.get('/:id', verificarToken, verificarRol(...LECTURA), getMovimientoById);
router.post('/', verificarToken, verificarRol('admin', 'enfermeria'), createMovimiento);

module.exports = router;