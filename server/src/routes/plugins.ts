import { Router, Response } from 'express';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { z } from 'zod';

export const pluginsRouter = Router();
pluginsRouter.use(authenticateToken);

const registerPluginSchema = z.object({
  name: z.string().min(1).max(255),
  version: z.string().min(1).max(50),
  author: z.string().optional(),
  manifest: z.object({}).passthrough(),
  packageUrl: z.string().url().optional().or(z.literal('')),
});

pluginsRouter.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, version, author, manifest, packageUrl } = registerPluginSchema.parse(req.body);
    const id = generateId();

    await pool.query(
      'INSERT INTO plugins (id, name, version, author, manifest, package_url) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, name, version, author || null, JSON.stringify(manifest), packageUrl || null]
    );

    const result = await pool.query('SELECT * FROM plugins WHERE id = $1', [id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
      return;
    }
    throw err;
  }
});

pluginsRouter.get('/', async (req: AuthRequest, res: Response) => {
  const result = await pool.query('SELECT * FROM plugins ORDER BY name ASC');
  res.json(result.rows);
});

pluginsRouter.get('/:id', async (req: AuthRequest, res: Response) => {
  const result = await pool.query('SELECT * FROM plugins WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Plugin not found' });
    return;
  }
  res.json(result.rows[0]);
});

pluginsRouter.delete('/:id', async (req: AuthRequest, res: Response) => {
  const result = await pool.query('DELETE FROM plugins WHERE id = $1 RETURNING id', [req.params.id]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Plugin not found' });
    return;
  }
  res.json({ success: true });
});
