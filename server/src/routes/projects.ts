import { Router, Response } from 'express';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { z } from 'zod';

export const projectsRouter = Router();
projectsRouter.use(authenticateToken);

const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  gitRepoUrl: z.string().url().optional().or(z.literal('')),
});

projectsRouter.get('/', async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  const result = await pool.query(
    'SELECT id, name, description, owner_id, git_repo_url, default_branch, created_at FROM projects WHERE owner_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
    [req.userId, limit, offset]
  );

  const countResult = await pool.query('SELECT COUNT(*) FROM projects WHERE owner_id = $1', [req.userId]);

  res.json({
    projects: result.rows,
    total: parseInt(countResult.rows[0].count, 10),
    page,
    limit,
  });
});

projectsRouter.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, gitRepoUrl } = createProjectSchema.parse(req.body);
    const id = generateId();

    await pool.query(
      'INSERT INTO projects (id, name, description, owner_id, git_repo_url) VALUES ($1, $2, $3, $4, $5)',
      [id, name, description || '', req.userId, gitRepoUrl || null]
    );

    const canvasId = generateId();
    await pool.query(
      'INSERT INTO canvases (id, project_id, branch, version, graph_json) VALUES ($1, $2, $3, $4, $5)',
      [canvasId, id, 'main', 1, JSON.stringify({ blocks: {}, connections: {} })]
    );

    const result = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
      return;
    }
    throw err;
  }
});

projectsRouter.get('/:id', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    'SELECT p.*, u.name as owner_name, u.email as owner_email FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = $1 AND p.owner_id = $2',
    [req.params.id, req.userId]
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  res.json(result.rows[0]);
});

projectsRouter.put('/:id', async (req: AuthRequest, res: Response) => {
  const { name, description, gitRepoUrl } = req.body;

  const result = await pool.query(
    'UPDATE projects SET name = COALESCE($1, name), description = COALESCE($2, description), git_repo_url = COALESCE($3, git_repo_url) WHERE id = $4 AND owner_id = $5 RETURNING *',
    [name, description, gitRepoUrl, req.params.id, req.userId]
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  res.json(result.rows[0]);
});

projectsRouter.delete('/:id', async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    'DELETE FROM projects WHERE id = $1 AND owner_id = $2 RETURNING id',
    [req.params.id, req.userId]
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  res.json({ success: true });
});

projectsRouter.get('/:id/canvas', async (req: AuthRequest, res: Response) => {
  const branch = (req.query.branch as string) || 'main';

  const result = await pool.query(
    'SELECT c.* FROM canvases c JOIN projects p ON c.project_id = p.id WHERE p.id = $1 AND p.owner_id = $2 AND c.branch = $3 ORDER BY c.version DESC LIMIT 1',
    [req.params.id, req.userId, branch]
  );

  if (result.rows.length === 0) {
    const canvasId = generateId();
    await pool.query(
      'INSERT INTO canvases (id, project_id, branch, version, graph_json) VALUES ($1, $2, $3, $4, $5)',
      [canvasId, req.params.id, branch, 1, JSON.stringify({ blocks: {}, connections: {} })]
    );
    res.json({ id: canvasId, project_id: req.params.id, branch, version: 1, graph_json: { blocks: {}, connections: {} } });
    return;
  }

  res.json(result.rows[0]);
});

projectsRouter.post('/:id/canvas', async (req: AuthRequest, res: Response) => {
  const { graph_json, branch } = req.body;
  const targetBranch = branch || 'main';

  const projectCheck = await pool.query(
    'SELECT id FROM projects WHERE id = $1 AND owner_id = $2',
    [req.params.id, req.userId]
  );
  if (projectCheck.rows.length === 0) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  const currentResult = await pool.query(
    'SELECT version FROM canvases WHERE project_id = $1 AND branch = $2 ORDER BY version DESC LIMIT 1',
    [req.params.id, targetBranch]
  );

  const newVersion = (currentResult.rows[0]?.version || 0) + 1;
  const canvasId = generateId();

  await pool.query(
    'INSERT INTO canvases (id, project_id, branch, version, graph_json) VALUES ($1, $2, $3, $4, $5)',
    [canvasId, req.params.id, targetBranch, newVersion, JSON.stringify(graph_json)]
  );

  const result = await pool.query('SELECT * FROM canvases WHERE id = $1', [canvasId]);
  res.json(result.rows[0]);
});
