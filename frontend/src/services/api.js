import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Dashboard
export const getDashboard = () => api.get('/dashboard');

// Categorías
export const getCategorias = () => api.get('/categorias');
export const crearCategoria = (data) => api.post('/categorias', data);
export const eliminarCategoria = (id) => api.delete(`/categorias/${id}`);

// Productos
export const getProductos = (params) => api.get('/productos', { params });
export const getProductoPorId = (id) => api.get(`/productos/${id}`);
export const crearProducto = (data) => api.post('/productos', data);
export const actualizarProducto = (id, data) => api.put(`/productos/${id}`, data);
export const cambiarDisponibilidadProducto = (id, disponible) =>
  api.patch(`/productos/${id}/disponibilidad`, { disponible });
export const eliminarProducto = (id) => api.delete(`/productos/${id}`);

// Zonas
export const getZonas = () => api.get('/zonas');

// Reservas
export const getReservas = (params) => api.get('/reservas', { params });
export const getDisponibilidadReservas = (fecha, id_zona) =>
  api.get('/reservas/disponibilidad', {
    params: id_zona ? { fecha, id_zona } : { fecha },
  });
export const crearReserva = (data) => api.post('/reservas', data);
export const actualizarReserva = (id, data) => api.put(`/reservas/${id}`, data);
export const cambiarEstadoReserva = (id, estado) =>
  api.patch(`/reservas/${id}/estado`, { estado });
export const eliminarReserva = (id) => api.delete(`/reservas/${id}`);

export default api;