require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { validateEnv } = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const notFoundHandler = require('./middleware/notFoundHandler');
const { uploadsAccessMiddleware } = require('./utils/fileAccess');

validateEnv();

// Route imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const clubRoutes = require('./routes/clubs');
const recruitmentRoutes = require('./routes/recruitments');
const applicationRoutes = require('./routes/applications');
const eventRoutes = require('./routes/events');
const supportRoutes = require('./routes/support');
const certificateRoutes = require('./routes/certificates');
const notificationRoutes = require('./routes/notifications');
const formRoutes = require('./routes/forms');

const app = express();
app.set('trust proxy', 1);

// Security & CORS Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

const isProd = process.env.NODE_ENV === 'production';
const allowedOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 30 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Please try again later.' } },
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 60 : 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many verification requests. Please try again shortly.' } },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 500 : 5000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } },
});

app.use('/api/auth', authLimiter);
app.use('/api/certificates/verify', verifyLimiter);
app.use('/api', apiLimiter);

app.use('/uploads', uploadsAccessMiddleware, express.static(path.join(__dirname, '../uploads'), {
  dotfiles: 'deny',
  index: false,
}));

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/recruitments', recruitmentRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/forms', formRoutes);

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    database: connected ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// 404 Handler for unmatched routes and missing static uploads
app.use(notFoundHandler);

// Error Handler Middleware (should be last piece of middleware)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  return app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

if (require.main === module) {
  startServer();
}

module.exports = app;
