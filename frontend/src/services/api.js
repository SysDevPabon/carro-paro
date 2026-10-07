import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token guardado solo en memoria — se pierde intencionalmente al recargar la página
let authToken = null;
export const setAuthToken = (nuevoToken) => { authToken = nuevoToken; };

// Empresa activa para el rol regente (farmacia) — el selector la actualiza
let empresaActivaId = null;
export const setEmpresaActiva = (id) => { empresaActivaId = id; };
export const getEmpresaActivaId = () => empresaActivaId;

// Interceptor — agrega el token y la empresa activa (si aplica) a cada petición
api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  if (empresaActivaId) {
    config.headers['X-Empresa-Id'] = empresaActivaId;
  }
  return config;
});

// Interceptor — si el token expira o es inválido, redirige al login (excepto en el propio intento de login)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const esIntentoDeLogin = error.config?.url?.includes('/auth/login');
    if (!esIntentoDeLogin && (error.response?.status === 401 || error.response?.status === 403)) {
      authToken = null;
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Servicios
export const getServicios = () => api.get('/servicios');
export const createServicio = (data) => api.post('/servicios', data);
export const updateServicio = (id, data) => api.put(`/servicios/${id}`, data);
export const deleteServicio = (id) => api.delete(`/servicios/${id}`);

// Sedes
export const getSedes = () => api.get('/sedes');
export const createSede = (data) => api.post('/sedes', data);
export const updateSede = (id, data) => api.put(`/sedes/${id}`, data);

// Ubicaciones
export const getUbicaciones = () => api.get('/ubicaciones');
export const createUbicacion = (data) => api.post('/ubicaciones', data);
export const updateUbicacion = (id, data) => api.put(`/ubicaciones/${id}`, data);

// Empresas
export const getEmpresas = () => api.get('/empresas');
export const createEmpresa = (data) => api.post('/empresas', data);
export const updateEmpresa = (id, data) => api.put(`/empresas/${id}`, data);

// Equipos
export const getEquipos = () => api.get('/equipos');
export const getEquipoById = (id) => api.get(`/equipos/${id}`);
export const createEquipo = (data) => api.post('/equipos', data);
export const updateEquipo = (id, data) => api.put(`/equipos/${id}`, data);
export const cambiarEstadoEquipo = (id, data) => api.patch(`/equipos/${id}/estado`, data);

// Items
export const getItemsByEquipo = (equipo_id) => api.get(`/items/equipo/${equipo_id}`);
export const createItem = (data) => api.post('/items', data);
export const updateItem = (id, data) => api.put(`/items/${id}`, data);
export const deleteItem = (id) => api.delete(`/items/${id}`);
export const getItemsPorVencer = () => api.get('/items/por-vencer');
export const getItemsBajoStock = () => api.get('/items/bajo-stock');

// Lotes
export const getLotesByItem = (item_id) => api.get(`/lotes/item/${item_id}`);
export const createLote = (data) => api.post('/lotes', data);
export const updateLote = (id, data) => api.put(`/lotes/${id}`, data);
export const deleteLote = (id) => api.delete(`/lotes/${id}`);

// Configuración del documento
export const getConfigs = () => api.get('/config');
export const getConfigByClave = (clave) => api.get(`/config/${clave}`);
export const updateConfigDocumento = (id, data) => api.put(`/config/${id}`, data);

// Reportes
export const getReporteEquipo = (equipo_id) => api.get(`/reportes/equipo/${equipo_id}`);
export const getReporteServicio = (servicio_id) => api.get(`/reportes/servicio/${servicio_id}`);

// Carga masiva
export const validarCargaMasiva = (equipo_id, formData) =>
  api.post(`/carga-masiva/validar/${equipo_id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
export const confirmarCargaMasiva = (equipo_id, filas) =>
  api.post(`/carga-masiva/confirmar/${equipo_id}`, { filas });
export const reabrirCargaMasiva = (equipo_id) =>
  api.patch(`/carga-masiva/reabrir/${equipo_id}`);
export const getReporteUtilizados = (equipo_id, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/reportes/utilizados/${equipo_id}${query ? `?${query}` : ''}`);
};

export const getReporteGestion = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/reportes/gestion${query ? `?${query}` : ''}`);
};

export const descargarReporteGestionExcel = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await api.get(`/reportes/gestion/excel${query ? `?${query}` : ''}`, {
    responseType: 'blob'
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'reporte_gestion.xlsx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// Última verificación de un equipo
export const getUltimaVerificacion = (equipo_id) => api.get(`/verificaciones/ultima/${equipo_id}`);

// Movimientos
export const getMovimientos = () => api.get('/movimientos');
export const getMovimientosPendientes = () => api.get('/movimientos/pendientes');
export const getMovimientosByEquipo = (equipo_id) => api.get(`/movimientos/equipo/${equipo_id}`);
export const createMovimiento = (data) => api.post('/movimientos', data);

// Reposiciones
export const getReposiciones = () => api.get('/reposiciones');
export const getReposicionesByMovimiento = (movimiento_id) => api.get(`/reposiciones/movimiento/${movimiento_id}`);
export const createReposicion = (data) => api.post('/reposiciones', data);

// Verificaciones
export const getVerificaciones = () => api.get('/verificaciones');
export const getVerificacionesHoy = () => api.get('/verificaciones/hoy');
export const createVerificacion = (data) => api.post('/verificaciones', data);

// Usuarios
export const getUsuarios = () => api.get('/usuarios');
export const getUsuariosSelector = () => api.get('/usuarios/selector');
export const createUsuario = (data) => api.post('/usuarios', data);
export const updateUsuario = (id, data) => api.put(`/usuarios/${id}`, data);
export const cambiarPassword = (id, data) => api.patch(`/usuarios/${id}/password`, data);
export const toggleActivo = (id) => api.patch(`/usuarios/${id}/toggle`);

// Auditoría
export const getAuditoria = () => api.get('/auditoria');
export const getAuditoriaByUsuario = (usuario_id) => api.get(`/auditoria/usuario/${usuario_id}`);
export const getAuditoriaByModulo = (modulo) => api.get(`/auditoria/modulo/${modulo}`);

// Equipos biomédicos
export const getEquiposBiomedicos = () => api.get('/equipos-biomedicos');
export const getEquipoBiomedicoById = (id) => api.get(`/equipos-biomedicos/${id}`);
export const getEquiposBiomedicosByEquipo = (equipo_id) => api.get(`/equipos-biomedicos/equipo/${equipo_id}`);
export const getMovimientosBiomedico = (id) => api.get(`/equipos-biomedicos/${id}/movimientos`);
export const createEquipoBiomedico = (data) => api.post('/equipos-biomedicos', data);
export const updateEquipoBiomedico = (id, data) => api.put(`/equipos-biomedicos/${id}`, data);
export const deleteEquipoBiomedico = (id) => api.delete(`/equipos-biomedicos/${id}`);

// Mantenimientos
export const getMantenimientosByEquipo = (equipo_biomedico_id) => api.get(`/mantenimientos/equipo/${equipo_biomedico_id}`);
export const getProximosMantenimientos = () => api.get('/mantenimientos/proximos');
export const createMantenimiento = (data) => api.post('/mantenimientos', data);

// Permisos por módulo y rol
export const getMisModulos = () => api.get('/permisos/mis-modulos');
export const getMatrizPermisos = () => api.get('/permisos');
export const actualizarPermiso = (data) => api.put('/permisos', data);

export default api;