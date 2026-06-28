import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import rateLimit from 'express-rate-limit';
import * as Sentry from '@sentry/node';
import { register } from 'prom-client';

import { authRouter } from './routes/auth';
import { projectsRouter } from './routes/projects';
import { canvasRouter } from './routes/canvas';
import { snapshotsRouter } from './routes/snapshots';
import { suggestionsRouter } from './routes/suggestions';
import { pluginsRouter } from './routes/plugins';
import { graphqlHandler } from './graphql/handler';
import { setupSocketHandlers } from './socket/handlers';
import { errorHandler } from './middleware/errorHandler';
import { authenticateSocket } from './middleware/auth';
import { pool } from './utils/database';
import { createRedisClient } from './utils/redis';
import { startSuggestionWorker } from './workers/suggestionWorker';
import { startSnapshotWorker } from './workers/snapshotWorker';
import { startGitWorker } from './workers/gitWorker';

const app = express();
const httpServer = createServer(app);

const io = new SocketServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
  });
  app.use(Sentry.Handlers.requestHandler());
}

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(compression());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/canvases', canvasRouter);
app.use('/api/snapshots', snapshotsRouter);
app.use('/api/suggestions', suggestionsRouter);
app.use('/api/plugins', pluginsRouter);

app.use('/graphql', graphqlHandler);

if (process.env.SENTRY_DSN) {
  app.use(Sentry.Handlers.errorHandler());
}

app.use(errorHandler);

io.use(authenticateSocket);
setupSocketHandlers(io);

export { app, httpServer, io, pool, createRedisClient, startSuggestionWorker, startSnapshotWorker, startGitWorker };
