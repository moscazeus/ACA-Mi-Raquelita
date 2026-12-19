-- ============================================================
-- Esta es mi BASE DE DATOS: Mirador y Café Mi Raquelita
-- ACA Desarrollo Web - CUN
-- ============================================================

CREATE DATABASE IF NOT EXISTS bd_mi_raquelita
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bd_mi_raquelita;

-- 1. Aqui va mi Tabla de Categorías de la Carta
CREATE TABLE IF NOT EXISTS categorias (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion VARCHAR(255),
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Aqui va mi Tabla de Productos (Relacionada con Categorías: 1 a N)
CREATE TABLE IF NOT EXISTS productos (
  id_producto INT AUTO_INCREMENT PRIMARY KEY,
  id_categoria INT NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10, 2) NOT NULL,
  imagen_url VARCHAR(500),
  disponible BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_producto_categoria
    FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 3. Tabla de Zonas del Mirador
CREATE TABLE IF NOT EXISTS zonas (
  id_zona INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  capacidad_maxima INT NOT NULL,
  descripcion VARCHAR(255),
  activa BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 4. Aqui va mi Tabla de Reservas (Relacionada con Zonas: 1 a N)
CREATE TABLE IF NOT EXISTS reservas (
  id_reserva INT AUTO_INCREMENT PRIMARY KEY,
  id_zona INT NOT NULL,
  nombre_cliente VARCHAR(120) NOT NULL,
  telefono VARCHAR(25) NOT NULL,
  correo VARCHAR(120),
  fecha_reserva DATE NOT NULL,
  hora_reserva TIME NOT NULL,
  numero_personas INT NOT NULL,
  estado ENUM('Pendiente', 'Confirmada', 'Cancelada') NOT NULL DEFAULT 'Pendiente',
  observaciones TEXT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reserva_zona
    FOREIGN KEY (id_zona) REFERENCES zonas(id_zona)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- ESTOS SON DATOS INICIALES, SEMILLA PARA DEMOSTRACIÓN
-- ============================================================

INSERT INTO categorias (nombre, descripcion) VALUES
('Cafés de Especialidad', 'Preparaciones con grano de origen cultivado en alta montaña.'),
('Métodos Filtrados', 'Extracciones manuales precisas como V60, Chemex y Prensa Francesa.'),
('Platos y Antojos', 'Opciones artesanales y parrilla para acompañar la vista del mirador.'),
('Postres y Repostería', 'Acompañamientos dulces preparados en casa.');

INSERT INTO productos (id_categoria, nombre, descripcion, precio, imagen_url, disponible) VALUES
(1, 'Espresso Doble de Origen', 'Extracción intensa de café de especialidad con notas a panela y cacao.', 7500.00, 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=600', TRUE),
(1, 'Cappuccino Mi Raquelita', 'Espresso doble con leche cremada y un toque de canela.', 9500.00, 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600', TRUE),
(2, 'Método V60 (Para 2)', 'Café filtrado limpio y aromático preparado en mesa con relación 1:16.', 16000.00, 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600', TRUE),
(2, 'Chemex Especial (Para 3)', 'Extracción suave y balanceada ideal para compartir en el mirador.', 22000.00, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600', TRUE),
(3, 'Panceta al Barril con Rub de Café', 'Corte jugoso asado lentamente al barril con especias y café, acompañado de papa criolla.', 32000.00, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600', TRUE),
(3, 'Arepa Artesanal con Queso Campesino', 'Arepa de maíz recién asada con abundante queso derretido.', 11000.00, 'https://images.unsplash.com/photo-1619740455993-9e612b1af08a?w=600', TRUE),
(4, 'Torta de Almojábana y Arequipe', 'Porción tibia de torta artesanal con salsa de arequipe.', 12000.00, 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600', TRUE);

INSERT INTO zonas (nombre, capacidad_maxima, descripcion) VALUES
('Mirador Principal', 24, 'Vista panorámica abierta hacia las montañas y atardeceres.'),
('Terraza Café', 16, 'Espacio semiabierto ideal para disfrutar métodos filtrados y postres.'),
('Zona Cubierta', 20, 'Ambiente cálido bajo techo, perfecto para grupos y días de lluvia.');

INSERT INTO reservas (id_zona, nombre_cliente, telefono, correo, fecha_reserva, hora_reserva, numero_personas, estado, observaciones) VALUES
(1, 'Laura Martínez', '3104567890', 'laura.m@correo.com', '2026-12-20', '16:30:00', 4, 'Confirmada', 'Mesa cerca de la baranda para ver el atardecer.'),
(2, 'Carlos Ramírez', '3159876543', 'carlos.r@correo.com', '2026-12-20', '18:00:00', 2, 'Pendiente', 'Celebración de aniversario.'),
(3, 'Familia Gómez', '3001122334', 'gomez.fam@correo.com', '2026-12-21', '13:00:00', 6, 'Confirmada', 'Solicitan degustación de café filtrado.');
