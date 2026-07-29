const express = require('express');
const router = express.Router();
const {
  getItemsByEquipo,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  getItemsPorVencer
} = require('../controllers/itemsController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/equipo/:equipo_id', verificarToken, verificarRol('admin', 'enfermeria', 'regente', 'supervisor'), getItemsByEquipo);
router.get('/por-vencer', verificarToken, verificarRol('admin', 'enfermeria', 'regente', 'supervisor'), getItemsPorVencer);
router.get('/:id', verificarToken, verificarRol('admin', 'enfermeria', 'regente', 'supervisor'), getItemById);
router.post('/', verificarToken, verificarRol('admin', 'regente'), createItem);
router.put('/:id', verificarToken, verificarRol('admin', 'regente'), updateItem);
router.delete('/:id', verificarToken, verificarRol('admin'), deleteItem);

module.exports = router;