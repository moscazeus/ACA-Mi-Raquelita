# Mirador y Café Mi Raquelita — Plataforma Web Full-Stack

Aplicación web Full-Stack desarrollada para la operación comercial y gestión integral de **Mirador y Café Mi Raquelita**. Permite a los clientes consultar la carta digital, armar pedidos rápidos hacia WhatsApp Business y reservar mesas con control de aforo en tiempo real sin crear cuenta, mientras el administrador cuenta con un panel privado protegido con **JWT** para gestionar productos, categorías y la agenda completa de reservas.

## Funcionalidades Principales

### Acceso Público (Clientes — sin inicio de sesión)

- **Carta Digital Interactiva:** búsqueda en tiempo real, filtro por categorías, estado de disponibilidad y vista de detalle por producto.
- **Carrito de Pedido Rápido a WhatsApp Business (`350 221 1814`):** permite agregar productos, ajustar cantidades (persistido en `localStorage`), añadir nombre, mesa/zona o notas y enviar el pedido armado con total en COP directo a WhatsApp.
- **Disponibilidad en Vivo y Reserva Abierta:** consulta del aforo ocupado y cupos libres por zona y fecha con barras de ocupación, registro de reserva validado contra sobreventa y comprobante inmediato para avisar por WhatsApp.
- **Contacto Directo:** botón flotante de WhatsApp Business accesible en toda la plataforma.

### Panel Privado (Administrador — protegido con JWT)

- **Autenticación Segura:** inicio de sesión en `/login` con tokens JWT firmados (`HS256` mediante el módulo nativo `crypto` de Node.js) y protección de rutas tanto en Frontend como en Backend.
- **Dashboard Administrativo:** métricas en tiempo real conectadas a MySQL y listado privado de próximas reservas.
- **Gestión de Carta y Categorías (`/admin-carta`):** CRUD completo de productos y categorías, cambio rápido de disponibilidad, vista previa de fotos en vivo (URLs externas o rutas locales en `/imagenes/`) y miniaturas en tabla.
- **Agenda Completa de Reservas:** filtro por fecha específica, atajo **Hoy**, filtro por estado (`Pendiente`, `Confirmada`, `Cancelada`), edición completa con recálculo de aforo y botón de confirmación directa al WhatsApp del cliente.

## Stack Tecnológico

- **Frontend:** React (Vite), Tailwind CSS, React Router DOM, Context API, Axios, Lucide React.
- **Backend:** Node.js, Express, MySQL2, CORS, Dotenv, autenticación JWT (`crypto` nativo).
- **Base de Datos:** MySQL (XAMPP / phpMyAdmin).
- **Pruebas QA:** Jest, Supertest, colección Postman / Thunder Client.

## Estructura del Proyecto

```text
ACA_Mi_Raquelita/
├── database/
│   └── bd_mi_raquelita.sql          # Script SQL con tablas relacionales y datos semilla
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.middleware.js   # Generación, verificación JWT y guardia requerirAdmin
│   │   ├── routes/                  # Endpoints REST (auth, categorias, productos, zonas, reservas, dashboard)
│   │   ├── app.js                   # Configuración de Express y middlewares
│   │   ├── db.js                    # Pool de conexiones a MySQL
│   │   └── server.js                # Punto de entrada del servidor (puerto 3001)
│   ├── tests/
│   │   └── api.test.js              # Suite de 10 pruebas de integración y seguridad (Jest + Supertest)
│   ├── .env.example                 # Plantilla de variables de entorno
│   └── package.json
├── frontend/
│   ├── public/imagenes/             # Recursos gráficos locales
│   ├── src/
│   │   ├── components/Navbar.jsx    # Navegación responsiva adaptada al rol (público / admin)
│   │   ├── context/AuthContext.jsx  # Estado global de sesión administrativa
│   │   ├── pages/                   # Dashboard, Carta, ProductoDetalle, AdminCarta, Reservas, Login
│   │   ├── services/api.js          # Cliente Axios con interceptor de token Bearer
│   │   └── App.jsx                  # Enrutamiento principal, rutas protegidas y botón flotante WhatsApp
│   └── package.json
└── qa/
    └── Mi_Raquelita_API.postman_collection.json  # Colección de pruebas API
```

## Requisitos Previos e Instalación

### 1. Base de Datos (MySQL / XAMPP)

1. Inicia los servicios **Apache** y **MySQL** en XAMPP.
2. Abre `http://localhost/phpmyadmin` e importa el archivo `database/bd_mi_raquelita.sql`.
3. Verifica que se cree la base de datos `bd_mi_raquelita` con las tablas `categorias`, `productos`, `zonas` y `reservas`.

### 2. Backend (API REST)

```bash
cd backend
npm install
```

Crea un archivo `.env` dentro de `backend/` tomando como base `.env.example`:

```env
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=bd_mi_raquelita

# Opcional: credenciales y clave secreta del administrador
ADMIN_USER=admin
ADMIN_PASSWORD=Raquelita2026*
JWT_SECRET=mi_raquelita_jwt_secreto_2026
```

> Si no defines `ADMIN_USER` ni `ADMIN_PASSWORD` en `.env`, el sistema utiliza las credenciales locales por defecto (`admin` / `Raquelita2026*`).

Inicia el servidor:

```bash
node src/server.js
```

El servidor quedará disponible en `http://localhost:3001`.

### 3. Frontend (React + Vite)

En una segunda terminal:

```bash
cd frontend
npm install
npm run dev
```

La aplicación web quedará disponible en `http://localhost:5173`.

## Documentación de Endpoints de la API

| Recurso        |  Método  | Endpoint                            |   Acceso    | Descripción                                                                    |
| :------------- | :------: | :---------------------------------- | :---------: | :----------------------------------------------------------------------------- |
| **Salud**      |  `GET`   | `/api/salud`                        |   Público   | Verifica estado del servidor y conexión a MySQL                                |
| **Auth**       |  `POST`  | `/api/auth/login`                   |   Público   | Autentica al administrador y devuelve token JWT                                |
| **Auth**       |  `GET`   | `/api/auth/verificar`               | Admin (JWT) | Valida si la sesión actual sigue vigente                                       |
| **Dashboard**  |  `GET`   | `/api/dashboard`                    |    Mixto    | Devuelve métricas generales; incluye próximas 5 reservas solo con sesión Admin |
| **Categorías** |  `GET`   | `/api/categorias`                   |   Público   | Lista categorías con conteo de productos                                       |
| **Categorías** |  `POST`  | `/api/categorias`                   | Admin (JWT) | Crea una nueva categoría                                                       |
| **Categorías** |  `PUT`   | `/api/categorias/:id`               | Admin (JWT) | Actualiza una categoría existente                                              |
| **Categorías** | `DELETE` | `/api/categorias/:id`               | Admin (JWT) | Elimina una categoría sin productos asociados                                  |
| **Productos**  |  `GET`   | `/api/productos`                    |   Público   | Lista productos (filtros `?id_categoria=`, `?buscar=`, `?disponible=`)         |
| **Productos**  |  `GET`   | `/api/productos/:id`                |   Público   | Consulta el detalle de un producto por ID                                      |
| **Productos**  |  `POST`  | `/api/productos`                    | Admin (JWT) | Crea un nuevo producto con validación de precio y categoría                    |
| **Productos**  |  `PUT`   | `/api/productos/:id`                | Admin (JWT) | Actualiza un producto completo                                                 |
| **Productos**  | `PATCH`  | `/api/productos/:id/disponibilidad` | Admin (JWT) | Cambia la disponibilidad (`true` / `false`)                                    |
| **Productos**  | `DELETE` | `/api/productos/:id`                | Admin (JWT) | Elimina un producto por ID                                                     |
| **Zonas**      |  `GET`   | `/api/zonas`                        |   Público   | Lista zonas del mirador y su capacidad máxima                                  |
| **Zonas**      |  `POST`  | `/api/zonas`                        | Admin (JWT) | Registra una nueva zona                                                        |
| **Zonas**      |  `PUT`   | `/api/zonas/:id`                    | Admin (JWT) | Actualiza datos o aforo de una zona                                            |
| **Zonas**      | `DELETE` | `/api/zonas/:id`                    | Admin (JWT) | Elimina una zona sin reservas asociadas                                        |
| **Reservas**   |  `GET`   | `/api/reservas/disponibilidad`      |   Público   | Consulta cupos ocupados y disponibles por zona para `?fecha=YYYY-MM-DD`        |
| **Reservas**   |  `POST`  | `/api/reservas`                     |   Público   | Crea reserva validando el aforo acumulado por fecha y zona                     |
| **Reservas**   |  `GET`   | `/api/reservas`                     | Admin (JWT) | Lista agenda completa (filtros `?estado=`, `?id_zona=`, `?fecha=`)             |
| **Reservas**   |  `GET`   | `/api/reservas/:id`                 | Admin (JWT) | Consulta una reserva específica por ID                                         |
| **Reservas**   |  `PUT`   | `/api/reservas/:id`                 | Admin (JWT) | Actualiza una reserva completa recalculando aforo acumulado                    |
| **Reservas**   | `PATCH`  | `/api/reservas/:id/estado`          | Admin (JWT) | Cambia el estado (`Pendiente`, `Confirmada`, `Cancelada`) validando cupo       |
| **Reservas**   | `DELETE` | `/api/reservas/:id`                 | Admin (JWT) | Elimina una reserva por ID                                                     |

## Ejecución de Pruebas QA

Con **MySQL encendido en XAMPP**, ejecuta la suite automatizada de **10 casos de integración y seguridad** (Jest + Supertest), que cubren conexión a BD, CRUD autenticado de productos, validaciones `400`/`404`, control de aforo y bloqueos `401` sin token:

```bash
cd backend
npm test
```

Adicionalmente, el archivo `qa/Mi_Raquelita_API.postman_collection.json` contiene la colección de pruebas lista para importar en Postman o Thunder Client.

## Autor

**Diego Armando Mosca Gómez**  
Ingeniería de Sistemas — Corporación Unificada Nacional de Educación Superior (CUN)
