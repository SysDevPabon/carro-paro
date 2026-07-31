const express = require('express');
const router = express.Router();
const { getConfig, updateConfig } = require('../controllers/configController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, getConfig);
router.put('/:id', verificarToken, verificarRol('admin'), updateConfig);

module.exports = router;