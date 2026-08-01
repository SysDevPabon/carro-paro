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
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, verificarRol('admin', 'enfermeria', 'regente', 'supervisor'), getEquipos);
router.get('/:id', verificarToken, verificarRol('admin', 'enfermeria', 'regente', 'supervisor'), getEquipoById);
router.post('/', verificarToken, verificarRol('admin'), createEquipo);
router.put('/:id', verificarToken, verificarRol('admin'), updateEquipo);
router.delete('/:id', verificarToken, verificarRol('admin'), deleteEquipo);
router.patch('/:id/estado', verificarToken, verificarRol('admin', 'enfermeria'), cambiarEstado);

module.exports = router;