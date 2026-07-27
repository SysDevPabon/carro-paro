const express = require('express');
const router = express.Router();
const {
  getMovimientos,
  getMovimientosByEquipo,
  createMovimiento,
  getMovimientoById
} = require('../controllers/movimientosController');

router.get('/', getMovimientos);
router.get('/equipo/:equipo_id', getMovimientosByEquipo);
router.get('/:id', getMovimientoById);
router.post('/', createMovimiento);

module.exports = router;