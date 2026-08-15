-- ============================================================
-- Marketplace Mexico - Esquema de base de datos
-- PostgreSQL 18
-- ============================================================

-- Conexion a la base (crear primero):
--   CREATE DATABASE marketplace_mexico;
-- Luego ejecutar este archivo contra esa base.

DROP TABLE IF EXISTS detalle_pedido CASCADE;
DROP TABLE IF EXISTS pedidos CASCADE;
DROP TABLE IF EXISTS direcciones CASCADE;
DROP TABLE IF EXISTS productos CASCADE;
DROP TABLE IF EXISTS categorias CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- ------------------------------------------------------------
-- Tabla: roles
-- ------------------------------------------------------------
CREATE TABLE roles (
    id            SMALLSERIAL PRIMARY KEY,
    nombre        VARCHAR(30)  NOT NULL UNIQUE
);

-- ------------------------------------------------------------
-- Tabla: usuarios
-- ------------------------------------------------------------
CREATE TABLE usuarios (
    id              SERIAL PRIMARY KEY,
    nombre_completo VARCHAR(100) NOT NULL,
    correo          VARCHAR(120) NOT NULL UNIQUE,
    telefono        VARCHAR(15),
    contrasena_hash VARCHAR(100) NOT NULL,
    rol_id          SMALLINT     NOT NULL DEFAULT 2 REFERENCES roles(id),
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,
    registrado_en   TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- Tabla: categorias
-- ------------------------------------------------------------
CREATE TABLE categorias (
    id          SMALLSERIAL PRIMARY KEY,
    nombre_cat  VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(200)
);

-- ------------------------------------------------------------
-- Tabla: productos
-- ------------------------------------------------------------
CREATE TABLE productos (
    id              SERIAL PRIMARY KEY,
    categoria_id    SMALLINT     NOT NULL REFERENCES categorias(id),
    vendedor_id     INT          NOT NULL REFERENCES usuarios(id),
    nombre          VARCHAR(120) NOT NULL,
    descripcion     TEXT         NOT NULL,
    precio_mxn      NUMERIC(10,2) NOT NULL CHECK (precio_mxn > 0),
    stock           INT          NOT NULL DEFAULT 0 CHECK (stock >= 0),
    imagen_url      TEXT         NOT NULL,
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,
    registrado_en   TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_productos_categoria ON productos (categoria_id);
CREATE INDEX idx_productos_nombre    ON productos (nombre);

-- ------------------------------------------------------------
-- Tabla: direcciones (datos de envio en Mexico)
-- ------------------------------------------------------------
CREATE TABLE direcciones (
    id            SERIAL PRIMARY KEY,
    usuario_id    INT          NOT NULL REFERENCES usuarios(id),
    nombre        VARCHAR(100) NOT NULL,
    calle         VARCHAR(120) NOT NULL,
    numero        VARCHAR(10)  NOT NULL,
    colonia       VARCHAR(100) NOT NULL,
    codigo_postal VARCHAR(5)   NOT NULL CHECK (codigo_postal ~ '^[0-9]{5}$'),
    municipio     VARCHAR(100) NOT NULL,
    estado        VARCHAR(60)  NOT NULL,
    pais          VARCHAR(40)  NOT NULL DEFAULT 'Mexico'
);

-- ------------------------------------------------------------
-- Tabla: pedidos
-- ------------------------------------------------------------
CREATE TABLE pedidos (
    id             SERIAL PRIMARY KEY,
    numero_pedido  VARCHAR(20)  NOT NULL UNIQUE,
    usuario_id     INT          NOT NULL REFERENCES usuarios(id),
    direccion_id   INT          REFERENCES direcciones(id),
    fecha          TIMESTAMP    NOT NULL DEFAULT NOW(),
    total_mxn      NUMERIC(10,2) NOT NULL CHECK (total_mxn >= 0),
    estado         VARCHAR(20)  NOT NULL DEFAULT 'Pendiente'
                   CHECK (estado IN ('Pendiente','Confirmado','Preparando','Enviado','Entregado','Cancelado'))
);

CREATE INDEX idx_pedidos_usuario ON pedidos (usuario_id);

-- ------------------------------------------------------------
-- Tabla: detalle_pedido
-- ------------------------------------------------------------
CREATE TABLE detalle_pedido (
    id             SERIAL PRIMARY KEY,
    pedido_id      INT          NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id    INT          NOT NULL REFERENCES productos(id),
    cantidad       INT          NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0)
);