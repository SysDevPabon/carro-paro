const express = require('express');
const router = express.Router();
const {
  getReposiciones,
  getReposicionById,
  createReposicion,
  getReposicionesByMovimiento
} = require('../controllers/reposicionesController');

router.get('/', getReposiciones);
router.get('/movimiento/:movimiento_id', getReposicionesByMovimiento);
router.get('/:id', getReposicionById);
router.post('/', createReposicion);

module.exports = router;