const cursoForm = document.getElementById('curso-form');
const cursoEstado = document.getElementById('curso-estado');
const logoutBtn = document.getElementById('logout-btn');
const navUserName = document.getElementById('nav-user-name');
const dashboardTitle = document.getElementById('dashboard-title');
const btnSubmit = document.getElementById('btn-submit');

// Confirmar que el usuario sea administrador
const adminAuth = JSON.parse(sessionStorage.getItem('adminAuth'));

if (adminAuth) {
    navUserName.textContent = `Hola, ${adminAuth.nombre}`;
    dashboardTitle.textContent = `¡Bienvenido al panel, ${adminAuth.nombre}! 🎉`;
}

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
        throw new Error('La respuesta no es JSON. Verifica que Node esté corriendo.');
    }
    return JSON.parse(texto);
}

function cerrarSesion() {
    sessionStorage.removeItem('adminAuth');
    window.location.href = '/';
}

async function guardarCurso(evento) {
    evento.preventDefault();

    if (!adminAuth || !adminAuth.esAdmin) {
        cursoEstado.textContent = 'Tu sesión finalizó o no tienes permisos.';
        cursoEstado.style.color = 'var(--color-danger)';
        return;
    }

    const nombreCurso = document.getElementById('nombre_curso').value.trim();
    const nombreInstructor = document.getElementById('nombre_instructor').value.trim();
    const descripcion = document.getElementById('descripcion').value.trim();
    const fechaImparticion = document.getElementById('fecha_imparticion').value;
    const costo = document.getElementById('costo').value;

    cursoEstado.textContent = 'Guardando curso...';
    cursoEstado.style.color = 'var(--color-text-2)';
    btnSubmit.disabled = true;

    try {
        const respuesta = await fetch(`${API_BASE}/api/cursos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                correo: adminAuth.correo,
                contrasena: adminAuth.contrasena,
                nombre_curso: nombreCurso,
                nombre_instructor: nombreInstructor,
                descripcion,
                fecha_imparticion: fechaImparticion,
                costo
            })
        });

        const data = await leerJsonSeguro(respuesta);
        if (!respuesta.ok) throw new Error(data.mensaje || 'No se pudo guardar el curso');

        cursoEstado.textContent = `✅ ${data.mensaje}. Lo puedes ver en el catálogo.`;
        cursoEstado.style.color = 'var(--color-success)';
        cursoForm.reset();
    } catch (error) {
        cursoEstado.textContent = `❌ ${error.message}`;
        cursoEstado.style.color = 'var(--color-danger)';
    } finally {
        btnSubmit.disabled = false;
    }
}

cursoForm.addEventListener('submit', guardarCurso);
logoutBtn.addEventListener('click', cerrarSesion);
