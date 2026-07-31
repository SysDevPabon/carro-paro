const express = require('express');
const router = express.Router();
const {
  getLotesByItem,
  createLote,
  updateLote,
  deleteLote
} = require('../controllers/lotesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/item/:item_id', verificarToken, verificarRol('admin', 'enfermeria', 'regente', 'supervisor'), getLotesByItem);
router.post('/', verificarToken, verificarRol('admin', 'regente'), createLote);
router.put('/:id', verificarToken, verificarRol('admin', 'regente'), updateLote);
router.delete('/:id', verificarToken, verificarRol('admin', 'regente'), deleteLote);

module.exports = router;