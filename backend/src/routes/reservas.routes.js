const express = require('express');
const router = express.Router();
const pool = require('../db');

const ESTADOS_VALIDOS = ['Pendiente', 'Confirmada', 'Cancelada'];

// GET: Listar reservas (permite filtrar por estado o zona)
router.get('/', async (req, res) => {
  try {
    const { estado, id_zona } = req.query;
    let sql = `
      SELECT r.id_reserva, r.id_zona, z.nombre AS zona_nombre, z.capacidad_maxima,
             r.nombre_cliente, r.telefono, r.correo,
             DATE_FORMAT(r.fecha_reserva, '%Y-%m-%d') AS fecha_reserva,
             TIME_FORMAT(r.hora_reserva, '%H:%i') AS hora_reserva,
             r.numero_personas, r.estado, r.observaciones, r.fecha_creacion
      FROM reservas r
      INNER JOIN zonas z ON r.id_zona = z.id_zona
      WHERE 1=1
    `;
    const params = [];

    if (estado && ESTADOS_VALIDOS.includes(estado)) {
      sql += ' AND r.estado = ?';
      params.push(estado);
    }
    if (id_zona) {
      sql += ' AND r.id_zona = ?';
      params.push(id_zona);
    }

    sql += ' ORDER BY r.fecha_reserva DESC, r.hora_reserva ASC';
    const [rows] = await pool.query(sql, params);
    res.status(200).json({ ok: true, datos: rows });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar reservas', detalle: error.message });
  }
});

// GET: Consultar una reserva por ID
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.id_reserva, r.id_zona, z.nombre AS zona_nombre, z.capacidad_maxima,
             r.nombre_cliente, r.telefono, r.correo,
             DATE_FORMAT(r.fecha_reserva, '%Y-%m-%d') AS fecha_reserva,
             TIME_FORMAT(r.hora_reserva, '%H:%i') AS hora_reserva,
             r.numero_personas, r.estado, r.observaciones, r.fecha_creacion
      FROM reservas r
      INNER JOIN zonas z ON r.id_zona = z.id_zona
      WHERE r.id_reserva = ?
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    }
    res.status(200).json({ ok: true, datos: rows[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar reserva', detalle: error.message });
  }
});

// POST: Crear una reserva (valida cupo máximo de la zona)
router.post('/', async (req, res) => {
  try {
    const {
      id_zona, nombre_cliente, telefono, correo,
      fecha_reserva, hora_reserva, numero_personas, observaciones
    } = req.body;

    if (!id_zona || !nombre_cliente || !telefono || !fecha_reserva || !hora_reserva || !numero_personas) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Los campos id_zona, nombre_cliente, telefono, fecha_reserva, hora_reserva y numero_personas son obligatorios'
      });
    }

    const personas = Number(numero_personas);
    if (isNaN(personas) || personas <= 0) {
      return res.status(400).json({ ok: false, mensaje: 'El número de personas debe ser mayor a 0' });
    }

    const [zonas] = await pool.query('SELECT * FROM zonas WHERE id_zona = ?', [id_zona]);
    if (zonas.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'La zona seleccionada no existe' });
    }

    if (personas > zonas[0].capacidad_maxima) {
      return res.status(400).json({
        ok: false,
        mensaje: `El número de personas (${personas}) supera la capacidad máxima de ${zonas[0].nombre} (${zonas[0].capacidad_maxima})`
      });
    }

    const [result] = await pool.query(
      `INSERT INTO reservas
       (id_zona, nombre_cliente, telefono, correo, fecha_reserva, hora_reserva, numero_personas, estado, observaciones)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pendiente', ?)`,
      [
        Number(id_zona),
        nombre_cliente.trim(),
        telefono.trim(),
        correo || null,
        fecha_reserva,
        hora_reserva,
        personas,
        observaciones || null
      ]
    );

    const [nueva] = await pool.query(`
      SELECT r.id_reserva, r.id_zona, z.nombre AS zona_nombre,
             r.nombre_cliente, r.telefono, r.correo,
             DATE_FORMAT(r.fecha_reserva, '%Y-%m-%d') AS fecha_reserva,
             TIME_FORMAT(r.hora_reserva, '%H:%i') AS hora_reserva,
             r.numero_personas, r.estado, r.observaciones
      FROM reservas r
      INNER JOIN zonas z ON r.id_zona = z.id_zona
      WHERE r.id_reserva = ?
    `, [result.insertId]);

    res.status(201).json({ ok: true, mensaje: 'Reserva registrada correctamente', datos: nueva[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al crear reserva', detalle: error.message });
  }
});

// PUT: Actualizar una reserva completa
router.put('/:id', async (req, res) => {
  try {
    const {
      id_zona, nombre_cliente, telefono, correo,
      fecha_reserva, hora_reserva, numero_personas, estado, observaciones
    } = req.body;

    if (!id_zona || !nombre_cliente || !telefono || !fecha_reserva || !hora_reserva || !numero_personas) {
      return res.status(400).json({ ok: false, mensaje: 'Faltan campos obligatorios para actualizar la reserva' });
    }

    const estadoFinal = estado || 'Pendiente';
    if (!ESTADOS_VALIDOS.includes(estadoFinal)) {
      return res.status(400).json({ ok: false, mensaje: 'Estado inválido. Use: Pendiente, Confirmada o Cancelada' });
    }

    const personas = Number(numero_personas);
    const [zonas] = await pool.query('SELECT * FROM zonas WHERE id_zona = ?', [id_zona]);
    if (zonas.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'La zona seleccionada no existe' });
    }
    if (personas <= 0 || personas > zonas[0].capacidad_maxima) {
      return res.status(400).json({
        ok: false,
        mensaje: `El número de personas debe estar entre 1 y ${zonas[0].capacidad_maxima}`
      });
    }

    const [result] = await pool.query(
      `UPDATE reservas
       SET id_zona = ?, nombre_cliente = ?, telefono = ?, correo = ?,
           fecha_reserva = ?, hora_reserva = ?, numero_personas = ?, estado = ?, observaciones = ?
       WHERE id_reserva = ?`,
      [
        Number(id_zona), nombre_cliente.trim(), telefono.trim(), correo || null,
        fecha_reserva, hora_reserva, personas, estadoFinal, observaciones || null, req.params.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    }

    res.status(200).json({ ok: true, mensaje: 'Reserva actualizada correctamente' });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar reserva', detalle: error.message });
  }
});

// PATCH: Cambiar únicamente el estado de una reserva
router.patch('/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    if (!estado || !ESTADOS_VALIDOS.includes(estado)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Estado inválido. Valores permitidos: Pendiente, Confirmada, Cancelada'
      });
    }

    const [result] = await pool.query(
      'UPDATE reservas SET estado = ? WHERE id_reserva = ?',
      [estado, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    }

    res.status(200).json({ ok: true, mensaje: `Reserva marcada como ${estado}`, estado });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al cambiar estado de reserva', detalle: error.message });
  }
});

// DELETE: Eliminar una reserva
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM reservas WHERE id_reserva = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    }
    res.status(200).json({ ok: true, mensaje: 'Reserva eliminada correctamente' });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al eliminar reserva', detalle: error.message });
  }
});

module.exports = router;