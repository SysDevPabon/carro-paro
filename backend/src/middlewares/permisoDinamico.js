const pool = require('../config/db');

// Cache en memoria de 30 segundos — evita consultar la BD en cada petición
let cache = null;
let cacheTimestamp = 0;
const TTL_MS = 30000;

const cargarPermisos = async () => {
  const ahora = Date.now();
  if (cache && (ahora - cacheTimestamp) < TTL_MS) return cache;

  const result = await pool.query('SELECT modulo, rol, permitido FROM permisos_modulos');
  const nuevoCache = {};
  result.rows.forEach(r => {
    if (!nuevoCache[r.modulo]) nuevoCache[r.modulo] = {};
    nuevoCache[r.modulo][r.rol] = r.permitido;
  });
  cache = nuevoCache;
  cacheTimestamp = ahora;
  return cache;
};

// Verifica si el rol del usuario tiene acceso al módulo indicado.
// El admin siempre pasa — nunca se bloquea a sí mismo desde este mecanismo.
const verificarPermisoDinamico = (moduloKey) => {
  return async (req, res, next) => {
    if (req.usuario.rol === 'admin') return next();
    try {
      const permisos = await cargarPermisos();
      const permitido = permisos[moduloKey]?.[req.usuario.rol] === true;
      if (!permitido) {
        return res.status(403).json({ error: 'No tiene permiso para acceder a este módulo' });
      }
      next();
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
};

// Se llama después de guardar un cambio, para que el efecto sea inmediato sin esperar el TTL
const invalidarCache = () => { cache = null; };

module.exports = { verificarPermisoDinamico, invalidarCache };