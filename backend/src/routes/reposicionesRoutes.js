const express = require('express');
const router = express.Router();
const {
  getReposiciones,
  getReposicionById,
  createReposicion,
  getReposicionesByMovimiento
} = require('../controllers/reposicionesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, verificarRol('admin', 'regente', 'supervisor'), getReposiciones);
router.get('/movimiento/:movimiento_id', verificarToken, verificarRol('admin', 'regente', 'supervisor'), getReposicionesByMovimiento);
router.get('/:id', verificarToken, verificarRol('admin', 'regente', 'supervisor'), getReposicionById);
router.post('/', verificarToken, verificarRol('admin', 'regente'), createReposicion);

module.exports = router;