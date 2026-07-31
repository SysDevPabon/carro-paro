const pool = require('../config/db');

// Trae config, equipo, items con lotes y última verificación
const armarReporteEquipo = async (equipo_id) => {
  const config = await pool.query(
    'SELECT * FROM config_documento WHERE activo = true ORDER BY updated_at DESC LIMIT 1'
  );

  const equipo = await pool.query(`
    SELECT e.*, s.nombre AS servicio_nombre
    FROM equipos_emergencia e
    LEFT JOIN servicios s ON e.servicio_id = s.id
    WHERE e.id = $1
  `, [equipo_id]);

  if (equipo.rows.length === 0) return null;

  const items = await pool.query(`
    SELECT i.id, i.codigo, i.nombre, i.categoria, i.orden, i.unidad_medida,
           i.laboratorio, i.reg_sanitario, i.stock_minimo, i.alto_riesgo,
           COALESCE(SUM(l.cantidad), 0)::int AS cantidad_total
    FROM items_carro i
    LEFT JOIN items_lotes l ON l.item_id = i.id
    WHERE i.equipo_id = $1
    GROUP BY i.id
    ORDER BY i.orden ASC, i.nombre ASC
  `, [equipo_id]);

  const lotes = await pool.query(`
    SELECT l.* FROM items_lotes l
    JOIN items_carro i ON i.id = l.item_id
    WHERE i.equipo_id = $1 AND l.cantidad > 0
    ORDER BY l.fecha_vencimiento ASC NULLS LAST
  `, [equipo_id]);

  const verificacion = await pool.query(`
    SELECT v.*,
      u1.nombre AS usuario_entrega_nombre,
      u2.nombre AS usuario_recepcion_nombre,
      f1.nombre AS responsable_farmacia_nombre,
      f2.nombre AS responsable_servicio_nombre,
      f3.nombre AS jefe_servicio_nombre
    FROM verificaciones v
    LEFT JOIN usuarios u1 ON v.usuario_entrega = u1.id
    LEFT JOIN usuarios u2 ON v.usuario_recepcion = u2.id
    LEFT JOIN usuarios f1 ON v.responsable_farmacia = f1.id
    LEFT JOIN usuarios f2 ON v.responsable_servicio = f2.id
    LEFT JOIN usuarios f3 ON v.jefe_servicio = f3.id
    WHERE v.equipo_id = $1
    ORDER BY v.fecha_hora DESC LIMIT 1
  `, [equipo_id]);

  return {
    config: config.rows[0] || null,
    equipo: equipo.rows[0],
    items: items.rows.map(i => ({
      ...i,
      lotes: lotes.rows.filter(l => l.item_id === i.id)
    })),
    verificacion: verificacion.rows[0] || null
  };
};

// Reporte de un equipo
const getReporteEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const data = await armarReporteEquipo(equipo_id);
    if (!data) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Reporte consolidado de todos los equipos de un servicio
const getReporteServicio = async (req, res) => {
  try {
    const { servicio_id } = req.params;

    const servicio = await pool.query('SELECT * FROM servicios WHERE id = $1', [servicio_id]);
    if (servicio.rows.length === 0) return res.status(404).json({ error: 'Servicio no encontrado' });

    const equipos = await pool.query(
      'SELECT id FROM equipos_emergencia WHERE servicio_id = $1 AND activo = true ORDER BY nombre ASC',
      [servicio_id]
    );

    const reportes = [];
    for (const e of equipos.rows) {
      const data = await armarReporteEquipo(e.id);
      if (data) reportes.push(data);
    }

    const config = await pool.query(
      'SELECT * FROM config_documento WHERE activo = true ORDER BY updated_at DESC LIMIT 1'
    );

    res.json({
      config: config.rows[0] || null,
      servicio: servicio.rows[0],
      equipos: reportes
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getReporteEquipo, getReporteServicio };