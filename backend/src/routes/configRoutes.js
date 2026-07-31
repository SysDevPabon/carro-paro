const express = require('express');
const router = express.Router();
const { getConfigs, getConfigByClave, updateConfig } = require('../controllers/configController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, getConfigs);
router.get('/:clave', verificarToken, getConfigByClave);
router.put('/:id', verificarToken, verificarRol('admin'), updateConfig);

module.exports = router;