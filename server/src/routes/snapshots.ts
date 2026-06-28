import { Router, Response } from 'express';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';
import { authenticateToken, AuthRequest } from '../middleware/auth';

export const snapshotsRouter = Router();
snapshotsRouter.use(authenticateToken);

snapshotsRouter.get('/:canvasId', async (req: AuthRequest, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 10;
  const result = await pool.query(
    `SELECT s.*, u.name as user_name FROM snapshots s
     JOIN canvases c ON s.canvas_id = c.id
     JOIN projects p ON c.project_id = p.id
     JOIN users u ON s.user_id = u.id
     WHERE s.canvas_id = $1 AND p.owner_id = $2
     ORDER BY s.created_at DESC LIMIT $3`,
    [req.params.canvasId, req.userId, limit]
  );
  res.json(result.rows);
});

snapshotsRouter.post('/:canvasId', async (req: AuthRequest, res: Response) => {
  const canvasCheck = await pool.query(
    'SELECT c.id, c.graph_json FROM canvases c JOIN projects p ON c.project_id = p.id WHERE c.id = $1 AND p.owner_id = $2',
    [req.params.canvasId, req.userId]
  );
  if (canvasCheck.rows.length === 0) {
    res.status(404).json({ error: 'Canvas not found' });
    return;
  }

  const id = generateId();
  const currentGraph = canvasCheck.rows[0].graph_json;

  await pool.query(
    'INSERT INTO snapshots (id, canvas_id, user_id, diff_json) VALUES ($1, $2, $3, $4)',
    [id, req.params.canvasId, req.userId, JSON.stringify({ graph: currentGraph })]
  );

  const result = await pool.query('SELECT * FROM snapshots WHERE id = $1', [id]);
  res.status(201).json(result.rows[0]);
});

snapshotsRouter.get('/:canvasId/:snapshotId', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    `SELECT s.*, u.name as user_name FROM snapshots s
     JOIN canvases c ON s.canvas_id = c.id
     JOIN projects p ON c.project_id = p.id
     JOIN users u ON s.user_id = u.id
     WHERE s.id = $1 AND s.canvas_id = $2 AND p.owner_id = $3`,
    [req.params.snapshotId, req.params.canvasId, req.userId]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Snapshot not found' });
    return;
  }
  res.json(result.rows[0]);
});

snapshotsRouter.post('/:canvasId/:snapshotId/restore', async (req: AuthRequest, res: Response) => {
  const snapshotResult = await pool.query(
    `SELECT s.* FROM snapshots s
     JOIN canvases c ON s.canvas_id = c.id
     JOIN projects p ON c.project_id = p.id
     WHERE s.id = $1 AND s.canvas_id = $2 AND p.owner_id = $3`,
    [req.params.snapshotId, req.params.canvasId, req.userId]
  );
  if (snapshotResult.rows.length === 0) {
    res.status(404).json({ error: 'Snapshot not found' });
    return;
  }

  const snapshot = snapshotResult.rows[0];
  const restoredGraph = snapshot.diff_json.graph;

  const result = await pool.query(
    'UPDATE canvases SET graph_json = $1, version = version + 1 WHERE id = $2 RETURNING *',
    [JSON.stringify(restoredGraph), req.params.canvasId]
  );

  res.json(result.rows[0]);
});
