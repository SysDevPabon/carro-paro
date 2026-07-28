import { useState, useEffect } from 'react';
import { getEquipos, getItemsPorVencer, getVerificacionesHoy } from '../services/api';

export default function Dashboard() {
  const [equipos, setEquipos] = useState([]);
  const [porVencer, setPorVencer] = useState([]);
  const [verificacionesHoy, setVerificacionesHoy] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eqRes, pvRes, vhRes] = await Promise.all([
          getEquipos(),
          getItemsPorVencer(),
          getVerificacionesHoy(),
        ]);
        setEquipos(eqRes.data);
        setPorVencer(pvRes.data);
        setVerificacionesHoy(vhRes.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-800">Dashboard</h2>

      {/* Métricas */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Equipos activos</p>
          <p className="text-3xl font-bold text-gray-800">{equipos.length}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Por vencer (30 días)</p>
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
      </div>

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

      {/* Alertas vencimiento */}
      {porVencer.length > 0 && (
        <div className="bg-white rounded-lg border border-red-200">
          <div className="px-4 py-3 border-b border-red-200 bg-red-50">
            <h3 className="font-semibold text-red-700">⚠️ Alertas de vencimiento</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {porVencer.map(item => (
              <div key={item.id} className="px-4 py-3 flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-800">{item.nombre}</p>
                  <p className="text-sm text-gray-500">{item.equipo_nombre}</p>
                </div>
                <span className="text-xs text-red-600 font-medium">
                  Vence: {new Date(item.fecha_vencimiento).toLocaleDateString('es-CO')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}