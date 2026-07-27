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

router.get('/equipo/:equipo_id', getItemsByEquipo);
router.get('/por-vencer', getItemsPorVencer);
router.get('/:id', getItemById);
router.post('/', createItem);
router.put('/:id', updateItem);
router.delete('/:id', deleteItem);

module.exports = router;