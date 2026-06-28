import { app, httpServer, pool, createRedisClient, startSuggestionWorker, startSnapshotWorker, startGitWorker } from './app';

const PORT = parseInt(process.env.PORT || '4000', 10);

async function start() {
  try {
    await pool.connect();
    console.log('Connected to PostgreSQL');

    const redis = createRedisClient();
    await redis.ping();
    console.log('Connected to Redis');

    startSuggestionWorker();
    startSnapshotWorker();
    startGitWorker();

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`CodeLoom server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
