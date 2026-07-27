const express = require('express');
const router = express.Router();
const {
  getEquipos,
  getEquipoById,
  createEquipo,
  updateEquipo,
  deleteEquipo,
  cambiarEstado
} = require('../controllers/equiposController');

router.get('/', getEquipos);
router.get('/:id', getEquipoById);
router.post('/', createEquipo);
router.put('/:id', updateEquipo);
router.delete('/:id', deleteEquipo);
router.patch('/:id/estado', cambiarEstado);

module.exports = router;