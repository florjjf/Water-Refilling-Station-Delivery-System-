const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { config } = require('./src/config');
const { API_PREFIX } = require('./src/config/constants');
const { notFoundHandler } = require('./src/middlewares/notFound.middleware');
const { errorHandler } = require('./src/middlewares/errorHandler.middleware');
const { sanitizeNoSql } = require('./src/middlewares/sanitizeNoSql.middleware');
const routes = require('./src/routes');

const app = express();

app.set('trust proxy', config.trustProxy);

app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);
function isPrivateLanHost(hostname) {
  if (['localhost', '127.0.0.1'].includes(hostname)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  const match172 = hostname.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
  return false;
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || origin === config.frontendUrl) {
      return callback(null, true);
    }

    if (config.isDevelopment) {
      try {
        const parsedOrigin = new URL(origin);
        if (parsedOrigin.protocol === 'http:' && isPrivateLanHost(parsedOrigin.hostname)) {
          return callback(null, true);
        }
      } catch {
        return callback(new Error('Invalid request origin.'));
      }
    }

    return callback(new Error('Origin is not allowed by CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(morgan(config.isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(sanitizeNoSql);

app.get(`${API_PREFIX}/health`, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AguaVita REST API is healthy and operational.',
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
    data: null,
  });
});

app.use(`${API_PREFIX}`, routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
