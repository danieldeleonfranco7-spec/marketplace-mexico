// Panel de administracion: CRUD de productos + gestion de pedidos
let categorias = [];
let editandoId = null;

// ---------- Control de acceso ----------
function verificarAdmin() {
  const u = API.usuario();
  if (!u || u.rol_id !== 1) {
    document.querySelector('main').innerHTML =
      '<div class="alert alert-warning mt-4">Acceso restringido. <a href="/login.html?next=/admin.html">Inicia sesion como administrador</a>.</div>';
    document.querySelectorAll('.nav-tabs').forEach(el => el.classList.add('d-none'));
    return false;
  }
  return true;
}

async function cargarCategorias() {
  categorias = await API.get('/api/categorias');
  const sel = document.getElementById('p-categoria');
  sel.innerHTML = categorias.map(c => `<option value="${c.id}">${c.nombre_cat}</option>`).join('');
}

async function cargarProductos() {
  const tbody = document.getElementById('tabla-productos');
  try {
    // todas=true: el admin ve tambien productos desactivados (requiere token admin)
    const prods = await API.get('/api/productos?todas=true');
    tbody.innerHTML = prods.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${p.nombre}</td>
        <td>${p.nombre_cat}</td>
        <td>${MXN.format(p.precio_mxn)}</td>
        <td>${p.stock}</td>
        <td><span class="badge ${p.activo ? 'bg-success' : 'bg-secondary'}">${p.activo ? 'Activo' : 'Inactivo'}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-primary" onclick="editarProducto(${p.id})">Editar</button>
          <button class="btn btn-sm btn-outline-danger" onclick="desactivarProducto(${p.id})">Desactivar</button>
        </td>
      </tr>`).join('') || '<tr><td colspan="7" class="text-muted text-center">Sin productos</td></tr>';
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-danger">${e.message}</td></tr>`;
  }
}

async function cargarPedidos() {
  const tbody = document.getElementById('tabla-pedidos');
  try {
    const pedidos = await API.get('/api/pedidos');
    tbody.innerHTML = pedidos.map(p => `
      <tr>
        <td>${p.numero_pedido}</td>
        <td>${p.cliente}</td>
        <td>${new Date(p.fecha).toLocaleDateString('es-MX')}</td>
        <td>${MXN.format(p.total_mxn)}</td>
        <td>
          <select class="form-select form-select-sm" onchange="cambiarEstado(${p.id}, this.value)">
            ${['Pendiente','Confirmado','Preparando','Enviado','Entregado','Cancelado'].map(e =>
              `<option ${e === p.estado ? 'selected' : ''}>${e}</option>`).join('')}
          </select>
        </td>
        <td><button class="btn btn-sm btn-outline-secondary" onclick="verPedidoAdmin(${p.id})">Ver</button></td>
      </tr>`).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-danger">${e.message}</td></tr>`;
  }
}

// ---------- CRUD productos ----------
function abrirFormProducto(data = null) {
  editandoId = data ? data.id : null;
  document.getElementById('titulo-producto').textContent = data ? 'Editar producto' : 'Nuevo producto';
  document.getElementById('p-nombre').value = data?.nombre || '';
  document.getElementById('p-categoria').value = data?.categoria_id || '';
  document.getElementById('p-descripcion').value = data?.descripcion || '';
  document.getElementById('p-precio').value = data?.precio_mxn || '';
  document.getElementById('p-stock').value = data?.stock ?? '';
  document.getElementById('p-imagen').value = data?.imagen_url || '';
  document.getElementById('prod-msg').textContent = '';
  // El endpoint publico no devuelve categoria_id; tomamos la primera si es nuevo
  if (data && !document.getElementById('p-categoria').value) {
    const cat = categorias.find(c => c.nombre_cat === data.nombre_cat);
    if (cat) document.getElementById('p-categoria').value = cat.id;
  }
  new bootstrap.Modal(document.getElementById('modalProducto')).show();
}

async function editarProducto(id) {
  try { abrirFormProducto(await API.get('/api/productos/' + id)); } catch (e) { alert(e.message); }
}

async function guardarProducto(e) {
  e.preventDefault();
  const msg = document.getElementById('prod-msg');
  const body = {
    categoria_id: parseInt(document.getElementById('p-categoria').value, 10),
    nombre: document.getElementById('p-nombre').value.trim(),
    descripcion: document.getElementById('p-descripcion').value.trim(),
    precio_mxn: parseFloat(document.getElementById('p-precio').value),
    stock: parseInt(document.getElementById('p-stock').value, 10) || 0,
    imagen_url: document.getElementById('p-imagen').value.trim()
  };
  try {
    if (editandoId) await API.put('/api/productos/' + editandoId, body);
    else await API.post('/api/productos', body);
    bootstrap.Modal.getInstance(document.getElementById('modalProducto')).hide();
    cargarProductos();
  } catch (err) { msg.textContent = err.message; }
}

async function desactivarProducto(id) {
  if (!confirm('¿Desactivar este producto? No aparecera en el catalogo.')) return;
  try {
    await API.del('/api/productos/' + id);
    cargarProductos();
  } catch (e) { alert(e.message); }
}

// ---------- Pedidos ----------
async function cambiarEstado(id, estado) {
  try { await API.put('/api/pedidos/' + id + '/estado', { estado }); } catch (e) { alert(e.message); }
}

async function verPedidoAdmin(id) {
  const cont = document.getElementById('detalle-pedido-admin');
  cont.innerHTML = 'Cargando...';
  try {
    const p = await API.get('/api/pedidos/' + id);
    cont.innerHTML = `
      <p><strong>${p.numero_pedido}</strong> · ${new Date(p.fecha).toLocaleString('es-MX')}<br>
      <strong>Cliente:</strong> ${p.cliente}<br>
      <strong>Envio a:</strong> ${p.nombre}, ${p.calle} ${p.numero}, ${p.colonia}, ${p.codigo_postal}, ${p.municipio}, ${p.estado_dir}, Mexico</p>
      <table class="table table-sm">
        <thead><tr><th>Producto</th><th>Precio</th><th>Cant.</th><th>Subtotal</th></tr></thead>
        <tbody>
          ${p.detalle.map(d => `<tr>
            <td>${d.nombre}</td><td>${MXN.format(d.precio_unitario)}</td><td>${d.cantidad}</td>
            <td>${MXN.format(d.precio_unitario * d.cantidad)}</td></tr>`).join('')}
        </tbody>
      </table>
      <p class="text-end fs-5">Total: <strong class="mm-precio">${MXN.format(p.total_mxn)}</strong></p>`;
    new bootstrap.Modal(document.getElementById('modalPedidoAdmin')).show();
  } catch (e) {
    cont.innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!verificarAdmin()) return;
  try {
    await cargarCategorias();
    cargarProductos();
  } catch (e) { alert(e.message); }

  document.querySelectorAll('.nav-tabs .nav-link').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tabs .nav-link').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-productos').classList.toggle('d-none', btn.dataset.tab !== 'productos');
      document.getElementById('tab-pedidos').classList.toggle('d-none', btn.dataset.tab !== 'pedidos');
      if (btn.dataset.tab === 'pedidos') cargarPedidos();
    });
  });

  document.getElementById('form-producto').addEventListener('submit', guardarProducto);
});