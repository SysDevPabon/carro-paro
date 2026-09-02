const pool = require('../config/db');
const nodemailer = require('nodemailer');

// Arma el HTML del correo con los movimientos y novedades de la semana
const construirHTML = (desde, hasta, movimientos, novedades) => {
  const fmt = (f) => new Date(f).toLocaleDateString('es-CO');
  const fmtHora = (f) => new Date(f).toLocaleString('es-CO');

  const filasMovimientos = movimientos.length === 0
    ? `<tr><td colspan="7" style="padding:12px;text-align:center;color:#6b7280;">Sin movimientos registrados en la semana</td></tr>`
    : movimientos.map(m => `
      <tr>
        <td style="padding:8px;border:1px solid #e5e7eb;">${fmtHora(m.fecha_hora)}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${m.equipo_nombre} · ${m.servicio_nombre || ''}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${m.nombre_paciente || '—'}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${m.usuario_nombre}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${m.producto_usado} (${m.cantidad_usada})</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">
          ${m.reposicion_id
            ? `${m.producto_repuesto || m.producto_usado} · ${m.usuario_reposicion || ''}`
            : '<strong style="color:#dc2626;">Pendiente</strong>'}
        </td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${m.descripcion || ''}</td>
      </tr>
    `).join('');

  const filasNovedades = novedades.length === 0
    ? `<tr><td colspan="4" style="padding:12px;text-align:center;color:#6b7280;">Sin novedades adicionales en verificaciones</td></tr>`
    : novedades.map(v => `
      <tr>
        <td style="padding:8px;border:1px solid #e5e7eb;">${fmtHora(v.fecha_hora)}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${v.equipo_nombre}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${v.items_pendientes ? '<strong style="color:#d97706;">Pendiente de reposición</strong>' : 'Observación'}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${v.items_pendientes ? v.justificacion : (v.observaciones || '')}</td>
      </tr>
    `).join('');

  return `
    <div style="font-family:Arial,sans-serif;color:#1f2937;max-width:900px;">
      <h2 style="color:#111827;">Reporte semanal — Carros de paro y equipos de emergencia</h2>
      <p style="color:#6b7280;">Periodo: ${fmt(desde)} a ${fmt(hasta)}</p>

      <h3 style="color:#111827;margin-top:24px;">Aperturas, consumos y reposiciones</h3>
      <table style="border-collapse:collapse;width:100%;font-size:13px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Fecha/Hora</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Equipo</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Paciente</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Responsable</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Producto usado</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Reposición</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Motivo</th>
          </tr>
        </thead>
        <tbody>${filasMovimientos}</tbody>
      </table>

      <h3 style="color:#111827;margin-top:24px;">Novedades y pendientes de verificaciones</h3>
      <table style="border-collapse:collapse;width:100%;font-size:13px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Fecha/Hora</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Equipo</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Tipo</th>
            <th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Detalle</th>
          </tr>
        </thead>
        <tbody>${filasNovedades}</tbody>
      </table>

      <p style="color:#9ca3af;font-size:12px;margin-top:24px;">
        Generado automáticamente por el Sistema de Equipos de Emergencia — Clínica Cardiovascular Pabón.
      </p>
    </div>
  `;
};

const generarYEnviar = async (desde, hasta) => {
  const movimientos = await pool.query(`
    SELECT
      m.fecha_hora, m.nombre_paciente, m.descripcion,
      e.nombre AS equipo_nombre, s.nombre AS servicio_nombre,
      u.nombre AS usuario_nombre,
      iu.nombre AS producto_usado, m.cantidad_usada,
      r.id AS reposicion_id, ir.nombre AS producto_repuesto,
      ur.nombre AS usuario_reposicion
    FROM movimientos m
    LEFT JOIN equipos_emergencia e ON e.id = m.equipo_id
    LEFT JOIN servicios s ON s.id = e.servicio_id
    LEFT JOIN usuarios u ON u.id = m.usuario_id
    LEFT JOIN items_carro iu ON iu.id = m.item_id
    LEFT JOIN LATERAL (
      SELECT * FROM reposiciones r2 WHERE r2.movimiento_id = m.id ORDER BY r2.fecha_hora ASC LIMIT 1
    ) r ON true
    LEFT JOIN items_carro ir ON ir.id = COALESCE(r.item_repuesto_id, r.item_id)
    LEFT JOIN usuarios ur ON ur.id = r.usuario_id
    WHERE m.fecha_hora >= $1 AND m.fecha_hora < $2
    ORDER BY m.fecha_hora ASC
  `, [desde, hasta]);

  const novedades = await pool.query(`
    SELECT v.fecha_hora, v.items_pendientes, v.justificacion, v.observaciones,
      e.nombre AS equipo_nombre
    FROM verificaciones v
    LEFT JOIN equipos_emergencia e ON e.id = v.equipo_id
    WHERE v.fecha_hora >= $1 AND v.fecha_hora < $2
      AND (v.items_pendientes = true OR v.observaciones IS NOT NULL AND v.observaciones != '')
    ORDER BY v.fecha_hora ASC
  `, [desde, hasta]);

  const html = construirHTML(desde, hasta, movimientos.rows, novedades.rows);

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: `"Sistema Equipos de Emergencia" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_DESTINATARIO,
    subject: `Reporte semanal carros de paro — ${new Date(desde).toLocaleDateString('es-CO')} a ${new Date(hasta).toLocaleDateString('es-CO')}`,
    html,
  });

  return { movimientos: movimientos.rows.length, novedades: novedades.rows.length };
};

// Endpoint para probar manualmente desde el navegador antes de confiar en el cron
const enviarReporteManual = async (req, res) => {
  try {
    const hasta = new Date();
    const desde = new Date();
    desde.setDate(desde.getDate() - 7);

    const resultado = await generarYEnviar(desde, hasta);
    res.json({ mensaje: 'Reporte semanal enviado correctamente', ...resultado });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { generarYEnviar, enviarReporteManual };