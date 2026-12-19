import axios from 'axios';

export const STORAGE_KEY_TOKEN = 'mi_raquelita_admin_token';

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Adjunta automáticamente el token JWT del administrador si existe
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(STORAGE_KEY_TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignorar si el navegador bloquea localStorage
  }
  return config;
});

// Autenticación Administrador
export const loginAdmin = (credenciales) => api.post('/auth/login', credenciales);
export const verificarSesionAdmin = () => api.get('/auth/verificar');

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