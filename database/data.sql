-- ============================================================
-- Marketplace Mexico - Datos de prueba
-- Ejecutar DESPUES de create_database.sql en la base marketplace_mexico
-- ============================================================

-- Roles
INSERT INTO roles (id, nombre) VALUES
  (1, 'Administrador'),
  (2, 'Comprador');

-- Usuarios de prueba
-- Admin:    admin@marketplace.mx  / Admin123!
-- Comprador: cliente@marketplace.mx / Cliente123!
INSERT INTO usuarios (id, nombre_completo, correo, telefono, contrasena_hash, rol_id) VALUES
  (1, 'Administrador del Sistema', 'admin@marketplace.mx', '5512345678',
   '$2a$10$LTZ1K12u6QdSe1O7LUOcYOc27pMlljP813c5MOHg0tbYv/KPah0EK', 1),
  (2, 'Cliente de Prueba', 'cliente@marketplace.mx', '5587654321',
   '$2a$10$WOuj0V1gh.uGCmVi12aio.tFB2ZyNtDByX6E5WofoG7A1yTkF/P92', 2);

-- Categorias
INSERT INTO categorias (id, nombre_cat, descripcion) VALUES
  (1, 'Electronica',     'Dispositivos y accesorios electronicos'),
  (2, 'Computacion',     'Equipos y accesorios de computo'),
  (3, 'Hogar',           'Articulos para el hogar'),
  (4, 'Ropa',            'Prendas de vestir'),
  (5, 'Deportes',        'Articulos deportivos'),
  (6, 'Otros',           'Productos variados');

-- Productos de prueba (imagen_url: enlace directo de Google Drive)
INSERT INTO productos (id, categoria_id, vendedor_id, nombre, descripcion, precio_mxn, stock, imagen_url) VALUES
  (1, 2, 1, 'Laptop Lenovo ThinkPad', 'Laptop empresarial i5, 16GB RAM, SSD 512GB.', 14999.00, 10,
   'https://drive.google.com/uc?export=view&id=19ANKYPJXVWIvMukwUCZSpoOXPqGP5Y98'),
  (2, 2, 1, 'Mouse Logitech M185',    'Mouse inalambrico compacto, 2.4GHz.', 399.00, 50,
   'https://drive.google.com/uc?export=view&id=1pMkOJgvMCbFOKMKxdaavktBvmCnlCyFb'),
  (3, 3, 1, 'Licuadora Oster',        'Licuadora 1.5L con vaso de vidrio.', 899.00, 20,
   'https://drive.google.com/uc?export=view&id=1JNDLIAKzbCQ8w3sIoiIvir7KLK0nbRGw'),
  (4, 3, 1, 'Ventilador de piso',     'Ventilador de pedestal, 3 velocidades.', 649.00, 15,
   'https://drive.google.com/uc?export=view&id=19ANKYPJXVWIvMukwUCZSpoOXPqGP5Y98'),
  (5, 4, 1, 'Camisa casual manga larga','Camisa de algodon talla M.', 349.00, 30,
   'https://drive.google.com/uc?export=view&id=1pMkOJgvMCbFOKMKxdaavktBvmCnlCyFb'),
  (6, 4, 1, 'Zapatos deportivos',     'Tenis deportivos talla 27, color negro.', 899.00, 12,
   'https://drive.google.com/uc?export=view&id=1JNDLIAKzbCQ8w3sIoiIvir7KLK0nbRGw');

-- Sincronizar secuencias: los INSERT con id explicito no avanzan la secuencia
-- y sin esto el proximo INSERT de la app fallaria con llave duplicada.
SELECT setval('roles_id_seq',            (SELECT MAX(id) FROM roles));
SELECT setval('usuarios_id_seq',         (SELECT MAX(id) FROM usuarios));
SELECT setval('categorias_id_seq',       (SELECT MAX(id) FROM categorias));
SELECT setval('productos_id_seq',        (SELECT MAX(id) FROM productos));
SELECT setval('pedidos_id_seq',          1, false);
SELECT setval('direcciones_id_seq',      1, false);
SELECT setval('detalle_pedido_id_seq',   1, false);