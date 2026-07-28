import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Servicios
export const getServicios = () => api.get('/servicios');
export const createServicio = (data) => api.post('/servicios', data);
export const updateServicio = (id, data) => api.put(`/servicios/${id}`, data);
export const deleteServicio = (id) => api.delete(`/servicios/${id}`);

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

// Movimientos
export const getMovimientos = () => api.get('/movimientos');
export const getMovimientosByEquipo = (equipo_id) => api.get(`/movimientos/equipo/${equipo_id}`);
export const createMovimiento = (data) => api.post('/movimientos', data);

// Reposiciones
export const getReposiciones = () => api.get('/reposiciones');
export const createReposicion = (data) => api.post('/reposiciones', data);

// Verificaciones
export const getVerificaciones = () => api.get('/verificaciones');
export const getVerificacionesHoy = () => api.get('/verificaciones/hoy');
export const createVerificacion = (data) => api.post('/verificaciones', data);

export default api;