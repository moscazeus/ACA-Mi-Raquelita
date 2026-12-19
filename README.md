# Mirador y Café Mi Raquelita — Plataforma Web Full-Stack

Aplicación web Full-Stack desarrollada para la gestión integral de **Mirador y Café Mi Raquelita**, permitiendo administrar en tiempo real la carta digital de cafés de especialidad, métodos filtrados, gastronomía al barril y la agenda de reservas por zonas del mirador con validación de aforo.

## Stack Tecnológico

- **Frontend:** React (Vite), Tailwind CSS, React Router DOM, Axios, Lucide React.
- **Backend:** Node.js, Express, MySQL2, CORS, Dotenv.
- **Base de Datos:** MySQL (XAMPP / phpMyAdmin).
- **Pruebas QA:** Jest, Supertest, colección Postman / Thunder Client.

## Estructura del Proyecto

```text
ACA_Mi_Raquelita/
├── database/
│   └── bd_mi_raquelita.sql          # Script SQL con tablas relacionales y datos semilla
├── backend/
│   ├── src/
│   │   ├── routes/                  # Endpoints REST (categorias, productos, zonas, reservas, dashboard)
│   │   ├── app.js                   # Configuración de Express y middlewares
│   │   ├── db.js                    # Pool de conexiones a MySQL
│   │   └── server.js                # Punto de entrada del servidor (puerto 3001)
│   ├── tests/
│   │   └── api.test.js              # Suite de 8 pruebas de integración (Jest + Supertest)
│   ├── .env.example                 # Plantilla de variables de entorno
│   └── package.json
├── frontend/
│   ├── public/imagenes/             # Recursos gráficos locales
│   ├── src/
│   │   ├── components/Navbar.jsx    # Navegación responsiva
│   │   ├── pages/                   # Dashboard, Carta, ProductoDetalle, AdminCarta, Reservas
│   │   ├── services/api.js          # Cliente Axios conectado a la API REST
│   │   └── App.jsx                  # Enrutamiento principal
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
```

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

| Recurso        |  Método  | Endpoint                            | Descripción                                                                    |
| :------------- | :------: | :---------------------------------- | :----------------------------------------------------------------------------- |
| **Salud**      |  `GET`   | `/api/salud`                        | Verifica estado del servidor y conexión a MySQL                                |
| **Dashboard**  |  `GET`   | `/api/dashboard`                    | Devuelve métricas generales y próximas 5 reservas                              |
| **Categorías** |  `GET`   | `/api/categorias`                   | Lista categorías con conteo de productos                                       |
| **Categorías** |  `POST`  | `/api/categorias`                   | Crea una nueva categoría                                                       |
| **Categorías** |  `PUT`   | `/api/categorias/:id`               | Actualiza una categoría existente                                              |
| **Categorías** | `DELETE` | `/api/categorias/:id`               | Elimina una categoría sin productos asociados                                  |
| **Productos**  |  `GET`   | `/api/productos`                    | Lista productos (soporta filtros `?id_categoria=`, `?buscar=`, `?disponible=`) |
| **Productos**  |  `GET`   | `/api/productos/:id`                | Consulta el detalle de un producto por ID                                      |
| **Productos**  |  `POST`  | `/api/productos`                    | Crea un nuevo producto con validación de precio y categoría                    |
| **Productos**  |  `PUT`   | `/api/productos/:id`                | Actualiza un producto completo                                                 |
| **Productos**  | `PATCH`  | `/api/productos/:id/disponibilidad` | Cambia la disponibilidad (`true` / `false`)                                    |
| **Productos**  | `DELETE` | `/api/productos/:id`                | Elimina un producto por ID                                                     |
| **Zonas**      |  `GET`   | `/api/zonas`                        | Lista zonas del mirador y su capacidad máxima                                  |
| **Zonas**      |  `POST`  | `/api/zonas`                        | Registra una nueva zona                                                        |
| **Zonas**      |  `PUT`   | `/api/zonas/:id`                    | Actualiza datos o aforo de una zona                                            |
| **Zonas**      | `DELETE` | `/api/zonas/:id`                    | Elimina una zona sin reservas asociadas                                        |
| **Reservas**   |  `GET`   | `/api/reservas`                     | Lista reservas (soporta filtro `?estado=` y `?id_zona=`)                       |
| **Reservas**   |  `POST`  | `/api/reservas`                     | Crea reserva validando que no supere el aforo máximo de la zona                |
| **Reservas**   |  `PUT`   | `/api/reservas/:id`                 | Actualiza una reserva completa                                                 |
| **Reservas**   | `PATCH`  | `/api/reservas/:id/estado`          | Cambia el estado (`Pendiente`, `Confirmada`, `Cancelada`)                      |
| **Reservas**   | `DELETE` | `/api/reservas/:id`                 | Elimina una reserva por ID                                                     |

## Ejecución de Pruebas QA

Con **MySQL encendido en XAMPP**, ejecuta la suite automatizada de 8 casos de integración (Jest + Supertest):

```bash
cd backend
npm test
```

Adicionalmente, el archivo `qa/Mi_Raquelita_API.postman_collection.json` contiene la colección de pruebas lista para importar en Postman o Thunder Client.

## Autor

**Diego Armando Mosca Gómez**  
Ingeniería de Sistemas — Corporación Unificada Nacional de Educación Superior (CUN)
