const loginForm = document.getElementById('login-form');
const loginEstado = document.getElementById('login-estado');

const API_BASE =
  location.protocol === 'file:'
    ? 'http://localhost:3000'
    : (location.port === '3000'
      ? ''
      : `${location.protocol}//${location.hostname}:3000`);

async function leerJsonSeguro(respuesta) {
  const tipo = respuesta.headers.get('content-type') || '';
  const texto = await respuesta.text();

  if (!tipo.includes('application/json')) {
    throw new Error('La respuesta no es JSON. Verifica que Node esté corriendo en localhost:3000.');
  }

  return JSON.parse(texto);
}

async function iniciarSesion(evento) {
  evento.preventDefault();

  const correo = document.getElementById('correo').value.trim();
  const contrasena = document.getElementById('contrasena').value;

  loginEstado.textContent = 'Validando credenciales...';
  loginEstado.style.color = 'var(--color-text-2)';

  try {
    const respuesta = await fetch(`${API_BASE}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, contrasena })
    });

    const data = await leerJsonSeguro(respuesta);
    if (!respuesta.ok) throw new Error(data.mensaje || 'No se pudo iniciar sesión');

    // Guardar sesión en el navegador
    sessionStorage.setItem('adminAuth', JSON.stringify({
      correo,
      contrasena,
      nombre: data.usuario.nombre,
      esAdmin: data.esAdmin
    }));

    loginEstado.textContent = `✅ Inicio exitoso. Redirigiendo...`;
    loginEstado.style.color = 'var(--color-success)';

    setTimeout(() => {
      window.location.href = data.esAdmin ? '/dashboard' : '/';
    }, 800);

  } catch (error) {
    loginEstado.textContent = `❌ ${error.message}`;
    loginEstado.style.color = 'var(--color-danger)';
  }
}

loginForm.addEventListener('submit', iniciarSesion);
