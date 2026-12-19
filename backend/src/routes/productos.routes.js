const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requerirAdmin } = require('../middleware/auth.middleware');

// GET: Listar productos (público — permite filtrar por categoría, disponibilidad y texto)
router.get('/', async (req, res) => {
  try {
    const { id_categoria, buscar, disponible } = req.query;
    let sql = `
      SELECT p.*, c.nombre AS categoria_nombre
      FROM productos p
      INNER JOIN categorias c ON p.id_categoria = c.id_categoria
      WHERE 1=1
    `;
    const params = [];

    if (id_categoria) {
      sql += ' AND p.id_categoria = ?';
      params.push(id_categoria);
    }
    if (disponible === 'true' || disponible === 'false') {
      sql += ' AND p.disponible = ?';
      params.push(disponible === 'true' ? 1 : 0);
    }
    if (buscar && buscar.trim() !== '') {
      sql += ' AND (p.nombre LIKE ? OR p.descripcion LIKE ?)';
      const termino = `%${buscar.trim()}%`;
      params.push(termino, termino);
    }

    sql += ' ORDER BY p.id_producto DESC';
    const [rows] = await pool.query(sql, params);
    res.status(200).json({ ok: true, datos: rows });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar productos', detalle: error.message });
  }
});

// GET: Consultar un producto por ID (público)
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, c.nombre AS categoria_nombre
      FROM productos p
      INNER JOIN categorias c ON p.id_categoria = c.id_categoria
      WHERE p.id_producto = ?
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado' });
    }
    res.status(200).json({ ok: true, datos: rows[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar producto', detalle: error.message });
  }
});

// POST: Crear un producto (solo administrador)
router.post('/', requerirAdmin, async (req, res) => {
  try {
    const { id_categoria, nombre, descripcion, precio, imagen_url, disponible } = req.body;

    if (!id_categoria || !nombre || nombre.trim() === '' || precio === undefined) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Los campos id_categoria, nombre y precio son obligatorios'
      });
    }

    if (isNaN(Number(precio)) || Number(precio) <= 0) {
      return res.status(400).json({ ok: false, mensaje: 'El precio debe ser un número mayor a 0' });
    }

    const [cat] = await pool.query('SELECT id_categoria FROM categorias WHERE id_categoria = ?', [id_categoria]);
    if (cat.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'La categoría seleccionada no existe' });
    }

    const [result] = await pool.query(
      `INSERT INTO productos (id_categoria, nombre, descripcion, precio, imagen_url, disponible)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(id_categoria),
        nombre.trim(),
        descripcion || null,
        Number(precio),
        imagen_url || null,
        disponible !== undefined ? Boolean(disponible) : true
      ]
    );

    const [nuevo] = await pool.query(`
      SELECT p.*, c.nombre AS categoria_nombre
      FROM productos p
      INNER JOIN categorias c ON p.id_categoria = c.id_categoria
      WHERE p.id_producto = ?
    `, [result.insertId]);

    res.status(201).json({ ok: true, mensaje: 'Producto creado correctamente', datos: nuevo[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al crear producto', detalle: error.message });
  }
});

// PUT: Actualizar un producto completo (solo administrador)
router.put('/:id', requerirAdmin, async (req, res) => {
  try {
    const { id_categoria, nombre, descripcion, precio, imagen_url, disponible } = req.body;

    if (!id_categoria || !nombre || nombre.trim() === '' || precio === undefined) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Los campos id_categoria, nombre y precio son obligatorios'
      });
    }

    if (isNaN(Number(precio)) || Number(precio) <= 0) {
      return res.status(400).json({ ok: false, mensaje: 'El precio debe ser un número mayor a 0' });
    }

    const [cat] = await pool.query('SELECT id_categoria FROM categorias WHERE id_categoria = ?', [id_categoria]);
    if (cat.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'La categoría seleccionada no existe' });
    }

    const [result] = await pool.query(
      `UPDATE productos
       SET id_categoria = ?, nombre = ?, descripcion = ?, precio = ?, imagen_url = ?, disponible = ?
       WHERE id_producto = ?`,
      [
        Number(id_categoria),
        nombre.trim(),
        descripcion || null,
        Number(precio),
        imagen_url || null,
        disponible !== undefined ? Boolean(disponible) : true,
        req.params.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado' });
    }

    const [actualizado] = await pool.query(`
      SELECT p.*, c.nombre AS categoria_nombre
      FROM productos p
      INNER JOIN categorias c ON p.id_categoria = c.id_categoria
      WHERE p.id_producto = ?
    `, [req.params.id]);

    res.status(200).json({ ok: true, mensaje: 'Producto actualizado correctamente', datos: actualizado[0] });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar producto', detalle: error.message });
  }
});

// PATCH: Cambiar únicamente la disponibilidad del producto (solo administrador)
router.patch('/:id/disponibilidad', requerirAdmin, async (req, res) => {
  try {
    const { disponible } = req.body;
    if (typeof disponible !== 'boolean') {
      return res.status(400).json({ ok: false, mensaje: 'El campo disponible debe ser true o false' });
    }

    const [result] = await pool.query(
      'UPDATE productos SET disponible = ? WHERE id_producto = ?',
      [disponible, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado' });
    }

    res.status(200).json({ ok: true, mensaje: 'Disponibilidad actualizada correctamente', disponible });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar disponibilidad', detalle: error.message });
  }
});

// DELETE: Eliminar un producto (solo administrador)
router.delete('/:id', requerirAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM productos WHERE id_producto = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado' });
    }
    res.status(200).json({ ok: true, mensaje: 'Producto eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al eliminar producto', detalle: error.message });
  }
});

module.exports = router;