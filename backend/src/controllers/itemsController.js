const pool = require('../config/db');
const registrarAuditoria = require('../config/auditoria');
const obtenerEmpresaFiltro = require('../utils/empresaFiltro');

// Query base: item + agregados de sus lotes
const SELECT_ITEM = `
  SELECT i.id, i.equipo_id, i.codigo, i.nombre, i.tipo, i.categoria, i.orden,
         i.unidad_medida, i.stock_minimo, i.alto_riesgo, i.clase_lassa,
         i.tipo_riesgo, i.laboratorio, i.reg_sanitario, i.created_at,
         COALESCE(SUM(l.cantidad), 0)::int AS cantidad_total,
         MIN(l.fecha_vencimiento) FILTER (WHERE l.cantidad > 0) AS proximo_vencimiento,
         COUNT(l.id) FILTER (WHERE l.cantidad > 0)::int AS lotes_con_stock,
         COUNT(l.id)::int AS num_lotes
  FROM items_carro i
  LEFT JOIN items_lotes l ON l.item_id = i.id
`;
const ORDEN = ` GROUP BY i.id ORDER BY i.categoria ASC, i.orden ASC, i.nombre ASC`;

// Items de un equipo (con sus lotes anidados)
const getItemsByEquipo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    const items = await pool.query(
      `${SELECT_ITEM} WHERE i.equipo_id = $1 ${ORDEN}`, [equipo_id]
    );

    const lotes = await pool.query(`
      SELECT l.* FROM items_lotes l
      JOIN items_carro i ON i.id = l.item_id
      WHERE i.equipo_id = $1
      ORDER BY l.fecha_vencimiento ASC NULLS LAST
    `, [equipo_id]);

    const conLotes = items.rows.map(item => ({
      ...item,
      lotes: lotes.rows.filter(l => l.item_id === item.id)
    }));

    res.json(conLotes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Item por ID con sus lotes
const getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await pool.query(`${SELECT_ITEM} WHERE i.id = $1 GROUP BY i.id`, [id]);
    if (item.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });

    const lotes = await pool.query(
      'SELECT * FROM items_lotes WHERE item_id = $1 ORDER BY fecha_vencimiento ASC NULLS LAST',
      [id]
    );

    res.json({ ...item.rows[0], lotes: lotes.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Crear item (opcionalmente con un lote inicial)
const createItem = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      equipo_id, codigo, nombre, tipo, categoria, orden, unidad_medida,
      stock_minimo, alto_riesgo, clase_lassa, tipo_riesgo,
      laboratorio, reg_sanitario,
      num_lote, cantidad, fecha_vencimiento
    } = req.body;

    await client.query('BEGIN');

    const item = await client.query(`
      INSERT INTO items_carro
        (equipo_id, codigo, nombre, tipo, categoria, orden, unidad_medida,
         stock_minimo, alto_riesgo, clase_lassa, tipo_riesgo, laboratorio, reg_sanitario)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *
    `, [equipo_id, codigo, nombre, tipo, categoria, orden || 0,
        unidad_medida || 'unidad', stock_minimo || 1, alto_riesgo || false,
        clase_lassa, tipo_riesgo, laboratorio, reg_sanitario]);

    if (num_lote || cantidad) {
      await client.query(`
        INSERT INTO items_lotes (item_id, num_lote, cantidad, fecha_vencimiento)
        VALUES ($1, $2, $3, $4)
      `, [item.rows[0].id, num_lote, cantidad || 0, fecha_vencimiento || null]);
    }

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'CREAR', 'items', `Creó item: ${nombre}`, ip);

    res.status(201).json(item.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

// Actualizar datos del producto (no toca lotes)
const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      codigo, nombre, tipo, categoria, orden, unidad_medida,
      stock_minimo, alto_riesgo, clase_lassa, tipo_riesgo,
      laboratorio, reg_sanitario
    } = req.body;

    const result = await pool.query(`
      UPDATE items_carro SET
        codigo=$1, nombre=$2, tipo=$3, categoria=$4, orden=$5, unidad_medida=$6,
        stock_minimo=$7, alto_riesgo=$8, clase_lassa=$9, tipo_riesgo=$10,
        laboratorio=$11, reg_sanitario=$12
      WHERE id=$13 RETURNING *
    `, [codigo, nombre, tipo, categoria, orden || 0, unidad_medida || 'unidad',
        stock_minimo || 1, alto_riesgo || false, clase_lassa, tipo_riesgo,
        laboratorio, reg_sanitario, id]);

    if (result.rows.length === 0) return res.status(404).json({ error: 'Item no encontrado' });

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'EDITAR', 'items', `Editó item: ${nombre}`, ip);

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar item (sus lotes se borran en cascada)
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM items_carro WHERE id = $1', [id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(req.usuario.id, 'ELIMINAR', 'items', `Eliminó item ID: ${id}`, ip);

    res.json({ mensaje: 'Item eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Lotes por vencer (4 meses) — a nivel de lote, no de producto
const getItemsPorVencer = async (req, res) => {
  try {
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = ['4 months'];
    let condicionEmpresa = '';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      condicionEmpresa = 'AND s.empresa_id = $2';
    }

    const result = await pool.query(`
      SELECT l.id AS lote_id, l.num_lote, l.cantidad, l.fecha_vencimiento,
             i.id AS item_id, i.nombre, i.categoria, i.unidad_medida, i.alto_riesgo,
             e.nombre AS equipo_nombre, e.tipo AS equipo_tipo,
             s.nombre AS servicio_nombre
      FROM items_lotes l
      JOIN items_carro i ON i.id = l.item_id
      LEFT JOIN equipos_emergencia e ON e.id = i.equipo_id
      LEFT JOIN servicios s ON s.id = e.servicio_id
      WHERE l.fecha_vencimiento IS NOT NULL
        AND l.cantidad > 0
        AND l.fecha_vencimiento <= NOW() + $1::interval
        ${condicionEmpresa}
      ORDER BY l.fecha_vencimiento ASC
    `, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Productos bajo stock mínimo (suma de lotes)
const getItemsBajoStock = async (req, res) => {
  try {
    const empresaFiltro = obtenerEmpresaFiltro(req);
    const params = [];
    let condicionEmpresa = '';
    if (empresaFiltro) {
      params.push(empresaFiltro);
      condicionEmpresa = 'AND s.empresa_id = $1';
    }

    const result = await pool.query(`
      SELECT i.id, i.nombre, i.categoria, i.unidad_medida, i.stock_minimo,
             COALESCE(SUM(l.cantidad), 0)::int AS cantidad_total,
             e.nombre AS equipo_nombre, s.nombre AS servicio_nombre
      FROM items_carro i
      LEFT JOIN items_lotes l ON l.item_id = i.id
      LEFT JOIN equipos_emergencia e ON e.id = i.equipo_id
      LEFT JOIN servicios s ON s.id = e.servicio_id
      WHERE 1=1 ${condicionEmpresa}
      GROUP BY i.id, e.nombre, s.nombre
      HAVING COALESCE(SUM(l.cantidad), 0) <= i.stock_minimo
      ORDER BY cantidad_total ASC
    `, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getItemsByEquipo, getItemById, createItem,
  updateItem, deleteItem, getItemsPorVencer, getItemsBajoStock
};