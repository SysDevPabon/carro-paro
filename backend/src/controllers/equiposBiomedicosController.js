const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const SELECT_EB = `
  SELECT eb.*, ee.nombre AS equipo_nombre, s.nombre AS servicio_nombre
  FROM equipos_biomedicos eb
  LEFT JOIN equipos_emergencia ee ON eb.equipo_id = ee.id
  LEFT JOIN servicios s ON ee.servicio_id = s.id
`;

const getEquiposBiomedicos = async (req, res) => {
  try {
    const result = await pool.query(`${SELECT_EB} ORDER BY eb.nombre ASC`);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getEquipoBiomedicoById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`${SELECT_EB} WHERE eb.id = $1`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipo biomédico no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Equipos biomédicos asignados a un equipo de emergencia — usado en el reporte FR-GAH-10
const getEquiposBiomedicosByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const result = await pool.query(
      `${SELECT_EB} WHERE eb.equipo_id = $1 AND eb.activo = true ORDER BY eb.nombre ASC`,
      [equipo_id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Historial de movimientos de un equipo biomédico específico
const getMovimientosBiomedico = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT m.*, ee.nombre AS equipo_nombre, u.nombre AS usuario_nombre
      FROM equipos_biomedicos_movimientos m
      LEFT JOIN equipos_emergencia ee ON m.equipo_id = ee.id
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.equipo_biomedico_id = $1
      ORDER BY m.fecha_hora DESC
    `, [id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createEquipoBiomedico = async (req, res) => {
  const client = await pool.connect();
  try {
    const { nombre, marca, modelo, serial, equipo_id, observaciones } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre del equipo biomédico es obligatorio' });
    }
    if (!serial || !serial.trim()) {
      return res.status(400).json({ error: 'El número de serie es obligatorio' });
    }

    await client.query('BEGIN');

    const result = await client.query(`
      INSERT INTO equipos_biomedicos (nombre, marca, modelo, serial, equipo_id)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [nombre.trim(), marca || null, modelo || null, serial.trim(), equipo_id || null]);

    const nuevo = result.rows[0];

    // Si nace ya asignado a un equipo, se registra como primer movimiento
    if (equipo_id) {
      await client.query(`
        INSERT INTO equipos_biomedicos_movimientos (equipo_biomedico_id, equipo_id, usuario_id, observaciones)
        VALUES ($1, $2, $3, $4)
      `, [nuevo.id, equipo_id, req.usuario.id, observaciones || 'Registro inicial']);
    }

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'equipos_biomedicos', `Creó equipo biomédico: ${nombre.trim()} (serial ${serial.trim()})`, ip);

    res.status(201).json(nuevo);
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Ya existe un equipo biomédico con ese número de serie' });
    }
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

// Actualizar datos — y si cambia el equipo asignado, registra el movimiento automáticamente
const updateEquipoBiomedico = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { nombre, marca, modelo, serial, equipo_id, activo, observaciones } = req.body;

    if (!serial || !serial.trim()) {
      return res.status(400).json({ error: 'El número de serie es obligatorio' });
    }

    await client.query('BEGIN');

    const actual = await client.query('SELECT equipo_id FROM equipos_biomedicos WHERE id = $1 FOR UPDATE', [id]);
    if (actual.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Equipo biomédico no encontrado' });
    }
    const equipoAnterior = actual.rows[0].equipo_id;
    const equipoNuevo = equipo_id || null;

    const result = await client.query(`
      UPDATE equipos_biomedicos
      SET nombre=$1, marca=$2, modelo=$3, serial=$4, equipo_id=$5, activo=$6
      WHERE id=$7 RETURNING *
    `, [nombre.trim(), marca || null, modelo || null, serial.trim(), equipoNuevo, activo, id]);

    // Solo registra un movimiento si la asignación realmente cambió
    if (equipoAnterior !== equipoNuevo) {
      await client.query(`
        INSERT INTO equipos_biomedicos_movimientos (equipo_biomedico_id, equipo_id, usuario_id, observaciones)
        VALUES ($1, $2, $3, $4)
      `, [id, equipoNuevo, req.usuario.id, observaciones || (equipoNuevo ? 'Asignado' : 'Desasignado — bodega/mantenimiento')]);
    }

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'equipos_biomedicos', `Editó equipo biomédico: ${nombre.trim()}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Ya existe un equipo biomédico con ese número de serie' });
    }
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

const deleteEquipoBiomedico = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM equipos_biomedicos WHERE id = $1', [id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ELIMINAR', 'equipos_biomedicos', `Eliminó equipo biomédico ID: ${id}`, ip);

    res.json({ mensaje: 'Equipo biomédico eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getEquiposBiomedicos, getEquipoBiomedicoById, getEquiposBiomedicosByEquipo,
  getMovimientosBiomedico, createEquipoBiomedico, updateEquipoBiomedico, deleteEquipoBiomedico
};