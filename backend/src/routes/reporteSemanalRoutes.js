const express = require('express');
const router = express.Router();
const { enviarReporteManual } = require('../controllers/reporteSemanalController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.post('/enviar-ahora', verificarToken, verificarRol('admin'), enviarReporteManual);

module.exports = router;