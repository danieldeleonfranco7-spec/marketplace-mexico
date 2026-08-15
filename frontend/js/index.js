// Logica de la pagina principal: categorias + catalogo + busqueda + filtros
const estado = { q: '', categoria: '', min: '', max: '' };
let PRODUCTOS = []; // catalogo actual (para el boton Agregar)

function tarjetaProducto(p) {
  const img = p.imagen_url || 'https://placehold.co/300x180?text=Sin+imagen';
  return `
    <div class="col-sm-6 col-xl-4">
      <div class="card mm-card h-100 shadow-sm" onclick="location.href='/producto.html?id=${p.id}'">
        <img src="${img}" class="card-img-top" alt="${p.nombre}" loading="lazy"
             onerror="this.src='https://placehold.co/300x180?text=Imagen+en+Drive'">
        <div class="card-body d-flex flex-column">
          <span class="badge badge-cat align-self-start mb-2">${p.nombre_cat || 'General'}</span>
          <h6 class="card-title mb-1">${p.nombre}</h6>
          <p class="text-muted small flex-grow-1 mb-2">${(p.descripcion || '').slice(0, 80)}...</p>
          <div class="d-flex justify-content-between align-items-center">
            <span class="mm-precio">${MXN.format(p.precio_mxn)}</span>
            <span class="small ${p.stock <= 5 ? 'stock-bajo' : 'text-muted'}">${p.stock > 0 ? p.stock + ' disp.' : 'Agotado'}</span>
          </div>
          <button class="btn btn-success btn-sm mt-2" data-id="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
            Agregar
          </button>
        </div>
      </div>
    </div>`;
}

// Evento por delegacion: el boton Agregar usa el id para buscar el producto completo
document.addEventListener('click', e => {
  const btn = e.target.closest('button[data-id]');
  if (!btn) return;
  e.stopPropagation();
  const p = PRODUCTOS.find(x => x.id == btn.dataset.id);
  if (!p) return;
  Carrito.agregar(p);
  alert('Agregado al carrito');
  actualizarContador();
});

async function cargarCategorias() {
  try {
    const cats = await API.get('/api/categorias');
    document.querySelectorAll('#categorias button[data-cat]').forEach(b => b.remove());
    const cont = document.getElementById('categorias');
    cats.forEach(c => {
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-outline-success text-start' + (estado.categoria == c.id ? ' active' : '');
      b.dataset.cat = c.id;
      b.textContent = c.nombre_cat;
      b.onclick = () => { estado.categoria = c.id; cargarCatalogo(); };
      cont.appendChild(b);
    });
  } catch (e) { console.error(e); }
}

async function cargarCatalogo() {
  const params = new URLSearchParams();
  if (estado.q) params.set('q', estado.q);
  if (estado.categoria) params.set('categoria', estado.categoria);
  if (estado.min) params.set('min', estado.min);
  if (estado.max) params.set('max', estado.max);
  try {
    const prods = await API.get('/api/productos?' + params.toString());
    PRODUCTOS = prods;
    const grid = document.getElementById('grid-productos');
    document.getElementById('total-productos').textContent = prods.length + ' productos';
    grid.innerHTML = prods.length
      ? prods.map(tarjetaProducto).join('')
      : '<div class="col-12 text-center text-muted py-5">No se encontraron productos</div>';
  } catch (e) {
    document.getElementById('grid-productos').innerHTML = `<div class="col-12 text-danger">${e.message}</div>`;
  }
}

function actualizarContador() {
  const el = document.getElementById('nav-carrito');
  if (el) el.textContent = Carrito.contar();
}

document.addEventListener('DOMContentLoaded', () => {
  cargarCategorias();
  cargarCatalogo();
  actualizarContador();

  document.getElementById('form-busqueda').addEventListener('submit', e => {
    e.preventDefault();
    estado.q = document.getElementById('input-busqueda').value.trim();
    document.getElementById('titulo-catalogo').textContent = estado.q ? `Resultados para "${estado.q}"` : 'Productos destacados';
    cargarCatalogo();
  });
  document.getElementById('btn-filtro').addEventListener('click', () => {
    estado.min = document.getElementById('filtro-min').value.trim();
    estado.max = document.getElementById('filtro-max').value.trim();
    cargarCatalogo();
  });
  document.getElementById('btn-limpiar').addEventListener('click', () => {
    estado.q = ''; estado.categoria = ''; estado.min = ''; estado.max = '';
    document.getElementById('input-busqueda').value = '';
    document.getElementById('filtro-min').value = '';
    document.getElementById('filtro-max').value = '';
    document.getElementById('titulo-catalogo').textContent = 'Productos destacados';
    cargarCategorias(); cargarCatalogo();
  });
});