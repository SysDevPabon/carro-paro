const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');
const { invalidarCache } = require('../middlewares/permisoDinamico');

const MODULOS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'equipos', label: 'Equipos de emergencia' },
  { key: 'equipos_biomedicos', label: 'Equipos biomédicos' },
  { key: 'inventario', label: 'Inventario' },
  { key: 'movimientos', label: 'Movimientos' },
  { key: 'reposiciones', label: 'Reposiciones' },
  { key: 'verificaciones', label: 'Verificaciones' },
  { key: 'reportes', label: 'Reportes' },
  { key: 'carga_masiva', label: 'Carga masiva' },
];

const ROLES = ['enfermeria', 'regente', 'supervisor', 'biomedico'];

// Matriz completa para la pantalla de administración (solo admin)
const getMatrizPermisos = async (req, res) => {
  try {
    const result = await pool.query('SELECT modulo, rol, permitido FROM permisos_modulos');
    const mapa = {};
    result.rows.forEach(r => {
      if (!mapa[r.modulo]) mapa[r.modulo] = {};
      mapa[r.modulo][r.rol] = r.permitido;
    });

    const matriz = MODULOS.map(m => ({
      modulo: m.key,
      label: m.label,
      permisos: Object.fromEntries(ROLES.map(rol => [rol, mapa[m.key]?.[rol] === true]))
    }));

    res.json({ modulos: MODULOS, roles: ROLES, matriz });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Cambia un permiso puntual (un módulo, un rol)
const actualizarPermiso = async (req, res) => {
  try {
    const { modulo, rol, permitido } = req.body;
    if (!MODULOS.some(m => m.key === modulo)) {
      return res.status(400).json({ error: 'Módulo no reconocido' });
    }
    if (!ROLES.includes(rol)) {
      return res.status(400).json({ error: 'Rol no reconocido' });
    }

    await pool.query(`
      INSERT INTO permisos_modulos (modulo, rol, permitido)
      VALUES ($1, $2, $3)
      ON CONFLICT (modulo, rol) DO UPDATE SET permitido = $3
    `, [modulo, rol, permitido]);

    invalidarCache();

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'EDITAR', 'permisos',
      `Cambió permiso de ${rol} en ${modulo} a ${permitido ? 'permitido' : 'denegado'}`, ip
    );

    res.json({ modulo, rol, permitido });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Módulos visibles para el usuario actual — lo usa el menú lateral
const getMisModulos = async (req, res) => {
  try {
    if (req.usuario.rol === 'admin') {
      return res.json(MODULOS.map(m => m.key));
    }
    const result = await pool.query(
      'SELECT modulo FROM permisos_modulos WHERE rol = $1 AND permitido = true',
      [req.usuario.rol]
    );
    res.json(result.rows.map(r => r.modulo));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getMatrizPermisos, actualizarPermiso, getMisModulos };