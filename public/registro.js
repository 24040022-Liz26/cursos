const registroForm = document.getElementById('registro-form');
const registroEstado = document.getElementById('registro-estado');
const btnRegistrar = document.getElementById('btn-registrar');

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

registroForm.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const nombre = document.getElementById('nombre').value.trim();
    const correo = document.getElementById('correo').value.trim();
    const contrasena = document.getElementById('contrasena').value;

    registroEstado.textContent = 'Registrando...';
    btnRegistrar.disabled = true;

    try {
        const respuesta = await fetch(`${API_BASE}/api/registro`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, correo, contrasena })
        });

        const data = await leerJsonSeguro(respuesta);
        if (!respuesta.ok) throw new Error(data.mensaje || 'No se pudo registrar el usuario');

        registroEstado.textContent = `✅ ${data.mensaje}. Redirigiendo al login...`;
        registroEstado.style.color = 'var(--color-success)';

        setTimeout(() => { window.location.href = '/login.html'; }, 1800);
    } catch (error) {
        registroEstado.textContent = `❌ ${error.message}`;
        registroEstado.style.color = 'var(--color-danger)';
        btnRegistrar.disabled = false;
    }
});
