import { useState, useEffect } from 'react';
import { getEquipos, getItemsPorVencer, getVerificacionesHoy, getProximosMantenimientos } from '../services/api';

export default function Dashboard() {
  const [equipos, setEquipos] = useState([]);
  const [porVencer, setPorVencer] = useState([]);
  const [verificacionesHoy, setVerificacionesHoy] = useState([]);
  const [mantenimientos, setMantenimientos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eqRes, pvRes, vhRes, manRes] = await Promise.all([
          getEquipos(),
          getItemsPorVencer(),
          getVerificacionesHoy(),
          getProximosMantenimientos(),
        ]);
        setEquipos(eqRes.data);
        setPorVencer(pvRes.data);
        setVerificacionesHoy(vhRes.data);
        setMantenimientos(manRes.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const hoy = new Date();
  const en1Mes = new Date(); en1Mes.setMonth(en1Mes.getMonth() + 1);
  const en2Meses = new Date(); en2Meses.setMonth(en2Meses.getMonth() + 2);

  const getAlertaColor = (fecha) => {
    const f = new Date(fecha);
    if (f <= hoy) return { bg: 'bg-red-100 border-red-300', text: 'text-red-700', label: 'Vencido', badge: 'bg-red-600 text-white' };
    if (f <= en1Mes) return { bg: 'bg-red-50 border-red-200', text: 'text-red-600', label: 'Crítico', badge: 'bg-red-500 text-white' };
    if (f <= en2Meses) return { bg: 'bg-orange-50 border-orange-200', text: 'text-orange-600', label: 'Urgente', badge: 'bg-orange-500 text-white' };
    return { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-700', label: 'Próximo', badge: 'bg-yellow-500 text-white' };
  };

  const diasRestantes = (fecha) => {
    const f = new Date(fecha);
    const diff = Math.ceil((f - hoy) / (1000 * 60 * 60 * 24));
    if (diff < 0) return `Vencido hace ${Math.abs(diff)} días`;
    if (diff === 0) return 'Vence hoy';
    return `${diff} días restantes`;
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  const hayAmbas = porVencer.length > 0 && mantenimientos.length > 0;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-800">Dashboard</h2>

      {/* Métricas */}
      <div className="grid grid-cols-5 gap-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Equipos activos</p>
          <p className="text-3xl font-bold text-gray-800">{equipos.length}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Por vencer (4 meses)</p>
          <p className="text-3xl font-bold text-red-500">{porVencer.length}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Verificaciones hoy</p>
          <p className="text-3xl font-bold text-green-500">{verificacionesHoy.length}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Equipos abiertos</p>
          <p className="text-3xl font-bold text-yellow-500">
            {equipos.filter(e => e.estado === 'abierto').length}
          </p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Mantenimientos próximos</p>
          <p className="text-3xl font-bold text-blue-500">{mantenimientos.length}</p>
        </div>
      </div>

      {/* Medicamentos por vencer y Mantenimientos — lado a lado */}
      {(porVencer.length > 0 || mantenimientos.length > 0) && (
        <div className={`grid gap-4 ${hayAmbas ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {porVencer.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                <h3 className="font-semibold text-gray-800">⚠️ Medicamentos e insumos por vencer</h3>
                <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full font-medium">
                  {porVencer.length} items
                </span>
              </div>
              <div className="divide-y divide-gray-100 max-h-[28rem] overflow-y-auto">
                {porVencer.map(item => {
                  const alerta = getAlertaColor(item.fecha_vencimiento);
                  return (
                    <div key={item.id} className={`px-4 py-3 flex justify-between items-center border-l-4 ${alerta.bg}`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-gray-800">{item.nombre}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${alerta.badge}`}>
                            {alerta.label}
                          </span>
                          {item.alto_riesgo && (
                            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Alto riesgo</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {item.equipo_nombre} · Lote: {item.num_lote} · Cantidad: {item.cantidad}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className={`text-sm font-semibold ${alerta.text}`}>
                          {new Date(item.fecha_vencimiento).toLocaleDateString('es-CO')}
                        </p>
                        <p className={`text-xs ${alerta.text}`}>{diasRestantes(item.fecha_vencimiento)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mantenimientos.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                <h3 className="font-semibold text-gray-800">🔧 Mantenimientos próximos</h3>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
                  {mantenimientos.length} equipos
                </span>
              </div>
              <div className="divide-y divide-gray-100 max-h-[28rem] overflow-y-auto">
                {mantenimientos.map(m => {
                  const alerta = getAlertaColor(m.proxima_fecha);
                  return (
                    <div key={m.id} className={`px-4 py-3 flex justify-between items-center border-l-4 ${alerta.bg}`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-gray-800">{m.equipo_biomedico_nombre}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${alerta.badge}`}>
                            {alerta.label}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          Serial: {m.serial} · Último: {m.tipo || 'N/A'}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className={`text-sm font-semibold ${alerta.text}`}>
                          {new Date(m.proxima_fecha).toLocaleDateString('es-CO')}
                        </p>
                        <p className={`text-xs ${alerta.text}`}>{diasRestantes(m.proxima_fecha)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Equipos */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">Equipos de emergencia</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {equipos.map(equipo => (
            <div key={equipo.id} className="px-4 py-3 flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-800">{equipo.nombre}</p>
                <p className="text-sm text-gray-500">{equipo.servicio_nombre} · {equipo.tipo}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium
                ${equipo.estado === 'cerrado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {equipo.estado}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Verificaciones hoy */}
      {verificacionesHoy.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800">Verificaciones de hoy</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {verificacionesHoy.map(v => (
              <div key={v.id} className="px-4 py-3 flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-800">{v.equipo_nombre}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(v.fecha_hora).toLocaleTimeString('es-CO')} · {v.tipo}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {v.items_pendientes && (
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">⚠️ Pendientes</span>
                  )}
                  <span className={`text-xs px-2 py-1 rounded-full font-medium
                    ${v.estado_carro === 'cerrado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {v.estado_carro}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}