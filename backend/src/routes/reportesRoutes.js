const express = require('express');
const router = express.Router();
const {
  getReporteEquipo,
  getReporteServicio,
  getReporteUtilizados,
  getReporteGestion,
  getReporteGestionExcel
} = require('../controllers/reportesController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor'];

router.get('/equipo/:equipo_id', verificarToken, verificarRol(...LECTURA), getReporteEquipo);
router.get('/servicio/:servicio_id', verificarToken, verificarRol(...LECTURA), getReporteServicio);
router.get('/utilizados/:equipo_id', verificarToken, verificarRol(...LECTURA), getReporteUtilizados);
router.get('/gestion', verificarToken, verificarRol(...LECTURA), getReporteGestion);
router.get('/gestion/excel', verificarToken, verificarRol(...LECTURA), getReporteGestionExcel);

module.exports = router;