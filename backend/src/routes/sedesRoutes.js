const express = require('express');
const router = express.Router();
const { getSedes, createSede, updateSede } = require('../controllers/sedesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];

router.get('/', verificarToken, verificarRol(...LECTURA), getSedes);
router.post('/', verificarToken, verificarRol('admin'), createSede);
router.put('/:id', verificarToken, verificarRol('admin'), updateSede);

module.exports = router;