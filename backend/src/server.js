require('dotenv').config();

const { createApp } = require('./app');
const { pool, testConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

let server;

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL connection pool verified.');
  } catch (error) {
    console.warn(
      'Warning: Could not connect to MySQL on startup. Check DB settings in .env:',
      error.message
    );
  }

  server = app.listen(PORT, () => {
    console.log(`Student Management API listening on port ${PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`\n${signal} received. Closing server and MySQL pool...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
