const mysql = require('mysql2/promise');

function buildPoolConfig() {
  const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT) || 10;
  const useSsl = process.env.DB_SSL === 'true';
  const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';

  const sslConfig = useSsl ? { rejectUnauthorized } : undefined;

  if (process.env.MYSQL_URL) {
    return {
      uri: process.env.MYSQL_URL,
      waitForConnections: true,
      connectionLimit,
      queueLimit: 0,
      dateStrings: ['DATE'],
      ...(sslConfig ? { ssl: sslConfig } : {}),
    };
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'student_management',
    waitForConnections: true,
    connectionLimit,
    queueLimit: 0,
    dateStrings: ['DATE'],
    ...(sslConfig ? { ssl: sslConfig } : {}),
  };
}

const pool = mysql.createPool(buildPoolConfig());

async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
};
