// Helper unico para hablar con el backend
const API = (() => {
  const base = '';
  function headers(json = false) {
    const h = {};
    const token = localStorage.getItem('token');
    if (token) h.Authorization = 'Bearer ' + token;
    if (json) h['Content-Type'] = 'application/json';
    return h;
  }
  async function handle(res) {
    if (!res.ok) {
      let msg = 'Error del servidor';
      try { msg = (await res.json()).error || msg; } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  }
  return {
    async get(url) { return handle(await fetch(base + url, { headers: headers() })); },
    async post(url, body) { return handle(await fetch(base + url, { method: 'POST', headers: headers(true), body: JSON.stringify(body) })); },
    async put(url, body) { return handle(await fetch(base + url, { method: 'PUT', headers: headers(true), body: JSON.stringify(body) })); },
    async del(url) { return handle(await fetch(base + url, { method: 'DELETE', headers: headers() })); },
    token() { return localStorage.getItem('token'); },
    usuario() { try { return JSON.parse(localStorage.getItem('usuario')); } catch (_) { return null; } },
    login(token, usuario) { localStorage.setItem('token', token); localStorage.setItem('usuario', JSON.stringify(usuario)); },
    logout() { localStorage.removeItem('token'); localStorage.removeItem('usuario'); window.location.href = '/'; }
  };
})();

// Formato de precios en pesos mexicanos
const MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

// Carrito en localStorage (sesion del navegador; se persiste en BD al confirmar)
const Carrito = (() => {
  const KEY = 'carrito';
  function leer() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } }
  function guardar(items) { localStorage.setItem(KEY, JSON.stringify(items)); }
  return {
    items() { return leer(); },
    contar() { return leer().reduce((n, i) => n + i.cantidad, 0); },
    subtotal() { return leer().reduce((n, i) => n + i.precio_mxn * i.cantidad, 0); },
    agregar(prod, cantidad = 1) {
      const items = leer();
      const idx = items.findIndex(i => i.producto_id === prod.id);
      if (idx >= 0) items[idx].cantidad += cantidad;
      else items.push({ producto_id: prod.id, nombre: prod.nombre, precio_mxn: prod.precio_mxn, imagen_url: prod.imagen_url, cantidad });
      guardar(items);
    },
    cambiar(producto_id, cantidad) {
      const items = leer().map(i => i.producto_id === producto_id ? { ...i, cantidad: Math.max(1, cantidad) } : i);
      guardar(items);
    },
    quitar(producto_id) { guardar(leer().filter(i => i.producto_id !== producto_id)); },
    vaciar() { guardar([]); }
  };
})();