const express = require('express');
const { Pool } = require('pg');
const os = require('os');

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Configuración de conexión a PostgreSQL mediante variables de entorno
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'crud_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'admin123',
  port: 5432,
});

// Crear tabla automáticamente al iniciar
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tareas (
        id SERIAL PRIMARY KEY,
        titulo VARCHAR(100) NOT NULL,
        descripcion TEXT
      );
    `);
    console.log('Base de datos inicializada correctamente');
  } catch (err) {
    console.error('Esperando conexión a la BD...', err.message);
    setTimeout(initDB, 3000);
  }
}
initDB();

// Arreglo global para simular consumo de memoria (HPA)
let memoryHog = [];

// READ: Vista principal con toda la UI
app.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tareas ORDER BY id ASC');
    const filas = result.rows.map(t => `
      <tr>
        <td>${t.id}</td>
        <td>
          <form action="/editar/${t.id}" method="POST" class="d-flex gap-2">
            <input type="text" name="titulo" value="${t.titulo}" class="form-control form-control-sm" required>
            <input type="text" name="descripcion" value="${t.descripcion || ''}" class="form-control form-control-sm">
            <button type="submit" class="btn btn-warning btn-sm">Guardar</button>
          </form>
        </td>
        <td>
          <form action="/eliminar/${t.id}" method="POST" style="display:inline;">
            <button type="submit" class="btn btn-danger btn-sm">Eliminar</button>
          </form>
        </td>
      </tr>
    `).join('');

    res.send(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>CRUD Kubernetes</title>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
      </head>
      <body class="bg-light">
        <div class="container py-5">
          <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Gestión de Tareas - Kubernetes</h2>
            <span class="badge bg-primary">Pod: ${os.hostname()}</span>
          </div>

          <div class="card p-3 mb-4 shadow-sm">
            <h5>Nueva Tarea</h5>
            <form action="/crear" method="POST" class="row g-2">
              <div class="col-md-4">
                <input type="text" name="titulo" placeholder="Título" class="form-control" required>
              </div>
              <div class="col-md-6">
                <input type="text" name="descripcion" placeholder="Descripción" class="form-control">
              </div>
              <div class="col-md-2">
                <button type="submit" class="btn btn-success w-100">Crear</button>
              </div>
            </form>
          </div>

          <div class="card p-3 mb-4 shadow-sm">
            <table class="table table-striped align-middle">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Título y Descripción (Editar en línea)</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>${filas || '<tr><td colspan="3" class="text-center">No hay registros aún</td></tr>'}</tbody>
            </table>
          </div>

          <div class="card p-3 border-danger">
            <h6>Prueba de Autoescalado (HPA por Memoria)</h6>
            <p class="small text-muted mb-2">Asigna ~80MB de RAM en el pod actual para disparar el HPA.</p>
            <div>
              <a href="/stress" class="btn btn-outline-danger btn-sm">Cargar Memoria (+80MB)</a>
              <a href="/release" class="btn btn-outline-secondary btn-sm">Liberar Memoria</a>
            </div>
          </div>
        </div>
      </body>
      </html>
    `);
  } catch (err) {
    res.status(500).send('Error conectando a la base de datos: ' + err.message);
  }
});

// CREATE
app.post('/crear', async (req, res) => {
  const { titulo, descripcion } = req.body;
  await pool.query('INSERT INTO tareas (titulo, descripcion) VALUES ($1, $2)', [titulo, descripcion]);
  res.redirect('/');
});

// UPDATE
app.post('/editar/:id', async (req, res) => {
  const { titulo, descripcion } = req.body;
  await pool.query('UPDATE tareas SET titulo = $1, descripcion = $2 WHERE id = $3', [titulo, descripcion, req.params.id]);
  res.redirect('/');
});

// DELETE
app.post('/eliminar/:id', async (req, res) => {
  await pool.query('DELETE FROM tareas WHERE id = $1', [req.params.id]);
  res.redirect('/');
});

// STRESS RAM para HPA
app.get('/stress', (req, res) => {
  // Reserva ~80MB en memoria
  memoryHog.push(Buffer.alloc(80 * 1024 * 1024, 'x'));
  res.redirect('/');
});

app.get('/release', (req, res) => {
  memoryHog = [];
  if (global.gc) global.gc();
  res.redirect('/');
});

app.listen(8000, () => {
  console.log('App corriendo en puerto 8000');
});