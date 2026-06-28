import { Router, Response } from 'express';
import { pool } from '../utils/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

export const canvasRouter = Router();
canvasRouter.use(authenticateToken);

canvasRouter.get('/:id', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    'SELECT c.* FROM canvases c JOIN projects p ON c.project_id = p.id WHERE c.id = $1 AND p.owner_id = $2',
    [req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Canvas not found' });
    return;
  }
  res.json(result.rows[0]);
});

canvasRouter.put('/:id', async (req: AuthRequest, res: Response) => {
  const { graph_json } = req.body;
  const result = await pool.query(
    'UPDATE canvases SET graph_json = $1, version = version + 1 WHERE id = $2 AND project_id IN (SELECT id FROM projects WHERE owner_id = $3) RETURNING *',
    [JSON.stringify(graph_json), req.params.id, req.userId]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Canvas not found' });
    return;
  }
  res.json(result.rows[0]);
});

canvasRouter.get('/:id/blocks', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    'SELECT b.* FROM blocks b JOIN canvases c ON b.canvas_id = c.id JOIN projects p ON c.project_id = p.id WHERE c.id = $1 AND p.owner_id = $2',
    [req.params.id, req.userId]
  );
  res.json(result.rows);
});

canvasRouter.get('/:id/connections', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    'SELECT cn.* FROM connections cn JOIN canvases c ON cn.canvas_id = c.id JOIN projects p ON c.project_id = p.id WHERE c.id = $1 AND p.owner_id = $2',
    [req.params.id, req.userId]
  );
  res.json(result.rows);
});
