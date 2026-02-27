const express = require('express');
const path = require('path');
const rutas = require('./routes/rutas');

const app = express();
const PORT = 3000;

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(rutas);

app.use('/api', (req, res) => {
  res.status(404).json({ mensaje: 'Ruta API no encontrada' });
});

app.use((err, req, res, next) => {
  console.error('Error no controlado:', err);

  if (req.path && req.path.startsWith('/api')) {
    return res.status(500).json({ mensaje: 'Error interno del servidor' });
  }

  next(err);
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
