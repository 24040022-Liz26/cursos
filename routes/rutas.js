const express = require('express');
const path = require('path');
const pool = require('../conexion');

const router = express.Router();

// ─── Inicializar BD: crear tablas y usuario admin si no existen ───────────────
(async () => {
  try {
    // Tabla usuarios
    await pool.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL DEFAULT 'Usuario',
        correo VARCHAR(150) NOT NULL UNIQUE,
        contrasena VARCHAR(255) NOT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Intentar migrar la tabla de usuarios si viene de la versión anterior
    // Poner individualmente cada ALTER para no interrumpir si uno ya está aplicado
    try {
      await pool.query("ALTER TABLE usuarios CHANGE usuario correo VARCHAR(150) NOT NULL");
    } catch (e) { }

    try {
      await pool.query("ALTER TABLE usuarios CHANGE `contraseña` contrasena VARCHAR(255) NOT NULL");
    } catch (e) { }

    try {
      await pool.query("ALTER TABLE usuarios ADD COLUMN nombre VARCHAR(100) NOT NULL DEFAULT 'Usuario'");
    } catch (e) { }

    // Tabla cursos (con columna descripcion y fecha_imparticion)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cursos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre_curso VARCHAR(200) NOT NULL,
        nombre_instructor VARCHAR(150) NOT NULL,
        descripcion TEXT,
        fecha_imparticion DATE,
        costo DECIMAL(10,2) NOT NULL DEFAULT 0,
        fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Agregar columna descripcion y fecha_imparticion si la tabla ya existia sin ellas
    try {
      await pool.query(`ALTER TABLE cursos ADD COLUMN descripcion TEXT AFTER nombre_instructor`);
    } catch (e) { }
    try {
      await pool.query(`ALTER TABLE cursos ADD COLUMN fecha_imparticion DATE AFTER descripcion`);
    } catch (e) { }

    // Insertar admin si no existe
    const [adminExiste] = await pool.query(
      'SELECT id FROM usuarios WHERE correo = ? LIMIT 1',
      ['admin@cursos.com']
    );
    if (adminExiste.length === 0) {
      await pool.query(
        'INSERT INTO usuarios (nombre, correo, contrasena) VALUES (?, ?, ?)',
        ['Administrador', 'admin@cursos.com', '12345']
      );
      console.log('✅ Usuario administrador creado: admin@cursos.com / 12345');
    } else {
      console.log('ℹ️  Usuario administrador ya existe.');
    }
  } catch (err) {
    console.error('❌ Error al inicializar BD:', err.message);
  }
})();
// ─────────────────────────────────────────────────────────────────────────────

// GET cursos (incluye descripcion)
router.get('/api/cursos', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre_curso, nombre_instructor, descripcion, fecha_imparticion, costo, fecha_creacion FROM cursos ORDER BY fecha_creacion DESC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener cursos:', error.message);
    res.status(500).json({ mensaje: 'No se pudieron cargar los cursos' });
  }
});

// POST login (usa correo + contrasena)
router.post('/api/login', async (req, res) => {
  const { correo, contrasena } = req.body;

  if (!correo || !contrasena) {
    return res.status(400).json({ mensaje: 'Correo y contraseña son obligatorios' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, correo FROM usuarios WHERE correo = ? AND contrasena = ? LIMIT 1',
      [correo, contrasena]
    );

    if (rows.length === 0) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas' });
    }

    // Detectar si es admin
    const esAdmin = rows[0].correo === 'admin@cursos.com';
    res.json({ mensaje: 'Login correcto', usuario: rows[0], esAdmin });
  } catch (error) {
    console.error('Error en login:', error.message);
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// POST registro de nuevo usuario
router.post('/api/registro', async (req, res) => {
  const { nombre, correo, contrasena } = req.body;

  if (!nombre || !correo || !contrasena) {
    return res.status(400).json({ mensaje: 'Nombre, correo y contraseña son obligatorios' });
  }

  try {
    const [existe] = await pool.query(
      'SELECT id FROM usuarios WHERE correo = ? LIMIT 1',
      [correo]
    );
    if (existe.length > 0) {
      return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo' });
    }

    await pool.query(
      'INSERT INTO usuarios (nombre, correo, contrasena) VALUES (?, ?, ?)',
      [nombre, correo, contrasena]
    );

    res.status(201).json({ mensaje: 'Usuario registrado correctamente' });
  } catch (error) {
    console.error('Error al registrar usuario:', error.message);
    res.status(500).json({ mensaje: 'No se pudo registrar el usuario' });
  }
});

// POST subir curso (solo admin)
router.post('/api/cursos', async (req, res) => {
  const { correo, contrasena, nombre_curso, nombre_instructor, descripcion, fecha_imparticion, costo } = req.body;

  if (!correo || !contrasena) {
    return res.status(401).json({ mensaje: 'Debes iniciar sesión como administrador' });
  }

  if (!nombre_curso || !nombre_instructor || costo === undefined || costo === null || costo === '') {
    return res.status(400).json({ mensaje: 'Todos los campos del curso son obligatorios' });
  }

  const costoNumero = Number(costo);
  if (Number.isNaN(costoNumero) || costoNumero < 0) {
    return res.status(400).json({ mensaje: 'El costo debe ser un número válido' });
  }

  try {
    const [adminRows] = await pool.query(
      'SELECT id, correo FROM usuarios WHERE correo = ? AND contrasena = ? LIMIT 1',
      [correo, contrasena]
    );

    if (adminRows.length === 0 || adminRows[0].correo !== 'admin@cursos.com') {
      return res.status(401).json({ mensaje: 'Solo el administrador puede subir cursos' });
    }

    const [resultado] = await pool.query(
      'INSERT INTO cursos (nombre_curso, nombre_instructor, descripcion, fecha_imparticion, costo) VALUES (?, ?, ?, ?, ?)',
      [nombre_curso, nombre_instructor, descripcion || '', fecha_imparticion || null, costoNumero]
    );

    res.status(201).json({
      mensaje: 'Curso agregado correctamente',
      cursoId: resultado.insertId
    });
  } catch (error) {
    console.error('Error al guardar curso:', error.message);
    res.status(500).json({ mensaje: 'No se pudo guardar el curso' });
  }
});

router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

router.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

router.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'dashboard.html'));
});

router.get('/registro', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'registro.html'));
});

module.exports = router;
