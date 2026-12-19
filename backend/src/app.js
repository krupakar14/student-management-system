const express = require('express');
const cors = require('cors');
const { testConnection, isPostgres } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

function parseAllowedOrigins() {
  const raw =
    process.env.CORS_ORIGIN ||
    process.env.FRONTEND_URL ||
    'http://localhost:5173,http://127.0.0.1:5173';
  const origins = raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  for (const envHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (envHost) {
      origins.push(`https://${envHost.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`);
    }
  }

  return [...new Set(origins)];
}

function isSameOrigin(origin, req) {
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
    const requestHost = (forwardedHost || req.headers.host || '').toLowerCase();
    return Boolean(requestHost && originHost === requestHost);
  } catch {
    return false;
  }
}

function createApp() {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const corsOptions = {
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      };

      // Allow non-browser requests (curl, health probes, server-to-server)
      if (!origin) {
        return callback(null, { ...corsOptions, origin: true });
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(normalizedOrigin) ||
        isSameOrigin(origin, req)
      ) {
        return callback(null, { ...corsOptions, origin: true });
      }
      return callback(new Error(`CORS: Origin ${origin} is not allowed.`));
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await testConnection();
      return res.status(200).json({
        success: true,
        status: 'healthy',
        database: 'connected',
        dialect: isPostgres() ? 'postgres' : 'mysql',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      return res.status(503).json({
        success: false,
        status: 'unhealthy',
        database: 'disconnected',
        message: error.message || error.code || 'Database connection failed',
      });
    }
  });

  app.use('/api/students', studentRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
