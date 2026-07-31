const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

const SELECT_REP = `
  SELECT r.*,
    i.nombre AS item_nombre, i.codigo AS item_codigo, i.unidad_medida,
    l.num_lote AS lote_nuevo, l.fecha_vencimiento AS vencimiento_nuevo,
    e.nombre AS equipo_nombre,
    u.nombre AS usuario_nombre,
    m.descripcion AS movimiento_descripcion, m.cantidad_usada
  FROM reposiciones r
  LEFT JOIN items_carro i ON r.item_id = i.id
  LEFT JOIN items_lotes l ON r.lote_id = l.id
  LEFT JOIN movimientos m ON r.movimiento_id = m.id
  LEFT JOIN equipos_emergencia e ON m.equipo_id = e.id
  LEFT JOIN usuarios u ON r.usuario_id = u.id
`;

const getReposiciones = async (req, res) => {
  try {
    const result = await pool.query(`${SELECT_REP} ORDER BY r.fecha_hora DESC`);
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

// Registrar reposición — crea lote nuevo o suma al existente si es el mismo lote
const createReposicion = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      movimiento_id, item_id, usuario_id, cantidad,
      laboratorio, reg_sanitario, num_lote, fecha_vencimiento
    } = req.body;

    if (!num_lote) {
      return res.status(400).json({ error: 'El número de lote es obligatorio' });
    }

    await client.query('BEGIN');

    const item = await client.query(
      'SELECT nombre, unidad_medida FROM items_carro WHERE id = $1', [item_id]
    );
    if (item.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Item no encontrado' });
    }

    // ¿Ya existe ese lote para este producto?
    const existente = await client.query(
      'SELECT id FROM items_lotes WHERE item_id = $1 AND num_lote = $2',
      [item_id, num_lote]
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
      `, [item_id, num_lote, cantidad, fecha_vencimiento || null]);
      lote_id = nuevo.rows[0].id;
    }

    // Actualizar laboratorio y registro sanitario del producto si vienen
    if (laboratorio || reg_sanitario) {
      await client.query(`
        UPDATE items_carro SET
          laboratorio = COALESCE($1, laboratorio),
          reg_sanitario = COALESCE($2, reg_sanitario)
        WHERE id = $3
      `, [laboratorio || null, reg_sanitario || null, item_id]);
    }

    const reposicion = await client.query(`
      INSERT INTO reposiciones
        (movimiento_id, item_id, lote_id, usuario_id, cantidad,
         laboratorio, reg_sanitario, num_lote, fecha_vencimiento)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
    `, [movimiento_id || null, item_id, lote_id, usuario_id, cantidad,
        laboratorio, reg_sanitario, num_lote, fecha_vencimiento || null]);

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'reposiciones',
      `Repuso ${cantidad} ${item.rows[0].unidad_medida} de ${item.rows[0].nombre} (lote ${num_lote})`, ip
    );

    res.status(201).json(reposicion.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

module.exports = { getReposiciones, getReposicionById, createReposicion, getReposicionesByMovimiento };