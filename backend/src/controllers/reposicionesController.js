const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');
const obtenerEmpresaFiltro = require('../utils/empresaFiltro');

const SELECT_REP = `
  SELECT r.*,
   iu.nombre AS item_nombre, iu.codigo AS item_codigo, iu.unidad_medida,
    ir.nombre AS item_repuesto_nombre, ir.presentacion AS item_repuesto_presentacion,
    l.num_lote AS lote_nuevo, l.fecha_vencimiento AS vencimiento_nuevo,
    e.nombre AS equipo_nombre,
    u.nombre AS usuario_nombre,
    m.folio AS movimiento_folio,
    m.descripcion AS movimiento_descripcion, m.cantidad_usada, m.fecha_hora AS fecha_movimiento
  FROM reposiciones r
  LEFT JOIN items_carro iu ON r.item_id = iu.id
  LEFT JOIN items_carro ir ON COALESCE(r.item_repuesto_id, r.item_id) = ir.id
  LEFT JOIN items_lotes l ON r.lote_id = l.id
  LEFT JOIN movimientos m ON r.movimiento_id = m.id
  LEFT JOIN equipos_emergencia e ON m.equipo_id = e.id
  LEFT JOIN servicios s ON e.servicio_id = s.id
  LEFT JOIN usuarios u ON r.usuario_id = u.id
`;

const getReposiciones = async (req, res) => {
  try {
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = [];
    let where = '';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      where = 'WHERE s.empresa_id = $1';
    }
    const result = await pool.query(`${SELECT_REP} ${where} ORDER BY r.fecha_hora DESC`, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getReposicionById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`${SELECT_REP} WHERE r.id = $1`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Reposición no encontrada' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getReposicionesByMovimiento = async (req, res) => {
  try {
    const { movimiento_id } = req.params;
    const result = await pool.query(
      `${SELECT_REP} WHERE r.movimiento_id = $1 ORDER BY r.fecha_hora DESC`, [movimiento_id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Registrar reposición — el lote entra al producto que realmente se repuso
const createReposicion = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      movimiento_id, item_id, item_repuesto_id, usuario_id, cantidad,
      laboratorio, reg_sanitario, num_lote, fecha_vencimiento,
      presentacion_repuesto, observaciones
    } = req.body;

    if (!num_lote) {
      return res.status(400).json({ error: 'El número de lote es obligatorio' });
    }
    if (!item_id) {
      return res.status(400).json({ error: 'Debe indicar el producto que se repone' });
    }

    const destino_id = item_repuesto_id || item_id;

    await client.query('BEGIN');

    const destino = await client.query(
      'SELECT nombre, unidad_medida FROM items_carro WHERE id = $1', [destino_id]
    );
    if (destino.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Producto a reponer no encontrado' });
    }

    const existente = await client.query(
      'SELECT id FROM items_lotes WHERE item_id = $1 AND num_lote = $2',
      [destino_id, num_lote]
    );

    let lote_id;
    if (existente.rows.length > 0) {
      lote_id = existente.rows[0].id;
      await client.query(
        'UPDATE items_lotes SET cantidad = cantidad + $1 WHERE id = $2',
        [cantidad, lote_id]
      );
    } else {
      const nuevo = await client.query(`
        INSERT INTO items_lotes (item_id, num_lote, cantidad, fecha_vencimiento)
        VALUES ($1, $2, $3, $4) RETURNING id
      `, [destino_id, num_lote, cantidad, fecha_vencimiento || null]);
      lote_id = nuevo.rows[0].id;
    }

    if (laboratorio || reg_sanitario || presentacion_repuesto) {
      await client.query(`
        UPDATE items_carro SET
          laboratorio = COALESCE($1, laboratorio),
          reg_sanitario = COALESCE($2, reg_sanitario),
          presentacion = COALESCE($3, presentacion)
        WHERE id = $4
      `, [laboratorio || null, reg_sanitario || null, presentacion_repuesto || null, destino_id]);
    }

    const reposicion = await client.query(`
      INSERT INTO reposiciones
        (movimiento_id, item_id, item_repuesto_id, lote_id, usuario_id, cantidad,
         laboratorio, reg_sanitario, num_lote, fecha_vencimiento,
         presentacion_repuesto, observaciones)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *
    `, [movimiento_id || null, item_id, destino_id, lote_id, usuario_id, cantidad,
        laboratorio, reg_sanitario, num_lote, fecha_vencimiento || null,
        presentacion_repuesto || null, observaciones || null]);

    await client.query('COMMIT');

    const equivalente = destino_id !== item_id ? ' (producto equivalente)' : '';
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'reposiciones',
      `Repuso ${cantidad} ${destino.rows[0].unidad_medida} de ${destino.rows[0].nombre} (lote ${num_lote})${equivalente}`, ip
    );

    res.status(201).json(reposicion.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getReposiciones, getReposicionById,
  createReposicion, getReposicionesByMovimiento
};