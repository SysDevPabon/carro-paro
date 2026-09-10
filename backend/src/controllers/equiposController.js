const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');
const obtenerEmpresaFiltro = require('../utils/empresaFiltro');

const SELECT_EQUIPO = `
  SELECT e.*, s.nombre AS servicio_nombre, sd.nombre AS sede_nombre, u.nombre AS ubicacion_nombre,
    ab.nombre AS abierto_por_nombre, em.id AS empresa_id, em.nombre AS empresa_nombre
  FROM equipos_emergencia e
  LEFT JOIN servicios s ON e.servicio_id = s.id
  LEFT JOIN sedes sd ON s.sede_id = sd.id
  LEFT JOIN ubicaciones u ON e.ubicacion_id = u.id
  LEFT JOIN usuarios ab ON e.abierto_por = ab.id
  LEFT JOIN empresas em ON s.empresa_id = em.id
`;

const getEquipos = async (req, res) => {
  try {
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = [];
    let where = '';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      where = 'WHERE s.empresa_id = $1';
    }
    const result = await pool.query(`${SELECT_EQUIPO} ${where} ORDER BY e.created_at DESC`, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getEquipoById = async (req, res) => {
  try {
    const { id } = req.params;
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = [id];
    let where = 'WHERE e.id = $1';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      where += ' AND s.empresa_id = $2';
    }
    const result = await pool.query(`${SELECT_EQUIPO} ${where}`, params);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createEquipo = async (req, res) => {
  try {
    const { servicio_id, nombre, ubicacion_id, ubicacion, tipo, num_candado } = req.body;
    const result = await pool.query(`
      INSERT INTO equipos_emergencia (servicio_id, nombre, ubicacion_id, ubicacion, tipo, num_candado)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `, [servicio_id, nombre, ubicacion_id || null, ubicacion || null, tipo, num_candado]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'equipos', `Creó equipo: ${nombre}`, ip);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateEquipo = async (req, res) => {
  try {
    const { id } = req.params;
    const { servicio_id, nombre, ubicacion_id, ubicacion, tipo, num_candado, estado, activo } = req.body;
    const result = await pool.query(`
      UPDATE equipos_emergencia 
      SET servicio_id=$1, nombre=$2, ubicacion_id=$3, ubicacion=$4, tipo=$5, num_candado=$6, estado=$7, activo=$8
      WHERE id=$9 RETURNING *
    `, [servicio_id, nombre, ubicacion_id || null, ubicacion || null, tipo, num_candado, estado, activo, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'equipos', `Editó equipo: ${nombre}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteEquipo = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM equipos_emergencia WHERE id = $1', [id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ELIMINAR', 'equipos', `Eliminó equipo ID: ${id}`, ip);

    res.json({ mensaje: 'Equipo eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const cambiarEstado = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, num_candado } = req.body;

    const actual = await pool.query('SELECT abierto_por FROM equipos_emergencia WHERE id = $1', [id]);
    if (actual.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });

    const abiertoPor = actual.rows[0].abierto_por;

    if (estado === 'cerrado' && abiertoPor && abiertoPor !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({
        error: 'Solo el usuario que abrió este equipo puede cerrarlo. Si esa persona no está disponible, un administrador puede hacerlo.'
      });
    }

    let result;
    if (estado === 'abierto') {
      result = await pool.query(`
        UPDATE equipos_emergencia SET estado=$1, num_candado=$2, abierto_por=$3, fecha_apertura=NOW()
        WHERE id=$4 RETURNING *
      `, [estado, num_candado, req.usuario.id, id]);
    } else {
      result = await pool.query(`
        UPDATE equipos_emergencia SET estado=$1, num_candado=$2, abierto_por=NULL, fecha_apertura=NULL
        WHERE id=$3 RETURNING *
      `, [estado, num_candado, id]);
    }

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ESTADO', 'equipos', `Cambió estado a ${estado} equipo ID: ${id}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getEquipos, getEquipoById, createEquipo, updateEquipo, deleteEquipo, cambiarEstado };