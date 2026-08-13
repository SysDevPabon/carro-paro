const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  validarArchivo,
  confirmarCarga,
  reabrirCarga
} = require('../controllers/cargaMasivaController');
const { verificarToken, verificarRol } = require('../middlewares/auth');

// Guarda el archivo en memoria — no se escribe a disco, solo se lee y se descarta
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const extensionesValidas = ['.xlsx', '.xls'];
    const valido = extensionesValidas.some(ext => file.originalname.toLowerCase().endsWith(ext));
    if (!valido) return cb(new Error('El archivo debe ser Excel (.xlsx o .xls)'));
    cb(null, true);
  }
});

const AUTORIZADOS = ['admin', 'regente','enfermeria'];

router.post('/validar/:equipo_id',
  verificarToken, verificarRol(...AUTORIZADOS),
  upload.single('archivo'), validarArchivo);

router.post('/confirmar/:equipo_id',
  verificarToken, verificarRol(...AUTORIZADOS),
  confirmarCarga);

router.patch('/reabrir/:equipo_id',
  verificarToken, verificarRol('admin'),
  reabrirCarga);

module.exports = router;