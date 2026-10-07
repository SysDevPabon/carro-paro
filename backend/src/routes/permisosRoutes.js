const express = require('express');
const router = express.Router();
const { getMatrizPermisos, actualizarPermiso, getMisModulos } = require('../controllers/permisosController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/mis-modulos', verificarToken, getMisModulos);
router.get('/', verificarToken, verificarRol('admin'), getMatrizPermisos);
router.put('/', verificarToken, verificarRol('admin'), actualizarPermiso);

module.exports = router;