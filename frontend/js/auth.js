// Login y registro con validacion en frontend (y el backend valida de nuevo)
async function intentarLogin(e) {
  e.preventDefault();
  const msg = document.getElementById('login-msg');
  const correo = document.getElementById('correo').value.trim();
  const contrasena = document.getElementById('contrasena').value;
  if (!correo || !contrasena) { msg.textContent = 'Completa todos los campos'; return; }
  try {
    const res = await API.post('/api/auth/login', { correo, contrasena });
    API.login(res.token, res.usuario);
    const next = new URLSearchParams(location.search).get('next');
    location.href = next || (res.usuario.rol_id === 1 ? '/admin.html' : '/');
  } catch (err) { msg.textContent = err.message; }
}

async function intentarRegistro(e) {
  e.preventDefault();
  const msg = document.getElementById('reg-msg');
  const nombre_completo = document.getElementById('nombre').value.trim();
  const correo = document.getElementById('correo').value.trim();
  const telefono = document.getElementById('telefono').value.trim();
  const contrasena = document.getElementById('contrasena').value;
  if (nombre_completo.length < 3) { msg.textContent = 'Nombre muy corto'; return; }
  if (contrasena.length < 8) { msg.textContent = 'La contrasena debe tener minimo 8 caracteres'; return; }
  try {
    const res = await API.post('/api/auth/registro', { nombre_completo, correo, telefono, contrasena });
    API.login(res.token, res.usuario);
    location.href = '/';
  } catch (err) { msg.textContent = err.message; }
}

document.addEventListener('DOMContentLoaded', () => {
  const fLogin = document.getElementById('form-login');
  if (fLogin) fLogin.addEventListener('submit', intentarLogin);
  const fReg = document.getElementById('form-registro');
  if (fReg) fReg.addEventListener('submit', intentarRegistro);
});