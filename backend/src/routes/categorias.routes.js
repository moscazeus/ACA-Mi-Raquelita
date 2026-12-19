const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requerirAdmin } = require('../middleware/auth.middleware');

// GET: Listar todas las categorías con el conteo de productos (público)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.*, COUNT(p.id_producto) AS total_productos
      FROM categorias c
      LEFT JOIN productos p ON c.id_categoria = p.id_categoria
      GROUP BY c.id_categoria
      ORDER BY c.id_categoria ASC
    `);
    res.status(200).json({ ok: true, datos: rows });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar categorías', detalle: error.message });
  }
});

// GET: Consultar una categoría por ID (público)
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categorias WHERE id_categoria = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Categoría no encontrada' });
    }
    res.status(200).json({ ok: true, datos: rows[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar categoría', detalle: error.message });
  }
});

// POST: Crear una categoría (solo administrador)
router.post('/', requerirAdmin, async (req, res) => {
  try {
    const { nombre, descripcion, activa } = req.body;
    if (!nombre || nombre.trim() === '') {
      return res.status(400).json({ ok: false, mensaje: 'El nombre de la categoría es obligatorio' });
    }

    const [result] = await pool.query(
      'INSERT INTO categorias (nombre, descripcion, activa) VALUES (?, ?, ?)',
      [nombre.trim(), descripcion || null, activa !== undefined ? Boolean(activa) : true]
    );

    const [nueva] = await pool.query('SELECT * FROM categorias WHERE id_categoria = ?', [result.insertId]);
    res.status(201).json({ ok: true, mensaje: 'Categoría creada correctamente', datos: nueva[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ ok: false, mensaje: 'Ya existe una categoría con ese nombre' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al crear categoría', detalle: error.message });
  }
});

// PUT: Actualizar una categoría (solo administrador)
router.put('/:id', requerirAdmin, async (req, res) => {
  try {
    const { nombre, descripcion, activa } = req.body;
    if (!nombre || nombre.trim() === '') {
      return res.status(400).json({ ok: false, mensaje: 'El nombre de la categoría es obligatorio' });
    }

    const [result] = await pool.query(
      'UPDATE categorias SET nombre = ?, descripcion = ?, activa = ? WHERE id_categoria = ?',
      [nombre.trim(), descripcion || null, activa !== undefined ? Boolean(activa) : true, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Categoría no encontrada' });
    }

    const [actualizada] = await pool.query('SELECT * FROM categorias WHERE id_categoria = ?', [req.params.id]);
    res.status(200).json({ ok: true, mensaje: 'Categoría actualizada correctamente', datos: actualizada[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ ok: false, mensaje: 'Ya existe otra categoría con ese nombre' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar categoría', detalle: error.message });
  }
});

// DELETE: Eliminar una categoría (solo administrador)
router.delete('/:id', requerirAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM categorias WHERE id_categoria = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Categoría no encontrada' });
    }
    res.status(200).json({ ok: true, mensaje: 'Categoría eliminada correctamente' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        ok: false,
        mensaje: 'No se puede eliminar la categoría porque tiene productos asociados'
      });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al eliminar categoría', detalle: error.message });
  }
});

module.exports = router;