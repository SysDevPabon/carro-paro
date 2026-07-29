const express = require('express');
const router = express.Router();
const {
  getAuditoria,
  getAuditoriaByUsuario,
  getAuditoriaByModulo
} = require('../controllers/auditoriaController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

router.get('/', verificarToken, verificarRol('admin'), getAuditoria);
router.get('/usuario/:usuario_id', verificarToken, verificarRol('admin'), getAuditoriaByUsuario);
router.get('/modulo/:modulo', verificarToken, verificarRol('admin'), getAuditoriaByModulo);

module.exports = router;