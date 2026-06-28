import { pool } from '../utils/database';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

async function seed(): Promise<void> {
  try {
    const userId = uuidv4();
    const hashedPassword = await bcrypt.hash('password123', 12);

    await pool.query(
      'INSERT INTO users (id, email, name, password_hash, auth_provider) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
      [userId, 'demo@codeloom.dev', 'Demo User', hashedPassword, 'email']
    );

    const projectId = uuidv4();
    await pool.query(
      'INSERT INTO projects (id, name, description, owner_id) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING',
      [projectId, 'My First Project', 'A demo project to explore CodeLoom', userId]
    );

    const canvasId = uuidv4();
    const sampleGraph = {
      blocks: {
        [uuidv4()]: {
          id: uuidv4(),
          type: 'function',
          position: { x: 100, y: 100 },
          config: { name: 'helloWorld', language: 'javascript' },
          code: 'console.log("Hello from CodeLoom!");\nreturn "Hello, World!";',
        },
        [uuidv4()]: {
          id: uuidv4(),
          type: 'function',
          position: { x: 400, y: 100 },
          config: { name: 'processResult', language: 'javascript' },
          code: 'const result = inputs[0] || "No input";\nconsole.log("Processed:", result);\nreturn result.toUpperCase();',
        },
      },
      connections: {},
    };

    await pool.query(
      'INSERT INTO canvases (id, project_id, branch, version, graph_json) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
      [canvasId, projectId, 'main', 1, JSON.stringify(sampleGraph)]
    );

    console.log('Seed completed successfully');
    console.log('Demo credentials: demo@codeloom.dev / password123');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
