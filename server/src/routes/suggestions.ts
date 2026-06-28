import { Router, Response } from 'express';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { getRedisClient } from '../utils/redis';

export const suggestionsRouter = Router();
suggestionsRouter.use(authenticateToken);

suggestionsRouter.post('/:canvasId', async (req: AuthRequest, res: Response) => {
  const { type } = req.body;
  if (!type || !['ordering', 'dead_code', 'pipeline'].includes(type)) {
    res.status(400).json({ error: 'Invalid suggestion type. Must be: ordering, dead_code, or pipeline' });
    return;
  }

  const canvasCheck = await pool.query(
    'SELECT c.id, c.graph_json FROM canvases c JOIN projects p ON c.project_id = p.id WHERE c.id = $1 AND p.owner_id = $2',
    [req.params.canvasId, req.userId]
  );
  if (canvasCheck.rows.length === 0) {
    res.status(404).json({ error: 'Canvas not found' });
    return;
  }

  const suggestionId = generateId();
  await pool.query(
    'INSERT INTO suggestions (id, canvas_id, type, payload, status) VALUES ($1, $2, $3, $4, $5)',
    [suggestionId, req.params.canvasId, type, JSON.stringify({ graph: canvasCheck.rows[0].graph_json }), 'pending']
  );

  const redis = getRedisClient();
  await redis.lpush('suggestion:queue', JSON.stringify({
    suggestionId,
    canvasId: req.params.canvasId,
    type,
    graph: canvasCheck.rows[0].graph_json,
  }));

  res.status(202).json({ id: suggestionId, status: 'pending' });
});

suggestionsRouter.get('/:id', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    `SELECT s.* FROM suggestions s
     JOIN canvases c ON s.canvas_id = c.id
     JOIN projects p ON c.project_id = p.id
     WHERE s.id = $1 AND p.owner_id = $2`,
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Suggestion not found' });
    return;
  }
  res.json(result.rows[0]);
});

suggestionsRouter.put('/:id/status', async (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  if (!['accepted', 'dismissed'].includes(status)) {
    res.status(400).json({ error: 'Status must be accepted or dismissed' });
    return;
  }

  const result = await pool.query(
    `UPDATE suggestions s SET status = $1
     FROM canvases c, projects p
     WHERE s.id = $2 AND s.canvas_id = c.id AND c.project_id = p.id AND p.owner_id = $3
     RETURNING s.*`,
    [status, req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Suggestion not found' });
    return;
  }
  res.json(result.rows[0]);
});
