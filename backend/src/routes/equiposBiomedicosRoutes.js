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

const LECTURA = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];
const GESTION = ['admin', 'regente', 'biomedico'];

router.get('/', verificarToken, verificarRol(...LECTURA), getEquiposBiomedicos);
router.get('/equipo/:equipo_id', verificarToken, verificarRol(...LECTURA), getEquiposBiomedicosByEquipo);
router.get('/:id/movimientos', verificarToken, verificarRol(...LECTURA), getMovimientosBiomedico);
router.get('/:id', verificarToken, verificarRol(...LECTURA), getEquipoBiomedicoById);
router.post('/', verificarToken, verificarRol(...GESTION), createEquipoBiomedico);
router.put('/:id', verificarToken, verificarRol(...GESTION), updateEquipoBiomedico);
router.delete('/:id', verificarToken, verificarRol('admin'), deleteEquipoBiomedico);

module.exports = router;