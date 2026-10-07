const express = require('express');
const router = express.Router();
const {
  getReporteEquipo,
  getReporteServicio,
  getReporteUtilizados,
  getReporteGestion,
  getReporteGestionExcel
} = require('../controllers/reportesController');
const { verificarToken } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

const PERMISO = verificarPermisoDinamico('reportes');

router.get('/equipo/:equipo_id', verificarToken, PERMISO, getReporteEquipo);
router.get('/servicio/:servicio_id', verificarToken, PERMISO, getReporteServicio);
router.get('/utilizados/:equipo_id', verificarToken, PERMISO, getReporteUtilizados);
router.get('/gestion', verificarToken, PERMISO, getReporteGestion);
router.get('/gestion/excel', verificarToken, PERMISO, getReporteGestionExcel);

module.exports = router;