import React, { useState, useEffect } from 'react';
import { getEquipos, getServicios, getReporteEquipo, getReporteServicio } from '../services/api';
import { Printer, FileText } from 'lucide-react';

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

// ---------- Documento de un equipo ----------
function DocumentoEquipo({ config, equipo, items, verificacion }) {
  const porCategoria = CATEGORIAS
    .map(cat => ({ ...cat, items: items.filter(i => i.categoria === cat.valor) }))
    .filter(cat => cat.items.length > 0);

  const totalFilas = 6;

  return (
    <div className="doc bg-white border border-gray-300 p-6 mb-6">
      {/* Encabezado institucional */}
      <table className="w-full border-collapse border border-black mb-3 text-xs">
        <tbody>
          <tr>
            <td rowSpan={4} className="border border-black p-2 text-center align-middle w-1/5">
              {config?.logo_url && (
                <img src={config.logo_url} alt="Logo"
                  className="logo-doc mx-auto mb-1"
                  style={{ maxHeight: '90px', maxWidth: '100%', objectFit: 'contain' }}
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

      {/* Datos del equipo */}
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

      {/* Tabla de productos */}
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

      {/* Firmas */}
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

// ---------- Página ----------
export default function Reportes() {
  const [modo, setModo] = useState('equipo');
  const [equipos, setEquipos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [seleccion, setSeleccion] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getEquipos().then(res => setEquipos(res.data)).catch(() => {});
    getServicios().then(res => setServicios(res.data)).catch(() => {});
  }, []);

  const generar = async () => {
    if (!seleccion) return setError('Selecciona primero un equipo o servicio');
    setError('');
    setLoading(true);
    setData(null);
    try {
      const res = modo === 'equipo'
        ? await getReporteEquipo(seleccion)
        : await getReporteServicio(seleccion);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo generar el reporte');
    } finally {
      setLoading(false);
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
                             .logo-doc { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @page { size: letter portrait; margin: 12mm; }
          
        }
      `}</style>

      <div className="no-print flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Reportes</h2>
        {data && (
          <button onClick={() => window.print()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 flex items-center gap-2">
            <Printer size={16} /> Imprimir
          </button>
        )}
      </div>

      {error && (
        <div className="no-print bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Controles */}
      <div className="no-print bg-white rounded-lg border border-gray-200 p-4 grid grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Tipo de reporte</label>
          <select value={modo}
            onChange={(e) => { setModo(e.target.value); setSeleccion(''); setData(null); }}
            className={inputClass}>
            <option value="equipo">Por equipo</option>
            <option value="servicio">Consolidado por servicio</option>
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            {modo === 'equipo' ? 'Equipo' : 'Servicio'}
          </label>
          <select value={seleccion}
            onChange={(e) => { setSeleccion(e.target.value); setData(null); }}
            className={inputClass}>
            <option value="">-- Seleccionar --</option>
            {modo === 'equipo'
              ? equipos.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                ))
              : servicios.map(s => (
                  <option key={s.id} value={s.id}>{s.nombre}</option>
                ))}
          </select>
        </div>
        <div>
          <button onClick={generar} disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
            <FileText size={16} /> {loading ? 'Generando...' : 'Generar reporte'}
          </button>
        </div>
      </div>

      {/* Documento */}
      {data && (
        <div id="zona-impresion">
          {modo === 'equipo' ? (
            <DocumentoEquipo
              config={data.config}
              equipo={data.equipo}
              items={data.items}
              verificacion={data.verificacion}
            />
          ) : (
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
                />
              ))
            )
          )}
        </div>
      )}
    </div>
  );
}