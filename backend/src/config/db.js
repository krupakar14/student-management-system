const mysql = require('mysql2/promise');
const { neon } = require('@neondatabase/serverless');

function getPostgresUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function isPostgres() {
  if (process.env.DB_CLIENT === 'mysql' || process.env.MYSQL_URL) {
    return false;
  }
  return Boolean(getPostgresUrl());
}

let _neonSql = null;
function getNeonSql() {
  if (!_neonSql) {
    const url = getPostgresUrl();
    if (!url) {
      throw new Error('DATABASE_URL is not configured for PostgreSQL.');
    }
    _neonSql = neon(url);
  }
  return _neonSql;
}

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
  if (isPostgres()) {
    await getNeonSql().query('SELECT 1 AS ok');
    return;
  }
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  isPostgres,
  getNeonSql,
  testConnection,
};
