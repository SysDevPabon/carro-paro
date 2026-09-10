const pool = require('../config/db');
const XLSX = require('xlsx');
const obtenerEmpresaFiltro = require('../utils/empresaFiltro');

// ---------- Reporte de inventario (FR-GAH-10) ----------

const armarReporteEquipo = async (equipo_id) => {
  const config = await pool.query(
    `SELECT * FROM config_documento WHERE clave = 'control_mensual' AND activo = true LIMIT 1`
  );

  const equipo = await pool.query(`
    SELECT e.*, s.nombre AS servicio_nombre, s.empresa_id
    FROM equipos_emergencia e
    LEFT JOIN servicios s ON e.servicio_id = s.id
    WHERE e.id = $1
  `, [equipo_id]);

  if (equipo.rows.length === 0) return null;

  const items = await pool.query(`
    SELECT i.id, i.codigo, i.nombre, i.presentacion, i.categoria, i.orden,
           i.unidad_medida, i.laboratorio, i.reg_sanitario, i.stock_minimo, i.alto_riesgo,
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

  const biomedicos = await pool.query(`
    SELECT nombre, marca, modelo, serial, numero_activo_fijo
    FROM equipos_biomedicos
    WHERE equipo_id = $1 AND activo = true
    ORDER BY nombre ASC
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
    verificacion: verificacion.rows[0] || null,
    biomedicos: biomedicos.rows
  };
};

const getReporteEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const data = await armarReporteEquipo(equipo_id);
    if (!data) return res.status(404).json({ error: 'Equipo no encontrado' });

    const empresaFiltro = obtenerEmpresaFiltro(req);
    if (empresaFiltro && data.equipo.empresa_id !== empresaFiltro) {
      return res.status(403).json({ error: 'No tiene acceso a este equipo' });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getReporteServicio = async (req, res) => {
  try {
    const { servicio_id } = req.params;

    const servicio = await pool.query('SELECT * FROM servicios WHERE id = $1', [servicio_id]);
    if (servicio.rows.length === 0) return res.status(404).json({ error: 'Servicio no encontrado' });

    const empresaFiltro = obtenerEmpresaFiltro(req);
    if (empresaFiltro && servicio.rows[0].empresa_id !== empresaFiltro) {
      return res.status(403).json({ error: 'No tiene acceso a este servicio' });
    }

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
      `SELECT * FROM config_documento WHERE clave = 'control_mensual' AND activo = true LIMIT 1`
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

// ---------- Bitácora de uso y reposición (FR-GDH-39) ----------

const getReporteUtilizados = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const { desde, hasta } = req.query;

    const config = await pool.query(
      `SELECT * FROM config_documento WHERE clave = 'medicamentos_utilizados' AND activo = true LIMIT 1`
    );

    const equipo = await pool.query(`
      SELECT e.*, s.nombre AS servicio_nombre, s.empresa_id
      FROM equipos_emergencia e
      LEFT JOIN servicios s ON e.servicio_id = s.id
      WHERE e.id = $1
    `, [equipo_id]);

    if (equipo.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });

    const empresaFiltro = obtenerEmpresaFiltro(req);
    if (empresaFiltro && equipo.rows[0].empresa_id !== empresaFiltro) {
      return res.status(403).json({ error: 'No tiene acceso a este equipo' });
    }

    const filtros = ['m.equipo_id = $1'];
    const params = [equipo_id];

    if (desde) {
      params.push(desde);
      filtros.push(`m.fecha_hora >= $${params.length}`);
    }
    if (hasta) {
      params.push(hasta);
      filtros.push(`m.fecha_hora < ($${params.length}::date + INTERVAL '1 day')`);
    }

    const filas = await pool.query(`
      SELECT
        m.id AS movimiento_id,
        m.fecha_hora,
        m.nombre_paciente,
        m.cantidad_usada,
        m.descripcion,
        m.observaciones AS observaciones_uso,
        iu.nombre        AS usado_nombre,
        iu.presentacion  AS usado_presentacion,
        iu.reg_sanitario AS usado_invima,
        lu.num_lote      AS usado_lote,
        u.nombre         AS enfermera_responsable,
        r.id             AS reposicion_id,
        r.cantidad       AS cantidad_repuesta,
        r.observaciones  AS observaciones_reposicion,
        r.presentacion_repuesto,
        r.reg_sanitario  AS repuesto_invima,
        r.num_lote       AS repuesto_lote,
        ir.nombre        AS repuesto_nombre,
        ir.presentacion  AS repuesto_presentacion_item
      FROM movimientos m
      LEFT JOIN items_carro  iu ON iu.id = m.item_id
      LEFT JOIN items_lotes  lu ON lu.id = m.lote_id
      LEFT JOIN usuarios     u  ON u.id  = m.usuario_id
      LEFT JOIN LATERAL (
        SELECT * FROM reposiciones r2
        WHERE r2.movimiento_id = m.id
        ORDER BY r2.fecha_hora ASC LIMIT 1
      ) r ON true
      LEFT JOIN items_carro ir ON ir.id = COALESCE(r.item_repuesto_id, r.item_id)
      WHERE ${filtros.join(' AND ')}
      ORDER BY m.fecha_hora ASC
    `, params);

    res.json({
      config: config.rows[0] || null,
      equipo: equipo.rows[0],
      periodo: { desde: desde || null, hasta: hasta || null },
      filas: filas.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ---------- Reporte de gestión — toda la clínica, por período ----------

const construirFiltros = (desde, hasta, empresaFiltro) => {
  const filtros = [];
  const params = [];
  if (desde) {
    params.push(desde);
    filtros.push(`m.fecha_hora >= $${params.length}`);
  }
  if (hasta) {
    params.push(hasta);
    filtros.push(`m.fecha_hora < ($${params.length}::date + INTERVAL '1 day')`);
  }
  if (empresaFiltro) {
    params.push(empresaFiltro);
    filtros.push(`s.empresa_id = $${params.length}`);
  }
  return { where: filtros.length ? `WHERE ${filtros.join(' AND ')}` : '', params };
};

const consultarResumen = async (desde, hasta, empresaFiltro) => {
  const { where, params } = construirFiltros(desde, hasta, empresaFiltro);
  const result = await pool.query(`
    SELECT iu.id, iu.nombre, iu.unidad_medida, iu.categoria,
      COUNT(m.id)::int AS num_movimientos,
      COALESCE(SUM(m.cantidad_usada), 0)::int AS total_usado,
      COUNT(m.id) FILTER (
        WHERE NOT EXISTS (SELECT 1 FROM reposiciones r WHERE r.movimiento_id = m.id)
      )::int AS pendientes,
      COALESCE((
        SELECT SUM(r.cantidad) FROM reposiciones r WHERE r.movimiento_id = ANY(ARRAY_AGG(m.id))
      ), 0)::int AS total_repuesto
    FROM movimientos m
    JOIN items_carro iu ON iu.id = m.item_id
    LEFT JOIN equipos_emergencia e ON e.id = m.equipo_id
    LEFT JOIN servicios s ON s.id = e.servicio_id
    ${where}
    GROUP BY iu.id, iu.nombre, iu.unidad_medida, iu.categoria
    ORDER BY total_usado DESC
  `, params);
  return result.rows;
};

const consultarDetalle = async (desde, hasta, empresaFiltro) => {
  const { where, params } = construirFiltros(desde, hasta, empresaFiltro);
  const result = await pool.query(`
    SELECT
      m.folio,
      m.fecha_hora,
      s.nombre AS servicio_nombre,
      e.nombre AS equipo_nombre,
      iu.nombre AS producto_usado,
      iu.unidad_medida,
      lu.num_lote AS lote_usado,
      m.cantidad_usada,
      m.descripcion,
      u.nombre AS usuario_nombre,
      r.id AS reposicion_id,
      ir.nombre AS producto_repuesto,
      r.cantidad AS cantidad_repuesta,
      r.num_lote AS lote_repuesto,
      r.fecha_hora AS fecha_reposicion
    FROM movimientos m
    LEFT JOIN items_carro iu ON iu.id = m.item_id
    LEFT JOIN items_lotes lu ON lu.id = m.lote_id
    LEFT JOIN equipos_emergencia e ON e.id = m.equipo_id
    LEFT JOIN servicios s ON s.id = e.servicio_id
    LEFT JOIN usuarios u ON u.id = m.usuario_id
    LEFT JOIN LATERAL (
      SELECT * FROM reposiciones r2
      WHERE r2.movimiento_id = m.id
      ORDER BY r2.fecha_hora ASC LIMIT 1
    ) r ON true
    LEFT JOIN items_carro ir ON ir.id = COALESCE(r.item_repuesto_id, r.item_id)
    ${where}
    ORDER BY m.fecha_hora ASC
  `, params);
  return result.rows;
};

const getReporteGestion = async (req, res) => {
  try {
    const { desde, hasta } = req.query;
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const [resumen, detalle] = await Promise.all([
      consultarResumen(desde, hasta, empresaFiltro),
      consultarDetalle(desde, hasta, empresaFiltro)
    ]);

    const totalMovimientos = detalle.length;
    const totalPendientes = detalle.filter(f => !f.reposicion_id).length;

    res.json({
      periodo: { desde: desde || null, hasta: hasta || null },
      resumen,
      detalle,
      totales: { movimientos: totalMovimientos, pendientes: totalPendientes }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getReporteGestionExcel = async (req, res) => {
  try {
    const { desde, hasta } = req.query;
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const [resumen, detalle] = await Promise.all([
      consultarResumen(desde, hasta, empresaFiltro),
      consultarDetalle(desde, hasta, empresaFiltro)
    ]);

    const filasResumen = resumen.map(r => ({
      'Producto': r.nombre,
      'Categoría': r.categoria,
      'Movimientos': r.num_movimientos,
      'Total usado': r.total_usado,
      'Unidad': r.unidad_medida,
      'Total repuesto': r.total_repuesto,
      'Pendientes de reposición': r.pendientes
    }));

    const filasDetalle = detalle.map(f => ({
      'Folio': f.folio ? `MOV-${String(f.folio).padStart(4, '0')}` : '',
      'Fecha': f.fecha_hora ? new Date(f.fecha_hora).toLocaleString('es-CO') : '',
      'Servicio': f.servicio_nombre || '',
      'Equipo': f.equipo_nombre || '',
      'Producto usado': f.producto_usado || '',
      'Lote usado': f.lote_usado || '',
      'Cantidad usada': f.cantidad_usada,
      'Motivo': f.descripcion || '',
      'Responsable': f.usuario_nombre || '',
      'Estado': f.reposicion_id ? 'Repuesto' : 'Pendiente',
      'Producto repuesto': f.producto_repuesto || '',
      'Cantidad repuesta': f.cantidad_repuesta || '',
      'Lote repuesto': f.lote_repuesto || ''
    }));

    const wb = XLSX.utils.book_new();
    const wsResumen = XLSX.utils.json_to_sheet(filasResumen);
    const wsDetalle = XLSX.utils.json_to_sheet(filasDetalle);
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');
    XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="reporte_gestion.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getReporteEquipo, getReporteServicio, getReporteUtilizados,
  getReporteGestion, getReporteGestionExcel
};