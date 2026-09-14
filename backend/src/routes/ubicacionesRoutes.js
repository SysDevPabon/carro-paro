const express = require('express');
const router = express.Router();
const { getUbicaciones, createUbicacion, updateUbicacion } = require('../controllers/ubicacionesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];

router.get('/', verificarToken, verificarRol(...LECTURA), getUbicaciones);
router.post('/', verificarToken, verificarRol('admin'), createUbicacion);
router.put('/:id', verificarToken, verificarRol('admin'), updateUbicacion);

module.exports = router;