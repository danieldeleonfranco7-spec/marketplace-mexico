// ============================================================
// Marketplace Mexico - Backend (Express)
// Endpoints: /api/auth, /api/productos, /api/categorias, /api/pedidos
// ============================================================
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');

const app = express();
app.use(express.json());

try { process.loadEnvFile(); } catch (_) {}
const JWT_SECRET = process.env.JWT_SECRET || 'secreto_local';
const PORT = process.env.PORT || 3000;

// Sirve el frontend como estatico (una sola app, facil de desplegar)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------- Utilidades de autenticacion ----------
function generarToken(usuario) {
  return jwt.sign(
    { id: usuario.id, correo: usuario.correo, rol: usuario.rol_id },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
}

// Middleware: exige token valido
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'No autorizado' });
  try {
    req.usuario = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Sesion invalida' });
  }
}

// Middleware: exige rol administrador (1)
function soloAdmin(req, res, next) {
  if (req.usuario.rol !== 1) return res.status(403).json({ error: 'Acceso restringido' });
  next();
}

// ---------- Validaciones ----------
function validarEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

// ============================================================
// AUTH
// ============================================================
app.post('/api/auth/registro', async (req, res) => {
  const { nombre_completo, correo, telefono, contrasena } = req.body || {};
  // Validacion backend (nunca confiar solo en el frontend)
  if (!nombre_completo || nombre_completo.trim().length < 3)
    return res.status(400).json({ error: 'Nombre invalido' });
  if (!validarEmail(correo)) return res.status(400).json({ error: 'Correo invalido' });
  if (!contrasena || contrasena.length < 8)
    return res.status(400).json({ error: 'La contrasena debe tener al menos 8 caracteres' });

  try {
    const existe = await pool.query('SELECT id FROM usuarios WHERE correo = $1', [correo]);
    if (existe.rows.length > 0) return res.status(409).json({ error: 'El correo ya esta registrado' });

    const hash = await bcrypt.hash(contrasena, 10); // nunca en texto plano
    const q = await pool.query(
      `INSERT INTO usuarios (nombre_completo, correo, telefono, contrasena_hash, rol_id)
       VALUES ($1, $2, $3, $4, 2) RETURNING id, nombre_completo, correo`,
      [nombre_completo.trim(), correo, telefono || null, hash]
    );
    res.status(201).json({ usuario: q.rows[0], token: generarToken(q.rows[0]) });
  } catch (e) {
    res.status(500).json({ error: 'Error al registrar: ' + e.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { correo, contrasena } = req.body || {};
  if (!correo || !contrasena) return res.status(400).json({ error: 'Faltan datos' });

  try {
    const q = await pool.query(
      `SELECT u.*, r.nombre AS rol_nombre FROM usuarios u
       JOIN roles r ON r.id = u.rol_id WHERE u.correo = $1 AND u.activo = TRUE`,
      [correo]
    );
    if (q.rows.length === 0) return res.status(401).json({ error: 'Credenciales incorrectas' });

    const usuario = q.rows[0];
    const ok = await bcrypt.compare(contrasena, usuario.contrasena_hash);
    if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

    res.json({ usuario, token: generarToken(usuario) });
  } catch (e) {
    res.status(500).json({ error: 'Error al iniciar sesion: ' + e.message });
  }
});

app.get('/api/auth/yo', auth, async (req, res) => {
  try {
    const q = await pool.query(
      'SELECT u.id, u.nombre_completo, u.correo, r.nombre AS rol_nombre FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.id = $1',
      [req.usuario.id]
    );
    res.json(q.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ============================================================
// CATEGORIAS
// ============================================================
app.get('/api/categorias', async (_req, res) => {
  try {
    const q = await pool.query('SELECT id, nombre_cat, descripcion FROM categorias ORDER BY id');
    res.json(q.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ============================================================
// PRODUCTOS (catalogo publico + CRUD admin)
// ============================================================
// GET /api/productos?q=&categoria=&min=&max=&disponible=&todas=true(admin)
app.get('/api/productos', async (req, res) => {
  const { q, categoria, min, max, disponible, todas } = req.query;
  const condiciones = [];
  const params = [];
  let esAdmin = false;
  if (todas === 'true') {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      try { esAdmin = jwt.verify(token, JWT_SECRET).rol === 1; } catch (_) {}
    }
  }
  if (!esAdmin) condiciones.push('p.activo = TRUE'); // el publico solo ve activos

  if (q) { params.push(`%${q}%`); condiciones.push(`p.nombre ILIKE $${params.length}`); }
  if (categoria) { params.push(categoria); condiciones.push(`p.categoria_id = $${params.length}`); }
  if (min) { params.push(min); condiciones.push(`p.precio_mxn >= $${params.length}`); }
  if (max) { params.push(max); condiciones.push(`p.precio_mxn <= $${params.length}`); }
  if (disponible === 'true') { condiciones.push('p.stock > 0'); }

  try {
    const where = condiciones.length > 0 ? 'WHERE ' + condiciones.join(' AND ') : '';
    const sql = `
      SELECT p.id, p.nombre, p.descripcion, p.precio_mxn, p.stock, p.imagen_url, p.registrado_en,
             c.nombre_cat, v.nombre_completo AS vendedor
      FROM productos p
      JOIN categorias c ON c.id = p.categoria_id
      JOIN usuarios v ON v.id = p.vendedor_id
      ${where}
      ORDER BY p.registrado_en DESC`;
    const q = await pool.query(sql, params); // consulta parametrizada: no hay SQL injection
    res.json(q.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/productos/:id', async (req, res) => {
  try {
    const q = await pool.query(
      `SELECT p.*, c.nombre_cat, v.nombre_completo AS vendedor, v.correo AS vendedor_correo
       FROM productos p
       JOIN categorias c ON c.id = p.categoria_id
       JOIN usuarios v ON v.id = p.vendedor_id
       WHERE p.id = $1`,
      [req.params.id]
    );
    if (q.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(q.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// CRUD admin: crear
app.post('/api/productos', auth, soloAdmin, async (req, res) => {
  const { categoria_id, nombre, descripcion, precio_mxn, stock, imagen_url } = req.body || {};
  if (!categoria_id || !nombre || !descripcion || !precio_mxn || !imagen_url)
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  if (precio_mxn <= 0) return res.status(400).json({ error: 'Precio invalido' });

  try {
    const q = await pool.query(
      `INSERT INTO productos (categoria_id, vendedor_id, nombre, descripcion, precio_mxn, stock, imagen_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [categoria_id, req.usuario.id, nombre, descripcion, precio_mxn, stock || 0, imagen_url]
    );
    res.status(201).json(q.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// CRUD admin: modificar
app.put('/api/productos/:id', auth, soloAdmin, async (req, res) => {
  const { categoria_id, nombre, descripcion, precio_mxn, stock, imagen_url } = req.body || {};
  // Mismas validaciones que el POST: nunca confiar en el frontend
  if (!categoria_id || !nombre || !descripcion || !precio_mxn || !imagen_url)
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  if (precio_mxn <= 0) return res.status(400).json({ error: 'Precio invalido' });
  if (stock < 0) return res.status(400).json({ error: 'Stock invalido' });
  try {
    const q = await pool.query(
      `UPDATE productos SET categoria_id=$1, nombre=$2, descripcion=$3, precio_mxn=$4, stock=$5, imagen_url=$6
       WHERE id=$7 RETURNING *`,
      [categoria_id, nombre, descripcion, precio_mxn, stock, imagen_url, req.params.id]
    );
    if (q.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(q.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// CRUD admin: desactivar (eliminacion logica, conserva historial de pedidos)
app.delete('/api/productos/:id', auth, soloAdmin, async (req, res) => {
  try {
    const q = await pool.query('UPDATE productos SET activo = FALSE WHERE id = $1 RETURNING id', [req.params.id]);
    if (q.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ ok: true, mensaje: 'Producto desactivado' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ============================================================
// PEDIDOS
// ============================================================
// POST /api/pedidos — recibe items del carrito + direccion mexicana
app.post('/api/pedidos', auth, async (req, res) => {
  const { items, direccion } = req.body || {};
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ error: 'El carrito esta vacio' });
  if (!direccion || !direccion.calle || !direccion.numero || !direccion.estado)
    return res.status(400).json({ error: 'Direccion incompleta' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN'); // transaccion: o se crea todo, o nada

    // 1. Guardar direccion
    const dir = await client.query(
      `INSERT INTO direcciones (usuario_id, nombre, calle, numero, colonia, codigo_postal, municipio, estado, pais)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Mexico') RETURNING id`,
      [req.usuario.id, direccion.nombre || 'Cliente', direccion.calle, direccion.numero,
       direccion.colonia || '', direccion.codigo_postal || '00000',
       direccion.municipio || '', direccion.estado]
    );

    // 2. Calcular total y validar stock contra la BD
    let total = 0;
    const detalle = [];
    for (const item of items) {
      const p = await client.query('SELECT id, precio_mxn, stock FROM productos WHERE id = $1 AND activo = TRUE', [item.producto_id]);
      if (p.rows.length === 0) throw new Error('Producto invalido: ' + item.producto_id);
      const prod = p.rows[0];
      const cantidad = parseInt(item.cantidad, 10);
      if (!cantidad || cantidad < 1) throw new Error('Cantidad invalida');
      if (cantidad > prod.stock) throw new Error(`Stock insuficiente para ${item.producto_id}`);
      detalle.push({ producto_id: prod.id, cantidad, precio_unitario: prod.precio_mxn });
      total += Number(prod.precio_mxn) * cantidad;
    }

    // 3. Crear pedido con numero unico
    const num = 'P-' + Date.now().toString(36).toUpperCase();
    const ped = await client.query(
      `INSERT INTO pedidos (numero_pedido, usuario_id, direccion_id, total_mxn, estado)
       VALUES ($1,$2,$3,$4,'Pendiente') RETURNING id`,
      [num, req.usuario.id, dir.rows[0].id, total.toFixed(2)]
    );

    // 4. Detalle + bajar stock
    for (const d of detalle) {
      await client.query(
        `INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario) VALUES ($1,$2,$3,$4)`,
        [ped.rows[0].id, d.producto_id, d.cantidad, d.precio_unitario]
      );
      await client.query('UPDATE productos SET stock = stock - $1 WHERE id = $2', [d.cantidad, d.producto_id]);
    }

    await client.query('COMMIT');
    res.status(201).json({ numero_pedido: num, total_mxn: total.toFixed(2) });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: e.message });
  } finally {
    client.release();
  }
});

// Pedidos del usuario logueado
app.get('/api/pedidos/mios', auth, async (req, res) => {
  try {
    const q = await pool.query(
      `SELECT id, numero_pedido, fecha, total_mxn, estado, direccion_id FROM pedidos
       WHERE usuario_id = $1 ORDER BY fecha DESC`,
      [req.usuario.id]
    );
    res.json(q.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Detalle de UN pedido (solo su duenio o admin)
app.get('/api/pedidos/:id', auth, async (req, res) => {
  try {
    const ped = await pool.query(
      `SELECT p.*, d.calle, d.numero, d.colonia, d.codigo_postal, d.municipio, d.estado AS estado_dir
       FROM pedidos p JOIN direcciones d ON d.id = p.direccion_id WHERE p.id = $1`,
      [req.params.id]
    );
    if (ped.rows.length === 0) return res.status(404).json({ error: 'Pedido no encontrado' });
    const p = ped.rows[0];
    if (p.usuario_id !== req.usuario.id && req.usuario.rol !== 1)
      return res.status(403).json({ error: 'No puedes ver este pedido' });

    const detalle = await pool.query(
      `SELECT dp.cantidad, dp.precio_unitario, pr.nombre, pr.imagen_url
       FROM detalle_pedido dp JOIN productos pr ON pr.id = dp.producto_id
       WHERE dp.pedido_id = $1`,
      [req.params.id]
    );
    res.json({ ...p, detalle: detalle.rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Admin: todos los pedidos
app.get('/api/pedidos', auth, soloAdmin, async (_req, res) => {
  try {
    const q = await pool.query(
      `SELECT p.id, p.numero_pedido, p.fecha, p.total_mxn, p.estado, u.nombre_completo AS cliente
       FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id
       ORDER BY p.fecha DESC`
    );
    res.json(q.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Admin: cambiar estado
app.put('/api/pedidos/:id/estado', auth, soloAdmin, async (req, res) => {
  const { estado } = req.body || {};
  const validos = ['Pendiente', 'Confirmado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado'];
  if (!validos.includes(estado)) return res.status(400).json({ error: 'Estado invalido' });
  try {
    const q = await pool.query('UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *', [estado, req.params.id]);
    if (q.rows.length === 0) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(q.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Servidor
app.listen(PORT, () => console.log(`Marketplace backend en http://localhost:${PORT}`));