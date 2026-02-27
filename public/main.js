const estado = document.getElementById('estado');
const listaCursos = document.getElementById('lista-cursos');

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
    throw new Error('La respuesta no es JSON. Abre el proyecto desde http://localhost:3000 y verifica que Node este corriendo.');
  }

  return JSON.parse(texto);
}

function formatearFecha(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return 'Fecha no disponible';
  return fecha.toLocaleString('es-MX');
}

function formatearFechaCorta(valor) {
  if (!valor) return 'Proximamente';
  const fecha = new Date(valor);
  // Compensar zona horaria si la fecha viene sin hora
  const timeOffset = fecha.getTimezoneOffset() * 60000;
  const localDate = new Date(fecha.getTime() + timeOffset);

  if (Number.isNaN(localDate.getTime())) return 'Fecha no disponible';
  return localDate.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
}

function renderCursos(cursos) {
  if (!Array.isArray(cursos) || cursos.length === 0) {
    estado.textContent = 'No hay cursos registrados.';
    listaCursos.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📚</div>
        <h3>Aun no hay cursos</h3>
        <p>Inicia sesion como administrador desde login.html para publicar el primer curso.</p>
      </div>
    `;
    return;
  }

  estado.textContent = `Se encontraron ${cursos.length} curso(s).`;
  listaCursos.innerHTML = cursos
    .map((curso) => {
      // Generar un icono aleatorio (estrella, rayo, etc) y hacerlo transparente de fondo para que se funda con la card
      const iconoUrl = `https://api.dicebear.com/8.x/icons/svg?seed=${encodeURIComponent(curso.nombre_curso)}&iconColor=a78bfa&backgroundColor=transparent`;

      return `
      <article class="curso-card">
        <div class="card-img-placeholder">
            <img src="${iconoUrl}" alt="Icono del curso" style="width: 72px; height: 72px; opacity: 0.9;">
        </div>
        <div class="card-body">
          <p class="card-instructor">Instructor • ${curso.nombre_instructor}</p>
          <h3 class="card-title">${curso.nombre_curso}</h3>
          <p class="card-desc">${curso.descripcion && curso.descripcion.trim() ? curso.descripcion : 'Sin descripción disponible.'}</p>
          
          <div style="margin-top:4px; font-size:0.85rem; font-weight:600; color:var(--color-accent-2);">
            <span style="margin-right:4px;">📅 Inicio:</span> ${formatearFechaCorta(curso.fecha_imparticion)}
          </div>

          <div class="card-meta">
            <span class="card-duracion">Subido: ${formatearFecha(curso.fecha_creacion)}</span>
            <span class="card-precio">$${Number(curso.costo).toFixed(2)}</span>
          </div>
        </div>
      </article>
      `;
    })
    .join('');
}

async function cargarCursos() {
  try {
    const respuesta = await fetch(`${API_BASE}/api/cursos`);
    const cursos = await leerJsonSeguro(respuesta);
    if (!respuesta.ok) throw new Error(cursos.mensaje || 'Error al consultar cursos');
    renderCursos(cursos);
  } catch (error) {
    estado.textContent = 'No se pudieron cargar los cursos.';
    listaCursos.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Error al cargar</h3>
        <p>${error.message}</p>
      </div>
    `;
    console.error(error);
  }
}

cargarCursos();
