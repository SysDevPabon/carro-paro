import React, { useState, useEffect } from 'react';
import {
  getEquipos, getServicios, getReporteEquipo, getReporteServicio,
  getReporteUtilizados, getReporteGestion, descargarReporteGestionExcel
} from '../services/api';
import { Printer, FileText, Download } from 'lucide-react';

const CATEGORIAS = [
  { valor: 'medicamentos', label: 'MEDICAMENTOS' },
  { valor: 'medicamentos_control', label: 'MEDICAMENTOS DE CONTROL' },
  { valor: 'liquidos', label: 'LIQUIDOS' },
  { valor: 'insumos', label: 'INSUMOS' },
  { valor: 'insumos_via_aerea', label: 'INSUMOS VIA AEREA' },
  { valor: 'insumos_adicionales', label: 'INSUMOS ADICIONALES' },
];

const hoy = new Date();
const en4Meses = new Date(); en4Meses.setMonth(en4Meses.getMonth() + 4);

const proximoAVencer = (fecha) => {
  if (!fecha) return false;
  return new Date(fecha) <= en4Meses;
};

const fmtFecha = (f) => {
  if (!f) return '';
  const soloFecha = f.split('T')[0];
  const [a, m, d] = soloFecha.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-CO');
};

const plural = (cantidad, unidad) => {
  if (cantidad === 1) return unidad.toUpperCase();
  const irregulares = { par: 'PARES' };
  return (irregulares[unidad] || `${unidad}s`).toUpperCase();
};

// ---------- Documento de un equipo (FR-GAH-10) ----------
function DocumentoEquipo({ config, equipo, items, verificacion, biomedicos }) {
  const porCategoria = CATEGORIAS
    .map(cat => ({ ...cat, items: items.filter(i => i.categoria === cat.valor) }))
    .filter(cat => cat.items.length > 0);

  const totalFilas = 6;

  return (
    <div className="doc bg-white border border-gray-300 p-6 mb-6">
      <table className="w-full border-collapse border border-black mb-3 text-xs">
        <tbody>
          <tr>
            <td rowSpan={4} className="border border-black p-2 text-center align-middle w-1/5">
              {config?.logo_url && (
                <img src={config.logo_url} alt="Logo"
                  className="logo-doc mx-auto"
                  style={{ maxHeight: '70px', maxWidth: '100%', objectFit: 'contain' }}
                  onError={(e) => { e.target.style.display = 'none'; }} />
              )}
            </td>
            <td className="border border-black p-1 text-center font-bold">
              {config?.proceso || ''}
            </td>
            <td className="border border-black p-1 w-1/5">Código: {config?.codigo || ''}</td>
          </tr>
          <tr>
            <td rowSpan={3} className="border border-black p-2 text-center align-middle font-bold text-sm">
              {config?.titulo || ''}
            </td>
            <td className="border border-black p-1">Versión: {config?.version || ''}</td>
          </tr>
          <tr>
            <td className="border border-black p-1">Fecha: {fmtFecha(config?.fecha_formato)}</td>
          </tr>
          <tr>
            <td className="border border-black p-1">Página: 1 de 1</td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-black mb-3 text-xs">
        <tbody>
          <tr>
            <td className="border border-black p-1 font-bold w-32">SERVICIO:</td>
            <td className="border border-black p-1">{equipo.servicio_nombre}</td>
            <td className="border border-black p-1 font-bold w-32">EQUIPO:</td>
            <td className="border border-black p-1">{equipo.nombre}</td>
          </tr>
          <tr>
            <td className="border border-black p-1 font-bold">UBICACIÓN:</td>
            <td className="border border-black p-1">{equipo.ubicacion || ''}</td>
            <td className="border border-black p-1 font-bold">N° CANDADO:</td>
            <td className="border border-black p-1">{equipo.num_candado || ''}</td>
          </tr>
          <tr>
            <td className="border border-black p-1 font-bold">FECHA REVISIÓN:</td>
            <td className="border border-black p-1">
              {verificacion ? new Date(verificacion.fecha_hora).toLocaleString('es-CO') : ''}
            </td>
            <td className="border border-black p-1 font-bold">ESTADO:</td>
            <td className="border border-black p-1 uppercase">
              {verificacion?.estado_carro || equipo.estado}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-black text-xs">
        <thead>
          <tr className="bg-gray-200">
            <th className="border border-black p-1 w-10">N°</th>
            <th className="border border-black p-1">PRODUCTO Y CONCENTRACIÓN</th>
            <th className="border border-black p-1 w-20">CANTIDAD</th>
            <th className="border border-black p-1 w-32">LOTE</th>
            <th className="border border-black p-1 w-40">REGISTRO SANITARIO</th>
            <th className="border border-black p-1 w-28">VENCIMIENTO</th>
          </tr>
        </thead>
        <tbody>
          {porCategoria.map(cat => (
            <React.Fragment key={cat.valor}>
              <tr>
                <td colSpan={totalFilas} className="border border-black p-1 bg-gray-100 font-bold text-center">
                  {cat.label}
                </td>
              </tr>

              {cat.items.map(item => {
                const lotes = item.lotes || [];
                const filas = lotes.length || 1;
                return (
                  <React.Fragment key={item.id}>
                    {lotes.length === 0 ? (
                      <tr>
                        <td className="border border-black p-1 text-center">{item.orden || ''}</td>
                        <td className="border border-black p-1">{item.nombre}</td>
                        <td className="border border-black p-1 text-center">0</td>
                        <td className="border border-black p-1"></td>
                        <td className="border border-black p-1">{item.reg_sanitario || ''}</td>
                        <td className="border border-black p-1 text-center"></td>
                      </tr>
                    ) : (
                      lotes.map((lote, idx) => (
                        <tr key={lote.id} className={proximoAVencer(lote.fecha_vencimiento) ? 'vence-pronto' : ''}>
                          {idx === 0 && (
                            <>
                              <td rowSpan={filas} className="border border-black p-1 text-center align-top">
                                {item.orden || ''}
                              </td>
                              <td rowSpan={filas} className="border border-black p-1 align-top">
                                {item.nombre}
                              </td>
                            </>
                          )}
                          <td className="border border-black p-1 text-center">{lote.cantidad}</td>
                          <td className="border border-black p-1">{lote.num_lote}</td>
                          <td className="border border-black p-1">{item.reg_sanitario || ''}</td>
                          <td className="border border-black p-1 text-center">
                            {fmtFecha(lote.fecha_vencimiento)}
                          </td>
                        </tr>
                      ))
                    )}
                    <tr>
                      <td className="border border-black p-1"></td>
                      <td colSpan={5} className="border border-black p-1 font-bold">
                        TOTAL: {item.cantidad_total} {plural(item.cantidad_total, item.unidad_medida)}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      {/* Equipos biomédicos asignados */}
      {biomedicos && biomedicos.length > 0 && (
        <table className="w-full border-collapse border border-black mt-3 text-xs">
          <thead>
            <tr className="bg-gray-200">
              <th colSpan={4} className="border border-black p-1 text-center font-bold">
                EQUIPOS BIOMÉDICOS ASIGNADOS
              </th>
            </tr>
            <tr>
              <th className="border border-black p-1">NOMBRE</th>
              <th className="border border-black p-1">MARCA</th>
              <th className="border border-black p-1">MODELO</th>
              <th className="border border-black p-1">SERIAL</th>
            </tr>
          </thead>
          <tbody>
            {biomedicos.map((b, i) => (
              <tr key={i}>
                <td className="border border-black p-1">{b.nombre}</td>
                <td className="border border-black p-1">{b.marca || ''}</td>
                <td className="border border-black p-1">{b.modelo || ''}</td>
                <td className="border border-black p-1">{b.serial}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Observaciones */}
      <table className="w-full border-collapse border border-black mt-3 text-xs">
        <tbody>
          <tr>
            <td className="border border-black p-1 font-bold w-36 align-top">OBSERVACIONES:</td>
            <td className="border border-black p-1 h-16 align-top">
              {verificacion?.observaciones || ''}
              {verificacion?.items_pendientes && (
                <div className="mt-1 font-bold">
                  PENDIENTES DE REPOSICIÓN — Justificación: {verificacion.justificacion}
                </div>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-black mt-3 text-xs">
        <tbody>
          <tr>
            <td className="border border-black p-1 font-bold w-1/3">
              Responsable de Servicio Farmacéutico:
            </td>
            <td className="border border-black p-1 uppercase">
              {verificacion?.responsable_farmacia_nombre || ''}
            </td>
          </tr>
          <tr>
            <td className="border border-black p-1 font-bold">Responsable del servicio:</td>
            <td className="border border-black p-1 uppercase">
              {verificacion?.responsable_servicio_nombre || ''}
            </td>
          </tr>
          <tr>
            <td className="border border-black p-1 font-bold">Jefe del servicio (confirma inventario):</td>
            <td className="border border-black p-1 uppercase">
              {verificacion?.jefe_servicio_nombre || ''}
            </td>
          </tr>
        </tbody>
      </table>

      {!verificacion && (
        <p className="no-print text-xs text-orange-600 mt-2">
          Este equipo no tiene verificaciones registradas — las observaciones y firmas aparecen vacías.
        </p>
      )}
    </div>
  );
}

// ---------- Bitácora de uso y reposición (FR-GDH-39) ----------
function DocumentoUtilizados({ config, equipo, periodo, filas }) {
  const fmtFechaHora = (f) => new Date(f).toLocaleDateString('es-CO');

  return (
    <div className="doc bg-white border border-gray-300 p-6 mb-6">
      <table className="w-full border-collapse border border-black mb-3 text-xs">
        <tbody>
          <tr>
            <td rowSpan={4} className="border border-black p-2 text-center align-middle w-1/6">
              {config?.logo_url && (
                <img src={config.logo_url} alt="Logo"
                  className="logo-doc mx-auto"
                  style={{ maxHeight: '60px', maxWidth: '100%', objectFit: 'contain' }}
                  onError={(e) => { e.target.style.display = 'none'; }} />
              )}
            </td>
            <td className="border border-black p-1 text-center font-bold">
              {config?.proceso || ''}
            </td>
            <td className="border border-black p-1 w-1/6">Código: {config?.codigo || ''}</td>
          </tr>
          <tr>
            <td rowSpan={3} className="border border-black p-2 text-center align-middle font-bold">
              {config?.titulo || ''}
            </td>
            <td className="border border-black p-1">Versión: {config?.version || ''}</td>
          </tr>
          <tr>
            <td className="border border-black p-1">Fecha: {fmtFecha(config?.fecha_formato)}</td>
          </tr>
          <tr>
            <td className="border border-black p-1">Página: 1 de 1</td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-black mb-3 text-xs">
        <tbody>
          <tr>
            <td className="border border-black p-1 font-bold w-28">SERVICIO:</td>
            <td className="border border-black p-1">{equipo.servicio_nombre}</td>
            <td className="border border-black p-1 font-bold w-28">EQUIPO:</td>
            <td className="border border-black p-1">{equipo.nombre}</td>
            <td className="border border-black p-1 font-bold w-24">PERÍODO:</td>
            <td className="border border-black p-1">
              {periodo.desde || periodo.hasta
                ? `${fmtFecha(periodo.desde) || '...'} a ${fmtFecha(periodo.hasta) || '...'}`
                : 'Todos los registros'}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-black" style={{ fontSize: '9px' }}>
        <thead>
          <tr className="bg-gray-200">
            <th className="border border-black p-1">FECHA</th>
            <th className="border border-black p-1">NOMBRE DEL PACIENTE</th>
            <th className="border border-black p-1">MEDICAMENTO O DISPOSITIVO UTILIZADO</th>
            <th className="border border-black p-1">PRESENTACION</th>
            <th className="border border-black p-1">INVIMA</th>
            <th className="border border-black p-1">LOTE</th>
            <th className="border border-black p-1">MEDICAMENTO O DISPOSITIVO REPUESTO</th>
            <th className="border border-black p-1">PRESENTACION</th>
            <th className="border border-black p-1">INVIMA</th>
            <th className="border border-black p-1">LOTE</th>
            <th className="border border-black p-1">OBSERVACIONES</th>
            <th className="border border-black p-1">ENFERMERA RESPONSABLE</th>
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={12} className="border border-black p-3 text-center text-gray-500">
                No hay movimientos registrados en el período
              </td>
            </tr>
          ) : (
            filas.map(f => {
              const sinReponer = !f.reposicion_id;
              return (
                <tr key={f.movimiento_id}>
                  <td className="border border-black p-1 text-center whitespace-nowrap">
                    {fmtFechaHora(f.fecha_hora)}
                  </td>
                  <td className="border border-black p-1">{f.nombre_paciente || ''}</td>
                  <td className="border border-black p-1">{f.usado_nombre}</td>
                  <td className="border border-black p-1">{f.usado_presentacion || ''}</td>
                  <td className="border border-black p-1">{f.usado_invima || ''}</td>
                  <td className="border border-black p-1">{f.usado_lote || ''}</td>
                  <td className="border border-black p-1">
                    {sinReponer
                      ? <span className="font-bold">PENDIENTE</span>
                      : f.repuesto_nombre}
                  </td>
                  <td className="border border-black p-1">
                    {f.presentacion_repuesto || f.repuesto_presentacion_item || ''}
                  </td>
                  <td className="border border-black p-1">{f.repuesto_invima || ''}</td>
                  <td className="border border-black p-1">{f.repuesto_lote || ''}</td>
                  <td className="border border-black p-1">
                    {[f.observaciones_uso, f.observaciones_reposicion].filter(Boolean).join(' / ')}
                  </td>
                  <td className="border border-black p-1">{f.enfermera_responsable || ''}</td>
                </tr>
              );
            })
          )}

          {Array.from({ length: Math.max(0, 12 - filas.length) }).map((_, i) => (
            <tr key={`vacia-${i}`}>
              {Array.from({ length: 12 }).map((__, j) => (
                <td key={j} className="border border-black p-1">&nbsp;</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Reporte de gestión — toda la clínica, por período ----------
function DocumentoGestion({ periodo, resumen, detalle, totales }) {
  return (
    <div className="doc bg-white border border-gray-300 p-6 mb-6">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-gray-800">Reporte de gestión — Movimientos y reposiciones</h2>
        <p className="text-sm text-gray-500">
          {periodo.desde || periodo.hasta
            ? `Período: ${fmtFecha(periodo.desde) || '...'} a ${fmtFecha(periodo.hasta) || '...'}`
            : 'Todos los registros'}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4 no-print">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <p className="text-xs text-gray-500">Movimientos totales</p>
          <p className="text-2xl font-bold text-gray-800">{totales.movimientos}</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <p className="text-xs text-gray-500">Pendientes de reposición</p>
          <p className="text-2xl font-bold text-orange-600">{totales.pendientes}</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <p className="text-xs text-gray-500">Productos distintos usados</p>
          <p className="text-2xl font-bold text-gray-800">{resumen.length}</p>
        </div>
      </div>

      <h3 className="font-semibold text-gray-800 text-sm mb-2">Resumen por producto</h3>
      <table className="w-full border-collapse border border-black text-xs mb-6">
        <thead>
          <tr className="bg-gray-200">
            <th className="border border-black p-1">Producto</th>
            <th className="border border-black p-1">Categoría</th>
            <th className="border border-black p-1">Movimientos</th>
            <th className="border border-black p-1">Total usado</th>
            <th className="border border-black p-1">Total repuesto</th>
            <th className="border border-black p-1">Pendientes</th>
          </tr>
        </thead>
        <tbody>
          {resumen.length === 0 ? (
            <tr><td colSpan={6} className="border border-black p-3 text-center text-gray-500">Sin movimientos en el período</td></tr>
          ) : resumen.map((r, i) => (
            <tr key={i}>
              <td className="border border-black p-1">{r.nombre}</td>
              <td className="border border-black p-1">{r.categoria}</td>
              <td className="border border-black p-1 text-center">{r.num_movimientos}</td>
              <td className="border border-black p-1 text-center">{r.total_usado} {r.unidad_medida}</td>
              <td className="border border-black p-1 text-center">{r.total_repuesto} {r.unidad_medida}</td>
              <td className={`border border-black p-1 text-center ${r.pendientes > 0 ? 'font-bold text-red-700' : ''}`}>
                {r.pendientes}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="font-semibold text-gray-800 text-sm mb-2">Detalle de movimientos</h3>
      <table className="w-full border-collapse border border-black" style={{ fontSize: '9px' }}>
        <thead>
          <tr className="bg-gray-200">
            <th className="border border-black p-1">Folio</th>
            <th className="border border-black p-1">Fecha</th>
            <th className="border border-black p-1">Servicio</th>
            <th className="border border-black p-1">Equipo</th>
            <th className="border border-black p-1">Producto usado</th>
            <th className="border border-black p-1">Lote</th>
            <th className="border border-black p-1">Cant.</th>
            <th className="border border-black p-1">Motivo</th>
            <th className="border border-black p-1">Responsable</th>
            <th className="border border-black p-1">Estado</th>
          </tr>
        </thead>
        <tbody>
          {detalle.length === 0 ? (
            <tr><td colSpan={10} className="border border-black p-3 text-center text-gray-500">Sin movimientos en el período</td></tr>
          ) : detalle.map((f, i) => (
            <tr key={i}>
              <td className="border border-black p-1 text-center whitespace-nowrap">
                {f.folio ? `MOV-${String(f.folio).padStart(4, '0')}` : ''}
              </td>
              <td className="border border-black p-1 whitespace-nowrap">
                {new Date(f.fecha_hora).toLocaleDateString('es-CO')}
              </td>
              <td className="border border-black p-1">{f.servicio_nombre}</td>
              <td className="border border-black p-1">{f.equipo_nombre}</td>
              <td className="border border-black p-1">{f.producto_usado}</td>
              <td className="border border-black p-1">{f.lote_usado}</td>
              <td className="border border-black p-1 text-center">{f.cantidad_usada}</td>
              <td className="border border-black p-1">{f.descripcion}</td>
              <td className="border border-black p-1">{f.usuario_nombre}</td>
              <td className="border border-black p-1 text-center">
                {f.reposicion_id ? 'Repuesto' : <span className="font-bold">Pendiente</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Página ----------
export default function Reportes() {
  const [modo, setModo] = useState('equipo');
  const [equipos, setEquipos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [seleccion, setSeleccion] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  useEffect(() => {
    getEquipos().then(res => setEquipos(res.data)).catch(() => {});
    getServicios().then(res => setServicios(res.data)).catch(() => {});
  }, []);

  const necesitaSeleccion = modo === 'equipo' || modo === 'servicio' || modo === 'utilizados';

  const generar = async () => {
    if (necesitaSeleccion && !seleccion) return setError('Selecciona primero un equipo o servicio');
    setError('');
    setLoading(true);
    setData(null);
    try {
      let res;
      if (modo === 'equipo') {
        res = await getReporteEquipo(seleccion);
      } else if (modo === 'servicio') {
        res = await getReporteServicio(seleccion);
      } else if (modo === 'utilizados') {
        const params = {};
        if (desde) params.desde = desde;
        if (hasta) params.hasta = hasta;
        res = await getReporteUtilizados(seleccion, params);
      } else {
        const params = {};
        if (desde) params.desde = desde;
        if (hasta) params.hasta = hasta;
        res = await getReporteGestion(params);
      }
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo generar el reporte');
    } finally {
      setLoading(false);
    }
  };

  const descargarExcel = async () => {
    setDescargando(true);
    setError('');
    try {
      const params = {};
      if (desde) params.desde = desde;
      if (hasta) params.hasta = hasta;
      await descargarReporteGestionExcel(params);
    } catch (err) {
      setError('No se pudo descargar el Excel');
    } finally {
      setDescargando(false);
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  return (
    <div className="space-y-4">
      <style>{`
        .vence-pronto td { background: #000 !important; color: #fff !important; }
        @media print {
          body * { visibility: hidden; }
          #zona-impresion, #zona-impresion * { visibility: visible; }
          #zona-impresion { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
          .doc { border: none !important; padding: 0 !important; margin-bottom: 0 !important; }
          .doc + .doc { page-break-before: always; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; }
          thead { display: table-header-group; }
          .vence-pronto td { background: #000 !important; color: #fff !important;
                             -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .logo-doc { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @page { size: letter landscape; margin: 10mm; }
        }
      `}</style>

      <div className="no-print flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Reportes</h2>
        <div className="flex gap-2">
          {modo === 'gestion' && data && (
            <button onClick={descargarExcel} disabled={descargando}
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
              <Download size={16} /> {descargando ? 'Descargando...' : 'Descargar Excel'}
            </button>
          )}
          {data && (
            <button onClick={() => window.print()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 flex items-center gap-2">
              <Printer size={16} /> Imprimir
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="no-print bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="no-print bg-white rounded-lg border border-gray-200 p-4 space-y-3">
        <div className="grid grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Tipo de reporte</label>
            <select value={modo}
              onChange={(e) => { setModo(e.target.value); setSeleccion(''); setData(null); setError(''); }}
              className={inputClass}>
              <option value="equipo">Inventario por equipo (FR-GAH-10)</option>
              <option value="servicio">Inventario consolidado por servicio</option>
              <option value="utilizados">Medicamentos utilizados (FR-GDH-39)</option>
              <option value="gestion">Gestión — toda la clínica por período</option>
            </select>
          </div>

          {necesitaSeleccion && (
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                {modo === 'servicio' ? 'Servicio' : 'Equipo'}
              </label>
              <select value={seleccion}
                onChange={(e) => { setSeleccion(e.target.value); setData(null); }}
                className={inputClass}>
                <option value="">-- Seleccionar --</option>
                {modo === 'servicio'
                  ? servicios.map(s => (
                      <option key={s.id} value={s.id}>{s.nombre}</option>
                    ))
                  : equipos.map(e => (
                      <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                    ))}
              </select>
            </div>
          )}

          <div>
            <button onClick={generar} disabled={loading}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
              <FileText size={16} /> {loading ? 'Generando...' : 'Generar reporte'}
            </button>
          </div>
        </div>

        {(modo === 'utilizados' || modo === 'gestion') && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Desde</label>
              <input type="date" value={desde}
                onChange={(e) => setDesde(e.target.value)}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Hasta</label>
              <input type="date" value={hasta}
                onChange={(e) => setHasta(e.target.value)}
                className={inputClass} />
            </div>
          </div>
        )}
      </div>

      {data && (
        <div id="zona-impresion">
          {modo === 'equipo' && (
            <DocumentoEquipo
              config={data.config}
              equipo={data.equipo}
              items={data.items}
              verificacion={data.verificacion}
              biomedicos={data.biomedicos}
            />
          )}

          {modo === 'servicio' && (
            data.equipos.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-lg p-6 text-center text-gray-400">
                Este servicio no tiene equipos activos
              </div>
            ) : (
              data.equipos.map(rep => (
                <DocumentoEquipo
                  key={rep.equipo.id}
                  config={data.config}
                  equipo={rep.equipo}
                  items={rep.items}
                  verificacion={rep.verificacion}
                  biomedicos={rep.biomedicos}
                />
              ))
            )
          )}

          {modo === 'utilizados' && (
            <DocumentoUtilizados
              config={data.config}
              equipo={data.equipo}
              periodo={data.periodo}
              filas={data.filas}
            />
          )}

          {modo === 'gestion' && (
            <DocumentoGestion
              periodo={data.periodo}
              resumen={data.resumen}
              detalle={data.detalle}
              totales={data.totales}
            />
          )}
        </div>
      )}
    </div>
  );
}