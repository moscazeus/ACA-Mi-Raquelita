const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

describe('Suite de Pruebas QA - API Mirador y Café Mi Raquelita', () => {
  let idProductoCreado;
  let adminToken;

  // Iniciar sesión como administrador antes de correr pruebas protegidas
  beforeAll(async () => {
    const resLogin = await request(app)
      .post('/api/auth/login')
      .send({
        usuario: process.env.ADMIN_USER || 'admin',
        password: process.env.ADMIN_PASSWORD || 'Raquelita2026*',
      });

    expect(resLogin.statusCode).toBe(200);
    expect(resLogin.body.ok).toBe(true);
    adminToken = resLogin.body.token;
  });

  // Cerrar la conexión a MySQL al terminar todas las pruebas
  afterAll(async () => {
    await pool.end();
  });

  // Prueba 1: Estado del servidor y conexión a MySQL (pública)
  test('1. GET /api/salud debe responder 200 y confirmar conexión con MySQL', async () => {
    const res = await request(app).get('/api/salud');
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.productos_en_bd).toBe('number');
  });

  // Prueba 2: Consulta de listado de productos (pública)
  test('2. GET /api/productos debe responder 200 y devolver un arreglo de productos', async () => {
    const res = await request(app).get('/api/productos');
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.datos)).toBe(true);
    expect(res.body.datos.length).toBeGreaterThan(0);
  });

  // Prueba 3: Creación exitosa de producto (admin -> 201)
  test('3. POST /api/productos debe crear un producto válido con sesión admin y responder 201', async () => {
    const nuevoProducto = {
      id_categoria: 1,
      nombre: 'Café de Prueba Automatizada QA',
      descripcion: 'Registro temporal creado por Jest y Supertest',
      precio: 14000,
      disponible: true,
    };

    const res = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(nuevoProducto);

    expect(res.statusCode).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.datos).toHaveProperty('id_producto');
    expect(res.body.datos.nombre).toBe('Café de Prueba Automatizada QA');

    idProductoCreado = res.body.datos.id_producto;
  });

  // Prueba 4: Actualización exitosa de producto (admin -> 200)
  test('4. PUT /api/productos/:id debe actualizar el producto creado y responder 200', async () => {
    const res = await request(app)
      .put(`/api/productos/${idProductoCreado}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        id_categoria: 1,
        nombre: 'Café de Prueba QA Actualizado',
        descripcion: 'Precio actualizado en prueba de integración',
        precio: 15500,
        disponible: false,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.datos.nombre).toBe('Café de Prueba QA Actualizado');
  });

  // Prueba 5: Eliminación exitosa y limpieza (admin -> 200)
  test('5. DELETE /api/productos/:id debe eliminar el producto de prueba y responder 200', async () => {
    const res = await request(app)
      .delete(`/api/productos/${idProductoCreado}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  // Prueba 6: Manejo de error de validación (admin, precio inválido -> 400)
  test('6. POST /api/productos debe rechazar con 400 un producto con precio negativo', async () => {
    const res = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        id_categoria: 1,
        nombre: 'Producto Inválido',
        precio: -5000,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  // Prueba 7: Manejo de recurso inexistente (pública -> 404)
  test('7. GET /api/productos/999999 debe responder 404 cuando el producto no existe', async () => {
    const res = await request(app).get('/api/productos/999999');
    expect(res.statusCode).toBe(404);
    expect(res.body.ok).toBe(false);
  });

  // Prueba 8: Regla de negocio en reservas públicas (exceso de aforo -> 400)
  test('8. POST /api/reservas debe permitir reservar sin login y rechazar con 400 si supera el aforo', async () => {
    const res = await request(app).post('/api/reservas').send({
      id_zona: 1,
      nombre_cliente: 'Cliente Prueba Aforo',
      telefono: '3001234567',
      fecha_reserva: '2026-12-28',
      hora_reserva: '17:00',
      numero_personas: 100,
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  // Prueba 9: Seguridad en carta (escritura sin token -> 401)
  test('9. POST /api/productos sin token de administrador debe responder 401', async () => {
    const res = await request(app).post('/api/productos').send({
      id_categoria: 1,
      nombre: 'Intento sin permiso',
      precio: 10000,
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.ok).toBe(false);
  });

  // Prueba 10: Seguridad en agenda de reservas (privada para clientes -> 401, abierta para admin -> 200)
  test('10. GET /api/reservas debe responder 401 sin sesión y 200 con token de administrador', async () => {
    const resPublico = await request(app).get('/api/reservas');
    expect(resPublico.statusCode).toBe(401);

    const resAdmin = await request(app)
      .get('/api/reservas')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resAdmin.statusCode).toBe(200);
    expect(resAdmin.body.ok).toBe(true);
  });
});