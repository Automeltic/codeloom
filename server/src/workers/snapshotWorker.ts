import { getRedisClient } from '../utils/redis';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';

let isRunning = false;

export function startSnapshotWorker(): void {
  if (isRunning) return;
  isRunning = true;

  const processQueue = async () => {
    const redis = getRedisClient();
    while (true) {
      try {
        const data = await redis.brpop('snapshot:queue', 5);
        if (!data) continue;

        const job = JSON.parse(data[1]);
        await createAutoSnapshot(job);
      } catch (err) {
        console.error('Snapshot worker error:', err);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  };

  processQueue();
  console.log('Snapshot worker started');
}

async function createAutoSnapshot(job: { canvasId: string; userId: string }): Promise<void> {
  const { canvasId, userId } = job;

  const result = await pool.query(
    'SELECT graph_json FROM canvases WHERE id = $1',
    [canvasId]
  );
  if (result.rows.length === 0) return;

  const id = generateId();
  await pool.query(
    'INSERT INTO snapshots (id, canvas_id, user_id, diff_json) VALUES ($1, $2, $3, $4)',
    [id, canvasId, userId, JSON.stringify({ graph: result.rows[0].graph_json, auto: true })]
  );

  const redis = getRedisClient();
  await redis.publish('snapshot:created', JSON.stringify({
    snapshotId: id,
    canvasId,
    timestamp: new Date().toISOString(),
  }));
}
