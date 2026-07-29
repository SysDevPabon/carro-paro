const express = require('express');
const router = express.Router();
const {
  getMovimientos,
  getMovimientosByEquipo,
  createMovimiento,
  getMovimientoById
} = require('../controllers/movimientosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getMovimientos);
router.get('/equipo/:equipo_id', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getMovimientosByEquipo);
router.get('/:id', verificarToken, verificarRol('admin', 'enfermeria', 'supervisor'), getMovimientoById);
router.post('/', verificarToken, verificarRol('admin', 'enfermeria'), createMovimiento);

module.exports = router;