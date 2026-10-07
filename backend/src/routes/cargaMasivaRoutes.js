const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  validarArchivo,
  confirmarCarga,
  reabrirCarga
} = require('../controllers/cargaMasivaController');
const { verificarToken, verificarRol } = require('../middlewares/auth');
const { verificarPermisoDinamico } = require('../middlewares/permisoDinamico');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extensionesValidas = ['.xlsx', '.xls'];
    const valido = extensionesValidas.some(ext => file.originalname.toLowerCase().endsWith(ext));
    if (!valido) return cb(new Error('El archivo debe ser Excel (.xlsx o .xls)'));
    cb(null, true);
  }
});

const PERMISO = verificarPermisoDinamico('carga_masiva');

router.post('/validar/:equipo_id', verificarToken, PERMISO, upload.single('archivo'), validarArchivo);
router.post('/confirmar/:equipo_id', verificarToken, PERMISO, confirmarCarga);
// Reabrir sigue exclusivo de admin, aparte del sistema de permisos — es una excepción deliberadamente más estricta
router.patch('/reabrir/:equipo_id', verificarToken, verificarRol('admin'), reabrirCarga);

module.exports = router;