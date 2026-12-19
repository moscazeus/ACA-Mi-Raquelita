const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requerirAdmin } = require('../middleware/auth.middleware');

const ESTADOS_VALIDOS = ['Pendiente', 'Confirmada', 'Cancelada'];

// Helper: valida existencia de la zona y aforo acumulado por fecha (Pendiente + Confirmada)
async function verificarDisponibilidadZona({
  id_zona,
  fecha_reserva,
  numero_personas,
  excluir_id_reserva = null,
}) {
  const [zonas] = await pool.query('SELECT * FROM zonas WHERE id_zona = ?', [id_zona]);
  if (zonas.length === 0) {
    return { ok: false, status: 400, mensaje: 'La zona seleccionada no existe' };
  }

  const zona = zonas[0];
  const capacidadMax = Number(zona.capacidad_maxima);
  const personas = Number(numero_personas);

  if (isNaN(personas) || personas <= 0) {
    return { ok: false, status: 400, mensaje: 'El número de personas debe ser mayor a 0' };
  }

  if (personas > capacidadMax) {
    return {
      ok: false,
      status: 400,
      mensaje: `El número de personas (${personas}) supera la capacidad máxima de ${zona.nombre} (${capacidadMax})`,
    };
  }

  let sqlOcupados = `
    SELECT COALESCE(SUM(numero_personas), 0) AS ocupados
    FROM reservas
    WHERE id_zona = ?
      AND fecha_reserva = ?
      AND estado IN ('Pendiente', 'Confirmada')
  `;
  const paramsOcupados = [Number(id_zona), fecha_reserva];

  if (excluir_id_reserva !== null) {
    sqlOcupados += ' AND id_reserva <> ?';
    paramsOcupados.push(Number(excluir_id_reserva));
  }

  const [resOcupados] = await pool.query(sqlOcupados, paramsOcupados);
  const ocupados = Number(resOcupados[0].ocupados || 0);
  const disponibles = Math.max(0, capacidadMax - ocupados);

  if (ocupados + personas > capacidadMax) {
    return {
      ok: false,
      status: 400,
      mensaje: `Cupo insuficiente en ${zona.nombre} para el ${fecha_reserva}. Ocupados: ${ocupados}/${capacidadMax}. Quedan ${disponibles} cupos disponibles.`,
    };
  }

  return {
    ok: true,
    zona,
    ocupados,
    disponibles: disponibles - personas,
  };
}

// GET: Consultar disponibilidad acumulada por fecha (público — opcional ?id_zona=)
router.get('/disponibilidad', async (req, res) => {
  try {
    const { fecha, id_zona } = req.query;
    if (!fecha) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Debes enviar el parámetro fecha en formato YYYY-MM-DD',
      });
    }

    let sql = `
      SELECT z.id_zona, z.nombre, z.capacidad_maxima,
             COALESCE(SUM(CASE WHEN r.estado IN ('Pendiente', 'Confirmada') THEN r.numero_personas ELSE 0 END), 0) AS ocupados
      FROM zonas z
      LEFT JOIN reservas r
        ON r.id_zona = z.id_zona
        AND r.fecha_reserva = ?
      WHERE 1=1
    `;
    const params = [fecha];

    if (id_zona) {
      sql += ' AND z.id_zona = ?';
      params.push(Number(id_zona));
    }

    sql += ' GROUP BY z.id_zona, z.nombre, z.capacidad_maxima ORDER BY z.id_zona ASC';

    const [rows] = await pool.query(sql, params);
    const datos = rows.map((z) => {
      const capacidad = Number(z.capacidad_maxima);
      const ocupados = Number(z.ocupados || 0);
      return {
        id_zona: z.id_zona,
        nombre: z.nombre,
        capacidad_maxima: capacidad,
        ocupados,
        disponibles: Math.max(0, capacidad - ocupados),
      };
    });

    res.status(200).json({ ok: true, fecha, datos });
  } catch (error) {
    res.status(500).json({
      ok: false,
      mensaje: 'Error al consultar disponibilidad',
      detalle: error.message,
    });
  }
});

// GET: Listar reservas completas (solo administrador)
router.get('/', requerirAdmin, async (req, res) => {
  try {
    const { estado, id_zona, fecha } = req.query;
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
    if (fecha) {
      sql += ' AND r.fecha_reserva = ?';
      params.push(fecha);
    }

    sql += ' ORDER BY r.fecha_reserva DESC, r.hora_reserva ASC';
    const [rows] = await pool.query(sql, params);
    res.status(200).json({ ok: true, datos: rows });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar reservas', detalle: error.message });
  }
});

// GET: Consultar una reserva por ID (solo administrador)
router.get('/:id', requerirAdmin, async (req, res) => {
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

// POST: Crear una reserva (público — cualquier cliente puede reservar validando cupo acumulado)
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
    const validacion = await verificarDisponibilidadZona({
      id_zona,
      fecha_reserva,
      numero_personas: personas,
    });

    if (!validacion.ok) {
      return res.status(validacion.status).json({ ok: false, mensaje: validacion.mensaje });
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

// PUT: Actualizar una reserva completa (solo administrador)
router.put('/:id', requerirAdmin, async (req, res) => {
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

    const [existe] = await pool.query('SELECT id_reserva FROM reservas WHERE id_reserva = ?', [req.params.id]);
    if (existe.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    }

    const personas = Number(numero_personas);
    if (estadoFinal !== 'Cancelada') {
      const validacion = await verificarDisponibilidadZona({
        id_zona,
        fecha_reserva,
        numero_personas: personas,
        excluir_id_reserva: req.params.id,
      });

      if (!validacion.ok) {
        return res.status(validacion.status).json({ ok: false, mensaje: validacion.mensaje });
      }
    } else if (isNaN(personas) || personas <= 0) {
      return res.status(400).json({ ok: false, mensaje: 'El número de personas debe ser mayor a 0' });
    }

    await pool.query(
      `UPDATE reservas
       SET id_zona = ?, nombre_cliente = ?, telefono = ?, correo = ?,
           fecha_reserva = ?, hora_reserva = ?, numero_personas = ?, estado = ?, observaciones = ?
       WHERE id_reserva = ?`,
      [
        Number(id_zona), nombre_cliente.trim(), telefono.trim(), correo || null,
        fecha_reserva, hora_reserva, personas, estadoFinal, observaciones || null, req.params.id
      ]
    );

    res.status(200).json({ ok: true, mensaje: 'Reserva actualizada correctamente' });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar reserva', detalle: error.message });
  }
});

// PATCH: Cambiar únicamente el estado de una reserva (solo administrador)
router.patch('/:id/estado', requerirAdmin, async (req, res) => {
  try {
    const { estado } = req.body;
    if (!estado || !ESTADOS_VALIDOS.includes(estado)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Estado inválido. Valores permitidos: Pendiente, Confirmada, Cancelada'
      });
    }

    const [actual] = await pool.query(
      `SELECT id_reserva, id_zona, DATE_FORMAT(fecha_reserva, '%Y-%m-%d') AS fecha_reserva, numero_personas
       FROM reservas WHERE id_reserva = ?`,
      [req.params.id]
    );

    if (actual.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    }

    if (estado !== 'Cancelada') {
      const validacion = await verificarDisponibilidadZona({
        id_zona: actual[0].id_zona,
        fecha_reserva: actual[0].fecha_reserva,
        numero_personas: Number(actual[0].numero_personas),
        excluir_id_reserva: actual[0].id_reserva,
      });

      if (!validacion.ok) {
        return res.status(validacion.status).json({ ok: false, mensaje: validacion.mensaje });
      }
    }

    await pool.query('UPDATE reservas SET estado = ? WHERE id_reserva = ?', [estado, req.params.id]);

    res.status(200).json({ ok: true, mensaje: `Reserva marcada como ${estado}`, estado });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al cambiar estado de reserva', detalle: error.message });
  }
});

// DELETE: Eliminar una reserva (solo administrador)
router.delete('/:id', requerirAdmin, async (req, res) => {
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