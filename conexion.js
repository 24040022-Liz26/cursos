// ===========================
//  Db.js - Conexión a MySQL
// ===========================

const mysql = require('mysql2/promise'); // Usamos mysql2 con soporte para Promesas

// -------------------------------------------------
// CONFIGURACIÓN DEL POOL DE CONEXIONES
// Cambia estos valores por los de tu base de datos
//
// ¿Por qué usar Pool en lugar de createConnection?
//   - createConnection: abre UNA sola conexión fija.
//   - createPool: abre varias conexiones y las reutiliza.
//     Si dos usuarios hacen login al mismo tiempo, cada
//     uno usa su propia conexión sin bloquearse entre sí.
// -------------------------------------------------
// En producción (nube), tus valores vendrán en process.env.
// En local, se usarán los de XAMPP ('localhost', 'root', etc.)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'admin_cursos',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// -------------------------------------------------
// VERIFICAR QUE EL POOL FUNCIONA AL ARRANCAR
// -------------------------------------------------
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Pool MySQL listo');
    connection.release(); // Muy importante: regresamos la conexión al pool
  } catch (error) {
    console.error('❌ Error MySQL:', error.message);
  }
})();

// Exportamos el pool para usarlo en otros archivos
module.exports = pool;