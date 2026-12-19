const express = require('express');
const router = express.Router();
const { generarToken, requerirAdmin } = require('../middleware/auth.middleware');

// POST: Iniciar sesión como administrador
router.post('/login', (req, res) => {
  const { usuario, password } = req.body || {};

  if (!usuario || !password) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Debes ingresar usuario y contraseña',
    });
  }

  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'Raquelita2026*';

  if (String(usuario).trim() !== adminUser || String(password) !== adminPass) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Usuario o contraseña incorrectos',
    });
  }

  const token = generarToken({ usuario: adminUser, rol: 'admin' });

  return res.status(200).json({
    ok: true,
    mensaje: 'Sesión de administrador iniciada correctamente',
    token,
    admin: {
      usuario: adminUser,
      rol: 'admin',
    },
  });
});

// GET: Verificar si la sesión actual sigue vigente
router.get('/verificar', requerirAdmin, (req, res) => {
  res.status(200).json({
    ok: true,
    admin: {
      usuario: req.admin.usuario,
      rol: req.admin.rol,
    },
  });
});

module.exports = router;