const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verificarToken } = require('../middleware/auth.middleware');

// GET: Métricas generales para el Dashboard del Frontend
// Oculta datos personales de próximas reservas si no hay sesión de administrador
router.get('/', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const payload = token ? verificarToken(token) : null;
    const esAdmin = Boolean(payload && payload.rol === 'admin');

    const [[prodStats]] = await pool.query(`
      SELECT COUNT(*) AS total_productos,
             SUM(CASE WHEN disponible = 1 THEN 1 ELSE 0 END) AS productos_disponibles
      FROM productos
    `);
    const [[catStats]] = await pool.query('SELECT COUNT(*) AS total_categorias FROM categorias');
    const [[zonaStats]] = await pool.query(
      'SELECT COUNT(*) AS total_zonas, SUM(capacidad_maxima) AS aforo_total FROM zonas'
    );
    const [[resStats]] = await pool.query(`
      SELECT COUNT(*) AS total_reservas,
             SUM(CASE WHEN estado = 'Confirmada' THEN 1 ELSE 0 END) AS confirmadas,
             SUM(CASE WHEN estado = 'Pendiente' THEN 1 ELSE 0 END) AS pendientes,
             SUM(CASE WHEN estado = 'Cancelada' THEN 1 ELSE 0 END) AS canceladas
      FROM reservas
    `);

    let proximasReservas = [];
    if (esAdmin) {
      const [rows] = await pool.query(`
        SELECT r.id_reserva, r.nombre_cliente, z.nombre AS zona_nombre,
               DATE_FORMAT(r.fecha_reserva, '%Y-%m-%d') AS fecha_reserva,
               TIME_FORMAT(r.hora_reserva, '%H:%i') AS hora_reserva,
               r.numero_personas, r.estado
        FROM reservas r
        INNER JOIN zonas z ON r.id_zona = z.id_zona
        ORDER BY r.fecha_reserva ASC, r.hora_reserva ASC
        LIMIT 5
      `);
      proximasReservas = rows;
    }

    res.status(200).json({
      ok: true,
      datos: {
        productos: prodStats,
        categorias: catStats,
        zonas: zonaStats,
        reservas: resStats,
        proximas_reservas: proximasReservas,
        es_admin: esAdmin,
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      mensaje: 'Error al cargar métricas del dashboard',
      detalle: error.message,
    });
  }
});

module.exports = router;