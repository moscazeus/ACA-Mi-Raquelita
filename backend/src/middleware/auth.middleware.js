const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'mi_raquelita_jwt_secreto_2026';
const DURACION_SEGUNDOS = 60 * 60 * 12; // 12 horas de sesión

const codificarBase64Url = (obj) =>
  Buffer.from(JSON.stringify(obj)).toString('base64url');

const decodificarBase64Url = (str) =>
  JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));

const firmar = (contenido) =>
  crypto.createHmac('sha256', JWT_SECRET).update(contenido).digest('base64url');

function generarToken(datos) {
  const ahora = Math.floor(Date.now() / 1000);
  const header = codificarBase64Url({ alg: 'HS256', typ: 'JWT' });
  const payload = codificarBase64Url({
    ...datos,
    iat: ahora,
    exp: ahora + DURACION_SEGUNDOS,
  });
  const firma = firmar(`${header}.${payload}`);
  return `${header}.${payload}.${firma}`;
}

function verificarToken(token) {
  try {
    const partes = String(token || '').split('.');
    if (partes.length !== 3) return null;

    const [header, payload, firmaRecibida] = partes;
    const firmaEsperada = firmar(`${header}.${payload}`);

    const bufRecibida = Buffer.from(firmaRecibida);
    const bufEsperada = Buffer.from(firmaEsperada);
    if (
      bufRecibida.length !== bufEsperada.length ||
      !crypto.timingSafeEqual(bufRecibida, bufEsperada)
    ) {
      return null;
    }

    const datos = decodificarBase64Url(payload);
    const ahora = Math.floor(Date.now() / 1000);
    if (!datos.exp || datos.exp < ahora) return null;

    return datos;
  } catch {
    return null;
  }
}

function requerirAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Acceso restringido. Inicia sesión como administrador.',
    });
  }

  const token = authHeader.slice(7).trim();
  const payload = verificarToken(token);

  if (!payload || payload.rol !== 'admin') {
    return res.status(401).json({
      ok: false,
      mensaje: 'Sesión inválida o expirada. Vuelve a iniciar sesión.',
    });
  }

  req.admin = payload;
  next();
}

module.exports = {
  generarToken,
  verificarToken,
  requerirAdmin,
};