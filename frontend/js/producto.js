// Pagina de detalle de producto
document.addEventListener('DOMContentLoaded', async () => {
  const id = new URLSearchParams(location.search).get('id');
  const cont = document.getElementById('contenedor');
  if (!id) { cont.innerHTML = '<div class="alert alert-warning">Producto no especificado</div>'; return; }

  try {
    const p = await API.get('/api/productos/' + id);
    const img = p.imagen_url || 'https://placehold.co/600x400?text=Sin+imagen';
    cont.innerHTML = `
      <nav class="mb-3"><a href="/" class="text-decoration-none">← Volver al catalogo</a></nav>
      <div class="card shadow-sm">
        <div class="row g-0">
          <div class="col-md-5 p-3">
            <img src="${img}" class="img-fluid rounded" alt="${p.nombre}"
                 onerror="this.src='https://placehold.co/600x400?text=Imagen+en+Drive'">
          </div>
          <div class="col-md-7">
            <div class="card-body p-4">
              <span class="badge badge-cat mb-2">${p.nombre_cat}</span>
              <h2 class="card-title mb-1">${p.nombre}</h2>
              <div class="mm-precio mb-3">${MXN.format(p.precio_mxn)}</div>
              <p class="card-text">${p.descripcion}</p>
              <ul class="list-unstyled small text-muted">
                <li><strong>Existencia:</strong> ${p.stock > 0 ? p.stock + ' disponibles' : 'Agotado'}</li>
                <li><strong>Categoria:</strong> ${p.nombre_cat}</li>
                <li><strong>Vendedor:</strong> ${p.vendedor} (${p.vendedor_correo})</li>
              </ul>
              <div class="d-flex gap-2 align-items-center mt-3">
                <div class="input-group" style="max-width:150px">
                  <span class="input-group-text">Cant.</span>
                  <input id="cantidad" type="number" class="form-control" value="1" min="1" max="${Math.max(p.stock, 1)}">
                </div>
                <button id="btn-agregar" class="btn btn-success btn-lg" ${p.stock === 0 ? 'disabled' : ''}>
                  Agregar al carrito
                </button>
              </div>
              <p class="small text-muted mt-2 mb-0">Pago simulado al confirmar tu pedido. Envio dentro de Mexico.</p>
            </div>
          </div>
        </div>
      </div>`;

    document.getElementById('btn-agregar').addEventListener('click', () => {
      const cant = parseInt(document.getElementById('cantidad').value, 10) || 1;
      Carrito.agregar({ id: p.id, nombre: p.nombre, precio_mxn: p.precio_mxn, imagen_url: p.imagen_url }, cant);
      const el = document.getElementById('nav-carrito');
      if (el) el.textContent = Carrito.contar();
      alert('Agregado al carrito');
    });
  } catch (e) {
    cont.innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
  }
});