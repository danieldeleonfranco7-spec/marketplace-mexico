// Los 32 estados de la Republica Mexicana (requisito del examen)
const ESTADOS_MEXICO = [
  'Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua',
  'Ciudad de Mexico','Coahuila','Colima','Durango','Estado de Mexico','Guanajuato','Guerrero',
  'Hidalgo','Jalisco','Michoacan','Morelos','Nayarit','Nuevo Leon','Oaxaca','Puebla','Queretaro',
  'Quintana Roo','San Luis Potosi','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala',
  'Veracruz','Yucatan','Zacatecas'
];

function renderCarrito() {
  const items = Carrito.items();
  const lista = document.getElementById('lista-carrito');
  const btn = document.getElementById('btn-confirmar');

  if (items.length === 0) {
    lista.innerHTML = `
      <div class="card shadow-sm"><div class="card-body text-center py-5">
        <p class="fs-4 mb-2">Tu carrito esta vacio</p>
        <a href="/" class="btn btn-success">Ir al catalogo</a>
      </div></div>`;
    document.getElementById('res-subtotal').textContent = MXN.format(0);
    document.getElementById('res-total').textContent = MXN.format(0);
    btn.disabled = true;
    return;
  }

  lista.innerHTML = items.map(i => `
    <div class="card shadow-sm mb-2">
      <div class="card-body d-flex align-items-center gap-3">
        <img src="${i.imagen_url || 'https://placehold.co/80x80'}" width="64" height="64" class="rounded"
             style="object-fit:cover" onerror="this.src='https://placehold.co/80x80'">
        <div class="flex-grow-1">
          <h6 class="mb-0">${i.nombre}</h6>
          <span class="mm-precio">${MXN.format(i.precio_mxn)}</span>
        </div>
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-sm btn-outline-secondary" onclick="cambiarCantidad(${i.producto_id}, ${i.cantidad - 1})">−</button>
          <span class="fw-bold" style="min-width:34px;text-align:center">${i.cantidad}</span>
          <button class="btn btn-sm btn-outline-secondary" onclick="cambiarCantidad(${i.producto_id}, ${i.cantidad + 1})">+</button>
        </div>
        <strong>${MXN.format(i.precio_mxn * i.cantidad)}</strong>
        <button class="btn btn-sm btn-outline-danger" onclick="quitar(${i.producto_id})">✕</button>
      </div>
    </div>`).join('');

  document.getElementById('res-subtotal').textContent = MXN.format(Carrito.subtotal());
  document.getElementById('res-total').textContent = MXN.format(Carrito.subtotal());
  btn.disabled = false;
  const el = document.getElementById('nav-carrito');
  if (el) el.textContent = Carrito.contar();
}

function cambiarCantidad(id, cant) {
  if (cant < 1) return;
  Carrito.cambiar(id, cant);
  renderCarrito();
}
function quitar(id) { Carrito.quitar(id); renderCarrito(); }

// Enviar pedido al backend
async function confirmarPedido() {
  const items = Carrito.items();
  if (!API.token()) {
    alert('Debes iniciar sesion para confirmar el pedido');
    location.href = '/login.html?next=/carrito.html';
    return;
  }
  const direccion = {
    nombre: document.getElementById('dir-nombre').value.trim(),
    calle: document.getElementById('dir-calle').value.trim(),
    numero: document.getElementById('dir-numero').value.trim(),
    colonia: document.getElementById('dir-colonia').value.trim(),
    codigo_postal: document.getElementById('dir-cp').value.trim(),
    municipio: document.getElementById('dir-municipio').value.trim(),
    estado: document.getElementById('dir-estado').value
  };
  try {
    const res = await API.post('/api/pedidos', { items, direccion });
    Carrito.vaciar();
    renderCarrito();
    alert('Pedido ' + res.numero_pedido + ' generado. Total: ' + MXN.format(res.total_mxn));
    location.href = '/pedidos.html';
  } catch (e) {
    document.getElementById('checkout-msg').textContent = e.message;
    renderCarrito();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Llenar estados de Mexico
  const sel = document.getElementById('dir-estado');
  ESTADOS_MEXICO.forEach(e => {
    const op = document.createElement('option');
    op.value = op.textContent = e;
    sel.appendChild(op);
  });

  renderCarrito();
  if (API.token()) document.getElementById('dir-nombre').value = API.usuario()?.nombre_completo || '';

  document.getElementById('form-checkout').addEventListener('submit', e => {
    e.preventDefault();
    if (!e.target.checkValidity()) { e.target.classList.add('was-validated'); return; }
    confirmarPedido();
  });

  document.getElementById('btn-confirmar').addEventListener('click', () => {
    if (!API.token()) { confirmarPedido(); return; }
    new bootstrap.Modal(document.getElementById('modalCheckout')).show();
  });
});