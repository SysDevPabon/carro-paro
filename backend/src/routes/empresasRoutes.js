const express = require('express');
const router = express.Router();
const { getEmpresas, createEmpresa, updateEmpresa } = require('../controllers/empresasController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];

router.get('/', verificarToken, verificarRol(...LECTURA), getEmpresas);
router.post('/', verificarToken, verificarRol('admin'), createEmpresa);
router.put('/:id', verificarToken, verificarRol('admin'), updateEmpresa);

module.exports = router;