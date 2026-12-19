const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requerirAdmin } = require('../middleware/auth.middleware');

// GET: Listar todas las zonas con conteo de reservas (público)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT z.*, COUNT(r.id_reserva) AS total_reservas
      FROM zonas z
      LEFT JOIN reservas r ON z.id_zona = r.id_zona
      GROUP BY z.id_zona
      ORDER BY z.id_zona ASC
    `);
    res.status(200).json({ ok: true, datos: rows });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar zonas', detalle: error.message });
  }
});

// GET: Consultar una zona por ID (público)
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM zonas WHERE id_zona = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Zona no encontrada' });
    }
    res.status(200).json({ ok: true, datos: rows[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar zona', detalle: error.message });
  }
});

// POST: Crear una zona (solo administrador)
router.post('/', requerirAdmin, async (req, res) => {
  try {
    const { nombre, capacidad_maxima, descripcion, activa } = req.body;
    if (!nombre || nombre.trim() === '' || !capacidad_maxima || Number(capacidad_maxima) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El nombre y una capacidad_maxima mayor a 0 son obligatorios'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO zonas (nombre, capacidad_maxima, descripcion, activa) VALUES (?, ?, ?, ?)',
      [nombre.trim(), Number(capacidad_maxima), descripcion || null, activa !== undefined ? Boolean(activa) : true]
    );

    const [nueva] = await pool.query('SELECT * FROM zonas WHERE id_zona = ?', [result.insertId]);
    res.status(201).json({ ok: true, mensaje: 'Zona creada correctamente', datos: nueva[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ ok: false, mensaje: 'Ya existe una zona con ese nombre' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al crear zona', detalle: error.message });
  }
});

// PUT: Actualizar una zona (solo administrador)
router.put('/:id', requerirAdmin, async (req, res) => {
  try {
    const { nombre, capacidad_maxima, descripcion, activa } = req.body;
    if (!nombre || nombre.trim() === '' || !capacidad_maxima || Number(capacidad_maxima) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El nombre y una capacidad_maxima mayor a 0 son obligatorios'
      });
    }

    const [result] = await pool.query(
      'UPDATE zonas SET nombre = ?, capacidad_maxima = ?, descripcion = ?, activa = ? WHERE id_zona = ?',
      [nombre.trim(), Number(capacidad_maxima), descripcion || null, activa !== undefined ? Boolean(activa) : true, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Zona no encontrada' });
    }

    const [actualizada] = await pool.query('SELECT * FROM zonas WHERE id_zona = ?', [req.params.id]);
    res.status(200).json({ ok: true, mensaje: 'Zona actualizada correctamente', datos: actualizada[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ ok: false, mensaje: 'Ya existe otra zona con ese nombre' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar zona', detalle: error.message });
  }
});

// DELETE: Eliminar una zona (solo administrador)
router.delete('/:id', requerirAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM zonas WHERE id_zona = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Zona no encontrada' });
    }
    res.status(200).json({ ok: true, mensaje: 'Zona eliminada correctamente' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        ok: false,
        mensaje: 'No se puede eliminar la zona porque tiene reservas asociadas'
      });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al eliminar zona', detalle: error.message });
  }
});

module.exports = router;