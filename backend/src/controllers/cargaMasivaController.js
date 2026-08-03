const pool = require('../config/db');
const XLSX = require('xlsx');
const registrarAuditoria = require('../config/auditoria');

const CATEGORIAS_VALIDAS = [
  'MEDICAMENTOS', 'MEDICAMENTOS DE CONTROL', 'LIQUIDOS',
  'INSUMOS', 'INSUMOS VIA AEREA', 'INSUMOS ADICIONALES'
];
const CATEGORIA_MAP = {
  'MEDICAMENTOS': 'medicamentos',
  'MEDICAMENTOS DE CONTROL': 'medicamentos_control',
  'LIQUIDOS': 'liquidos',
  'INSUMOS': 'insumos',
  'INSUMOS VIA AEREA': 'insumos_via_aerea',
  'INSUMOS ADICIONALES': 'insumos_adicionales'
};
const TIPOS_VALIDOS = ['medicamento', 'dispositivo'];
const UNIDADES_VALIDAS = ['ampolla', 'unidad', 'par', 'frasco', 'bolsa'];

const parseFecha = (valor) => {
  if (!valor) return null;
  // Acepta AAAA-MM-DD o una fecha serial de Excel
  if (typeof valor === 'number') {
    const fecha = XLSX.SSF.parse_date_code(valor);
    if (!fecha) return null;
    return `${fecha.y}-${String(fecha.m).padStart(2, '0')}-${String(fecha.d).padStart(2, '0')}`;
  }
  const texto = String(valor).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(texto) ? texto : 'INVALIDA';
};

// Lee el Excel y valida — no guarda nada todavía
const validarArchivo = async (req, res) => {
  try {
    const { equipo_id } = req.params;
    if (!req.file) return res.status(400).json({ error: 'No se recibió ningún archivo' });

    const equipo = await pool.query(
      'SELECT id, nombre, carga_masiva_completada FROM equipos_emergencia WHERE id = $1', [equipo_id]
    );
    if (equipo.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    if (equipo.rows[0].carga_masiva_completada) {
      return res.status(400).json({
        error: `El equipo ${equipo.rows[0].nombre} ya tiene una carga masiva registrada. Solo un administrador puede reabrirla.`
      });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const hoja = workbook.Sheets['Inventario'];
    if (!hoja) {
      return res.status(400).json({ error: 'El archivo no tiene una hoja llamada "Inventario"' });
    }

    const filas = XLSX.utils.sheet_to_json(hoja, { defval: '' });

    const errores = [];
    const validas = [];
    const codigosVistos = {};

    filas.forEach((fila, idx) => {
      const numFila = idx + 2; // +1 por encabezado, +1 porque idx empieza en 0
      const problemas = [];

      const codigo = String(fila['Codigo'] || '').trim();
      const nombre = String(fila['Nombre y concentracion'] || '').trim();
      const categoriaTexto = String(fila['Categoria'] || '').trim().toUpperCase();
      const tipo = String(fila['Tipo'] || '').trim().toLowerCase();
      const unidad = String(fila['Unidad de medida'] || '').trim().toLowerCase();
      const altoRiesgoTexto = String(fila['Alto riesgo'] || '').trim().toUpperCase();
      const numLote = String(fila['Numero de lote'] || '').trim();
      const cantidad = fila['Cantidad'];
      const stockMinimo = fila['Stock minimo'];
      const fechaVenc = parseFecha(fila['Fecha vencimiento']);

      if (!nombre) problemas.push('Falta el nombre del producto');
      if (!CATEGORIAS_VALIDAS.includes(categoriaTexto)) {
        problemas.push(`Categoría "${categoriaTexto}" no es válida`);
      }
      if (!TIPOS_VALIDOS.includes(tipo)) problemas.push(`Tipo "${tipo}" no es válido`);
      if (!UNIDADES_VALIDAS.includes(unidad)) problemas.push(`Unidad "${unidad}" no es válida`);
      if (!['SI', 'NO'].includes(altoRiesgoTexto)) problemas.push('Alto riesgo debe ser SI o NO');
      if (!numLote) problemas.push('Falta el número de lote');
      if (cantidad === '' || isNaN(Number(cantidad)) || Number(cantidad) < 0) {
        problemas.push('Cantidad inválida');
      }
      if (stockMinimo === '' || isNaN(Number(stockMinimo)) || Number(stockMinimo) < 0) {
        problemas.push('Stock mínimo inválido');
      }
      if (fechaVenc === 'INVALIDA') problemas.push('Fecha de vencimiento con formato incorrecto (use AAAA-MM-DD)');

      // Mismo lote repetido para el mismo código dentro del archivo
      if (codigo && numLote) {
        const clave = `${codigo}__${numLote}`;
        if (codigosVistos[clave]) {
          problemas.push(`Lote "${numLote}" repetido para el código "${codigo}" en la fila ${codigosVistos[clave]}`);
        } else {
          codigosVistos[clave] = numFila;
        }
      }

      if (problemas.length > 0) {
        errores.push({ fila: numFila, nombre: nombre || '(sin nombre)', problemas });
      } else {
        validas.push({
          fila: numFila,
          orden: Number(fila['N Orden']) || 0,
          codigo,
          nombre,
          categoria: CATEGORIA_MAP[categoriaTexto],
          tipo,
          unidad_medida: unidad,
          presentacion: String(fila['Presentacion'] || '').trim(),
          laboratorio: String(fila['Laboratorio'] || '').trim(),
          reg_sanitario: String(fila['Registro sanitario'] || '').trim(),
          stock_minimo: Number(stockMinimo),
          alto_riesgo: altoRiesgoTexto === 'SI',
          num_lote: numLote,
          cantidad: Number(cantidad),
          fecha_vencimiento: fechaVenc
        });
      }
    });

    res.json({
      equipo: equipo.rows[0],
      total_filas: filas.length,
      validas,
      errores,
      puede_confirmar: errores.length === 0 && validas.length > 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Guarda las filas ya validadas — recibe el mismo arreglo que devolvió validarArchivo
const confirmarCarga = async (req, res) => {
  const client = await pool.connect();
  try {
    const { equipo_id } = req.params;
    const { filas } = req.body;

    if (!Array.isArray(filas) || filas.length === 0) {
      return res.status(400).json({ error: 'No hay filas para guardar' });
    }

    await client.query('BEGIN');

    const equipo = await client.query(
      'SELECT nombre, carga_masiva_completada FROM equipos_emergencia WHERE id = $1 FOR UPDATE',
      [equipo_id]
    );
    if (equipo.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }
    if (equipo.rows[0].carga_masiva_completada) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Este equipo ya tiene una carga masiva registrada' });
    }

    // Agrupar filas por código para crear un solo producto con varios lotes
    const productos = {};
    for (const f of filas) {
      const clave = f.codigo || f.nombre;
      if (!productos[clave]) {
        productos[clave] = { ...f, lotes: [] };
      }
      productos[clave].lotes.push({
        num_lote: f.num_lote,
        cantidad: f.cantidad,
        fecha_vencimiento: f.fecha_vencimiento
      });
    }

    let productosCreados = 0;
    let lotesCreados = 0;

    for (const clave in productos) {
      const p = productos[clave];
      const item = await client.query(`
        INSERT INTO items_carro
          (equipo_id, codigo, nombre, tipo, categoria, orden, unidad_medida,
           stock_minimo, alto_riesgo, laboratorio, reg_sanitario, presentacion)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id
      `, [equipo_id, p.codigo, p.nombre, p.tipo, p.categoria, p.orden,
          p.unidad_medida, p.stock_minimo, p.alto_riesgo, p.laboratorio,
          p.reg_sanitario, p.presentacion]);
      productosCreados++;

      for (const lote of p.lotes) {
        await client.query(`
          INSERT INTO items_lotes (item_id, num_lote, cantidad, fecha_vencimiento)
          VALUES ($1, $2, $3, $4)
        `, [item.rows[0].id, lote.num_lote, lote.cantidad, lote.fecha_vencimiento]);
        lotesCreados++;
      }
    }

    // Marcar el equipo como con carga masiva ya realizada
    await client.query(`
      UPDATE equipos_emergencia SET
        carga_masiva_completada = true,
        carga_masiva_fecha = NOW(),
        carga_masiva_usuario_id = $1
      WHERE id = $2
    `, [req.usuario.id, equipo_id]);

    await client.query('COMMIT');

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'CREAR', 'items',
      `Carga masiva en ${equipo.rows[0].nombre}: ${productosCreados} productos, ${lotesCreados} lotes`, ip
    );

    res.status(201).json({
      mensaje: 'Carga masiva completada correctamente',
      productos_creados: productosCreados,
      lotes_creados: lotesCreados
    });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

// Solo admin — reabre la carga masiva de un equipo para permitir repetirla
const reabrirCarga = async (req, res) => {
  try {
    const { equipo_id } = req.params;

    const equipo = await pool.query(
      'SELECT nombre, carga_masiva_completada FROM equipos_emergencia WHERE id = $1', [equipo_id]
    );
    if (equipo.rows.length === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    if (!equipo.rows[0].carga_masiva_completada) {
      return res.status(400).json({ error: 'Este equipo no tiene una carga masiva registrada' });
    }

    await pool.query(`
      UPDATE equipos_emergencia SET
        carga_masiva_completada = false,
        carga_masiva_fecha = NULL,
        carga_masiva_usuario_id = NULL
      WHERE id = $1
    `, [equipo_id]);

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    await registrarAuditoria(
      req.usuario.id, 'EDITAR', 'items',
      `Reabrió la carga masiva del equipo ${equipo.rows[0].nombre}`, ip
    );

    res.json({ mensaje: `Carga masiva reabierta para ${equipo.rows[0].nombre}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { validarArchivo, confirmarCarga, reabrirCarga };