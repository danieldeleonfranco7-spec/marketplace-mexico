// Pagina "Mis pedidos" del comprador
const BADGES = {
  'Pendiente': 'bg-secondary',
  'Confirmado': 'bg-primary',
  'Preparando': 'bg-info text-dark',
  'Enviado': 'bg-warning text-dark',
  'Entregado': 'bg-success',
  'Cancelado': 'bg-danger'
};

async function cargarPedidos() {
  const lista = document.getElementById('lista-pedidos');
  try {
    const pedidos = await API.get('/api/pedidos/mios');
    lista.innerHTML = pedidos.length ? pedidos.map(p => `
      <div class="card shadow-sm mb-2">
        <div class="card-body d-flex flex-wrap align-items-center gap-3">
          <div class="flex-grow-1">
            <strong>${p.numero_pedido}</strong>
            <div class="text-muted small">${new Date(p.fecha).toLocaleString('es-MX')}</div>
          </div>
          <span class="mm-precio">${MXN.format(p.total_mxn)}</span>
          <span class="badge ${BADGES[p.estado] || 'bg-secondary'} estado-badge">${p.estado}</span>
          <button class="btn btn-sm btn-outline-success" onclick="verPedido(${p.id})">Ver detalle</button>
        </div>
      </div>`).join('')
      : '<div class="card shadow-sm"><div class="card-body text-center py-5">Aun no tienes pedidos. <a href="/">Ir al catalogo</a></div></div>';
  } catch (e) {
    lista.innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
  }
}

async function verPedido(id) {
  const cont = document.getElementById('detalle-pedido');
  cont.innerHTML = 'Cargando...';
  try {
    const p = await API.get('/api/pedidos/' + id);
    cont.innerHTML = `
      <p><strong>Numero:</strong> ${p.numero_pedido}<br>
      <strong>Fecha:</strong> ${new Date(p.fecha).toLocaleString('es-MX')}<br>
      <strong>Estado:</strong> <span class="badge ${BADGES[p.estado]}">${p.estado}</span></p>
      <p class="small text-muted mb-2"><strong>Envio a:</strong> ${p.nombre}, ${p.calle} ${p.numero}, ${p.colonia}, ${p.codigo_postal}, ${p.municipio}, ${p.estado_dir}, Mexico</p>
      <table class="table table-sm">
        <thead><tr><th>Producto</th><th>Precio</th><th>Cant.</th><th>Subtotal</th></tr></thead>
        <tbody>
          ${p.detalle.map(d => `<tr>
            <td>${d.nombre}</td><td>${MXN.format(d.precio_unitario)}</td><td>${d.cantidad}</td>
            <td>${MXN.format(d.precio_unitario * d.cantidad)}</td></tr>`).join('')}
        </tbody>
      </table>
      <p class="text-end fs-5">Total: <strong class="mm-precio">${MXN.format(p.total_mxn)}</strong></p>`;
    new bootstrap.Modal(document.getElementById('modalPedido')).show();
  } catch (e) {
    cont.innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!API.token()) {
    document.getElementById('lista-pedidos').innerHTML =
      '<div class="alert alert-warning">Debes <a href="/login.html?next=/pedidos.html">iniciar sesion</a> para ver tus pedidos.</div>';
    return;
  }
  cargarPedidos();
});