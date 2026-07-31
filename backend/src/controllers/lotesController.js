const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');

// Lotes de un item
const getLotesByItem = async (req, res) => {
  try {
    const { item_id } = req.params;
    const result = await pool.query(
      'SELECT * FROM items_lotes WHERE item_id = $1 ORDER BY fecha_vencimiento ASC NULLS LAST',
      [item_id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Crear lote
const createLote = async (req, res) => {
  try {
    const { item_id, num_lote, cantidad, fecha_vencimiento } = req.body;

    const item = await pool.query('SELECT nombre FROM items_carro WHERE id = $1', [item_id]);
    if (item.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });

    const result = await pool.query(`
      INSERT INTO items_lotes (item_id, num_lote, cantidad, fecha_vencimiento)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [item_id, num_lote, cantidad || 0, fecha_vencimiento || null]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'items',
      `Agregó lote ${num_lote} (${cantidad}) a ${item.rows[0].nombre}`, ip
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar lote
const updateLote = async (req, res) => {
  try {
    const { id } = req.params;
    const { num_lote, cantidad, fecha_vencimiento } = req.body;

    const result = await pool.query(`
      UPDATE items_lotes SET num_lote=$1, cantidad=$2, fecha_vencimiento=$3
      WHERE id=$4 RETURNING *
    `, [num_lote, cantidad, fecha_vencimiento || null, id]);

    if (result.rows.length === 0) return res.status(404).json({ error: 'Lote no encontrado' });

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'items', `Editó lote ${num_lote}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar lote
const deleteLote = async (req, res) => {
  try {
    const { id } = req.params;

    // No permitir borrar un lote con movimientos asociados
    const mov = await pool.query('SELECT id FROM movimientos WHERE lote_id = $1 LIMIT 1', [id]);
    if (mov.rows.length > 0) {
      return res.status(400).json({
        error: 'No se puede eliminar: el lote tiene movimientos registrados'
      });
    }

    await pool.query('DELETE FROM items_lotes WHERE id = $1', [id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ELIMINAR', 'items', `Eliminó lote ID: ${id}`, ip);

    res.json({ mensaje: 'Lote eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getLotesByItem, createLote, updateLote, deleteLote };