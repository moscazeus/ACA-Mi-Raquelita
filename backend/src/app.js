const express = require('express');
const cors = require('cors');
const pool = require('./db');

const authRoutes = require('./routes/auth.routes');
const categoriasRoutes = require('./routes/categorias.routes');
const productosRoutes = require('./routes/productos.routes');
const zonasRoutes = require('./routes/zonas.routes');
const reservasRoutes = require('./routes/reservas.routes');
const dashboardRoutes = require('./routes/dashboard.routes');

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());

// Ruta de verificación de estado
app.get('/api/salud', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT COUNT(*) AS total_productos FROM productos');
    res.status(200).json({
      ok: true,
      mensaje: 'API Mirador y Café Mi Raquelita funcionando correctamente',
      productos_en_bd: rows[0].total_productos
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      mensaje: 'Error al conectar con la base de datos',
      detalle: error.message
    });
  }
});

// Rutas principales de la API REST
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/zonas', zonasRoutes);
app.use('/api/reservas', reservasRoutes);

// Manejo de JSON mal formado (400 Bad Request)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ ok: false, mensaje: 'El formato JSON enviado no es válido' });
  }
  next(err);
});

// Manejo de rutas inexistentes (404 Not Found)
app.use((req, res) => {
  res.status(404).json({ ok: false, mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

module.exports = app;