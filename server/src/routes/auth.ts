import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';
import { generateToken, AuthRequest } from '../middleware/auth';
import { z } from 'zod';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(255),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

authRouter.post('/register', async (req: AuthRequest, res: Response) => {
  try {
    const { email, name, password } = registerSchema.parse(req.body);

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const id = generateId();

    await pool.query(
      'INSERT INTO users (id, email, name, password_hash, auth_provider) VALUES ($1, $2, $3, $4, $5)',
      [id, email, name, hashedPassword, 'email']
    );

    const token = generateToken(id, email);
    res.status(201).json({
      token,
      user: { id, email, name, authProvider: 'email' },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
      return;
    }
    throw err;
  }
});

authRouter.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const result = await pool.query(
      'SELECT id, email, name, password_hash, auth_provider, avatar_url FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = generateToken(user.id, user.email);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        authProvider: user.auth_provider,
        avatarUrl: user.avatar_url,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
      return;
    }
    throw err;
  }
});

authRouter.post('/oauth', async (req: AuthRequest, res: Response) => {
  const { provider, code } = req.body;
  if (!provider || !code) {
    res.status(400).json({ error: 'Provider and code required' });
    return;
  }

  try {
    let email: string;
    let name: string;
    let avatarUrl: string | null = null;

    if (provider === 'github') {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });
      const tokenData: any = await tokenRes.json();
      const userRes = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userData: any = await userRes.json();
      email = userData.email || `${userData.login}@github.oauth`;
      name = userData.name || userData.login;
      avatarUrl = userData.avatar_url;
    } else if (provider === 'google') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          code,
          redirect_uri: process.env.GOOGLE_REDIRECT_URI,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData: any = await tokenRes.json();
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userData: any = await userRes.json();
      email = userData.email;
      name = userData.name;
      avatarUrl = userData.picture;
    } else if (provider === 'gitlab') {
      const tokenRes = await fetch('https://gitlab.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: process.env.GITLAB_CLIENT_ID,
          client_secret: process.env.GITLAB_CLIENT_SECRET,
          code,
          redirect_uri: process.env.GITLAB_REDIRECT_URI,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData: any = await tokenRes.json();
      const userRes = await fetch('https://gitlab.com/api/v4/user', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userData: any = await userRes.json();
      email = userData.email;
      name = userData.name || userData.username;
      avatarUrl = userData.avatar_url;
    } else {
      res.status(400).json({ error: 'Unsupported provider' });
      return;
    }

    const existing = await pool.query('SELECT id, email, name FROM users WHERE email = $1', [email]);
    let userId: string;
    if (existing.rows.length > 0) {
      userId = existing.rows[0].id;
      name = existing.rows[0].name;
    } else {
      userId = generateId();
      await pool.query(
        'INSERT INTO users (id, email, name, auth_provider, avatar_url) VALUES ($1, $2, $3, $4, $5)',
        [userId, email, name, provider, avatarUrl]
      );
    }

    const token = generateToken(userId, email);
    res.json({
      token,
      user: { id: userId, email, name, authProvider: provider, avatarUrl },
    });
  } catch (err) {
    console.error('OAuth error:', err);
    res.status(500).json({ error: 'OAuth authentication failed' });
  }
});
