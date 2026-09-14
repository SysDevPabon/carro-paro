const express = require('express');
const router = express.Router();
const {
  getServicios,
  getServicioById,
  createServicio,
  updateServicio,
  deleteServicio
} = require('../controllers/serviciosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];

router.get('/', verificarToken, verificarRol(...LECTURA), getServicios);
router.get('/:id', verificarToken, verificarRol(...LECTURA), getServicioById);
router.post('/', verificarToken, verificarRol('admin'), createServicio);
router.put('/:id', verificarToken, verificarRol('admin'), updateServicio);
router.delete('/:id', verificarToken, verificarRol('admin'), deleteServicio);

module.exports = router;