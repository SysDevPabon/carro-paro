const express = require('express');
const router = express.Router();
const {
  getEquiposBiomedicos,
  getEquipoBiomedicoById,
  getEquiposBiomedicosByEquipo,
  getMovimientosBiomedico,
  createEquipoBiomedico,
  updateEquipoBiomedico,
  deleteEquipoBiomedico
} = require('../controllers/equiposBiomedicosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

const PERMISO = verificarPermisoDinamico('equipos_biomedicos');

router.get('/', verificarToken, PERMISO, getEquiposBiomedicos);
router.get('/equipo/:equipo_id', verificarToken, PERMISO, getEquiposBiomedicosByEquipo);
router.get('/:id/movimientos', verificarToken, PERMISO, getMovimientosBiomedico);
router.get('/:id', verificarToken, PERMISO, getEquipoBiomedicoById);
router.post('/', verificarToken, PERMISO, createEquipoBiomedico);
router.put('/:id', verificarToken, PERMISO, updateEquipoBiomedico);
router.delete('/:id', verificarToken, verificarRol('admin'), deleteEquipoBiomedico);

module.exports = router;