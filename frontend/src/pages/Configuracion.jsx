import React, { useState, useEffect } from 'react';
import { getConfigs, updateConfigDocumento } from '../services/api';
import { Save } from 'lucide-react';

const fmtFecha = (f) => {
  if (!f) return '';
  const soloFecha = f.split('T')[0];
  const [a, m, d] = soloFecha.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-CO');
};

const formVacio = {
  proceso: '', titulo: '', codigo: '', version: '',
  fecha_formato: '', nombre_institucion: '', logo_url: ''
};

const desdeConfig = (c) => ({
  proceso: c.proceso || '',
  titulo: c.titulo || '',
  codigo: c.codigo || '',
  version: c.version || '',
  fecha_formato: c.fecha_formato ? c.fecha_formato.split('T')[0] : '',
  nombre_institucion: c.nombre_institucion || '',
  logo_url: c.logo_url || ''
});

export default function Configuracion() {
  const [formatos, setFormatos] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [form, setForm] = useState(formVacio);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = async () => {
    try {
      const res = await getConfigs();
      setFormatos(res.data);
      if (res.data.length > 0) {
        setSeleccionado(res.data[0]);
        setForm(desdeConfig(res.data[0]));
      }
    } catch {
      setError('No se pudieron cargar los formatos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const cambiarFormato = (id) => {
    const f = formatos.find(x => x.id === id);
    if (!f) return;
    setSeleccionado(f);
    setForm(desdeConfig(f));
    setError('');
    setExito('');
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setExito('');

    if (!form.codigo.trim()) return setError('El código del formato es obligatorio');
    if (!form.version.trim()) return setError('La versión es obligatoria');
    if (!form.titulo.trim()) return setError('El título es obligatorio');

    setGuardando(true);
    try {
      const res = await updateConfigDocumento(seleccionado.id, form);
      setFormatos(prev => prev.map(f => f.id === res.data.id ? res.data : f));
      setSeleccionado(res.data);
      setExito('Formato actualizado correctamente');
      setTimeout(() => setExito(''), 4000);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el formato');
    } finally {
      setGuardando(false);
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  if (formatos.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
        No hay formatos registrados en el sistema.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Configuración de formatos</h2>
        <p className="text-sm text-gray-500 mt-1">
          Estos datos aparecen en el encabezado de los reportes impresos.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}
      {exito && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          {exito}
        </div>
      )}

      {/* Selector de formato */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm text-gray-600 mb-1">Formato a configurar</label>
        <select value={seleccionado?.id || ''}
          onChange={(e) => cambiarFormato(e.target.value)}
          className={inputClass}>
          {formatos.map(f => (
            <option key={f.id} value={f.id}>{f.codigo} · {f.titulo}</option>
          ))}
        </select>
      </div>

      {/* Formulario */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <form onSubmit={guardar} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-sm text-gray-600 mb-1">Nombre de la institución</label>
            <input type="text" value={form.nombre_institucion}
              onChange={(e) => setForm({ ...form, nombre_institucion: e.target.value })}
              className={inputClass} />
          </div>
          <div className="col-span-2">
            <label className="block text-sm text-gray-600 mb-1">Proceso</label>
            <input type="text" value={form.proceso}
              onChange={(e) => setForm({ ...form, proceso: e.target.value })}
              className={inputClass} />
          </div>
          <div className="col-span-2">
            <label className="block text-sm text-gray-600 mb-1">Título del formato *</label>
            <input type="text" value={form.titulo} required
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              className={inputClass} />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Código *</label>
            <input type="text" value={form.codigo} required
              onChange={(e) => setForm({ ...form, codigo: e.target.value })}
              className={inputClass} />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Versión *</label>
            <input type="text" value={form.version} required
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className={inputClass} />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Fecha del formato</label>
            <input type="date" value={form.fecha_formato}
              onChange={(e) => setForm({ ...form, fecha_formato: e.target.value })}
              className={inputClass} />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Ruta del logo</label>
            <input type="text" value={form.logo_url}
              placeholder="/logo.png"
              onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
              className={inputClass} />
            <p className="text-xs text-gray-400 mt-1">
              El archivo debe estar en la carpeta <code>public</code> del sistema
            </p>
          </div>

          <div className="col-span-2 flex gap-2 pt-2">
            <button type="submit" disabled={guardando}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
              <Save size={16} /> {guardando ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>

      {/* Vista previa */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-800 mb-3 text-sm">Vista previa del encabezado</h3>
        <table className="w-full border-collapse border border-black text-xs">
          <tbody>
            <tr>
              <td rowSpan={4} className="border border-black p-2 text-center align-middle w-1/5">
                {form.logo_url && (
                  <img src={form.logo_url} alt="Logo"
                    style={{ maxHeight: '70px', maxWidth: '100%', objectFit: 'contain' }}
                    className="mx-auto"
                    onError={(e) => { e.target.style.display = 'none'; }} />
                )}
              </td>
              <td className="border border-black p-1 text-center font-bold">{form.proceso}</td>
              <td className="border border-black p-1 w-1/5">Código: {form.codigo}</td>
            </tr>
            <tr>
              <td rowSpan={3} className="border border-black p-2 text-center align-middle font-bold text-sm">
                {form.titulo}
              </td>
              <td className="border border-black p-1">Versión: {form.version}</td>
            </tr>
            <tr>
              <td className="border border-black p-1">Fecha: {fmtFecha(form.fecha_formato)}</td>
            </tr>
            <tr>
              <td className="border border-black p-1">Página: 1 de 1</td>
            </tr>
          </tbody>
        </table>
        {seleccionado && (
          <p className="text-xs text-gray-500 mt-2">
            Última actualización: {new Date(seleccionado.updated_at).toLocaleString('es-CO')}
          </p>
        )}
      </div>
    </div>
  );
}