// Inyecta el navbar y el footer en todas las paginas
document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('navbar');
  if (nav) {
    const u = API.usuario();
    nav.innerHTML = `
      <nav class="navbar navbar-expand-lg navbar-dark mm-navbar">
        <div class="container">
          <a class="navbar-brand d-flex align-items-center gap-2" href="/">
            <span class="mm-logo">MX</span>
            <span><strong>MercadoMX</strong><br><small class="text-muted-light">Mercado de Mexico</small></span>
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="menu">
            <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2">
              <li class="nav-item"><a class="nav-link" href="/">Inicio</a></li>
              <li class="nav-item"><a class="nav-link" href="/carrito.html">Carrito (<span id="nav-carrito">0</span>)</a></li>
              ${u ? `
                <li class="nav-item"><a class="nav-link" href="/pedidos.html">Mis pedidos</a></li>
                ${u.rol_id === 1 ? `<li class="nav-item"><a class="nav-link" href="/admin.html">Panel</a></li>` : ''}
                <li class="nav-item dropdown">
                  <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">${u.nombre_completo.split(' ')[0]}</a>
                  <ul class="dropdown-menu dropdown-menu-end">
                    <li><button class="dropdown-item" onclick="API.logout()">Cerrar sesion</button></li>
                  </ul>
                </li>` : `
                <li class="nav-item"><a class="nav-link" href="/login.html">Iniciar sesion</a></li>
                <li class="nav-item"><a class="btn btn-warning btn-sm" href="/registro.html">Registrarse</a></li>`}
            </ul>
          </div>
        </div>
      </nav>`;
  }
  const carritoCount = document.getElementById('nav-carrito');
  if (carritoCount) carritoCount.textContent = Carrito.contar();

  const footer = document.getElementById('footer');
  if (footer) {
    footer.innerHTML = `
      <footer class="mm-footer text-center py-4 mt-5">
        <div class="container">
          <p class="mb-1"><strong>MercadoMX</strong> — Plataforma de comercio electronico para Mexico.</p>
          <p class="mb-0 small">Precios en pesos mexicanos (MXN) · Envios a toda la Republica Mexicana</p>
        </div>
      </footer>`;
  }
});