const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables before importing configuration/database
dotenv.config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const newsRoutes = require('./routes/newsRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Initialize database connection
connectDB();

const app = express();

/**
 * Global Middlewares
 */
// Explicit allowed origins for Cross-Origin Resource Sharing
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (mobile apps, Postman, curl, server-to-server)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      return callback(null, origin); // Reflect back origin to satisfy withCredentials requirement
    }

    return callback(new Error(`CORS policy rejection: origin ${origin} not allowed.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Explicit preflight handling across all routes

// Body parsers for JSON and URL-encoded data
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * Health Check & Root Endpoints
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'Fake News & Misinformation Detection API',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to the Fake News & Misinformation Detection Platform API',
    documentation: '/api/docs',
    endpoints: {
      auth: '/api/auth',
      news: '/api/news',
    },
  });
});

/**
 * Application API Routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);

/**
 * Error Handling Middlewares
 */
// Handle 404 for unknown endpoints
app.use(notFound);

// Centralized error handler returning structured JSON
app.use(errorHandler);

/**
 * Server Lifecycle Management
 */
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(
    `[Server] Running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`
  );
});

// Handle unhandled Promise rejections (e.g. database disconnects)
process.on('unhandledRejection', (err) => {
  console.error(`[Unhandled Rejection] Error: ${err.message}`);
  server.close(() => {
    process.exit(1);
  });
});

// Handle termination signals gracefully
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Gracefully shutting down...');
  server.close(() => {
    console.log('[Server] Process terminated.');
  });
});

module.exports = app;
