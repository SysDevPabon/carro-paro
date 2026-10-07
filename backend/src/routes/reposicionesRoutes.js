const express = require('express');
const router = express.Router();
const {
  getReposiciones,
  getReposicionById,
  createReposicion,
  getReposicionesByMovimiento
} = require('../controllers/reposicionesController');
const { verificarToken } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

const PERMISO = verificarPermisoDinamico('reposiciones');

router.get('/', verificarToken, PERMISO, getReposiciones);
router.get('/movimiento/:movimiento_id', verificarToken, PERMISO, getReposicionesByMovimiento);
router.get('/:id', verificarToken, PERMISO, getReposicionById);
router.post('/', verificarToken, PERMISO, createReposicion);

module.exports = router;