import { getRedisClient } from '../utils/redis';
import { pool } from '../utils/database';
import { execSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

let isRunning = false;

export function startGitWorker(): void {
  if (isRunning) return;
  isRunning = true;

  const processQueue = async () => {
    const redis = getRedisClient();
    while (true) {
      try {
        const data = await redis.brpop('git:queue', 5);
        if (!data) continue;

        const job = JSON.parse(data[1]);
        await processGitOperation(job);
      } catch (err) {
        console.error('Git worker error:', err);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  };

  processQueue();
  console.log('Git worker started');
}

async function processGitOperation(job: { projectId: string; operation: string; payload: any }): Promise<void> {
  const { projectId, operation, payload } = job;

  const projectResult = await pool.query('SELECT * FROM projects WHERE id = $1', [projectId]);
  if (projectResult.rows.length === 0) return;

  const project = projectResult.rows[0];
  const repoDir = join('/tmp', 'codeloom', projectId);

  try {
    switch (operation) {
      case 'clone':
        if (!existsSync(repoDir)) {
          mkdirSync(repoDir, { recursive: true });
          execSync(`git clone ${project.git_repo_url} .`, { cwd: repoDir, stdio: 'pipe' });
        }
        break;

      case 'commit':
        if (!existsSync(repoDir)) {
          mkdirSync(repoDir, { recursive: true });
          execSync(`git init`, { cwd: repoDir, stdio: 'pipe' });
          execSync(`git checkout -b ${project.default_branch || 'main'}`, { cwd: repoDir, stdio: 'pipe' });
        }

        const canvasResult = await pool.query(
          'SELECT graph_json FROM canvases WHERE project_id = $1 AND branch = $2 ORDER BY version DESC LIMIT 1',
          [projectId, project.default_branch || 'main']
        );

        if (canvasResult.rows.length > 0) {
          writeFileSync(join(repoDir, 'canvas.json'), JSON.stringify(canvasResult.rows[0].graph_json, null, 2));
          execSync('git add canvas.json', { cwd: repoDir, stdio: 'pipe' });
          execSync(`git commit -m "${payload.message || 'Update canvas state'}"`, {
            cwd: repoDir,
            stdio: 'pipe',
            env: {
              ...process.env,
              GIT_AUTHOR_NAME: 'CodeLoom',
              GIT_AUTHOR_EMAIL: 'noreply@codeloom.dev',
              GIT_COMMITTER_NAME: 'CodeLoom',
              GIT_COMMITTER_EMAIL: 'noreply@codeloom.dev',
            },
          });
        }
        break;

      case 'push':
        if (existsSync(repoDir)) {
          execSync(`git push origin ${project.default_branch || 'main'}`, {
            cwd: repoDir,
            stdio: 'pipe',
          });
        }
        break;

      case 'pull':
        if (existsSync(repoDir)) {
          execSync(`git pull origin ${project.default_branch || 'main'}`, {
            cwd: repoDir,
            stdio: 'pipe',
          });
        }
        break;
    }

    const redis = getRedisClient();
    await redis.publish('git:completed', JSON.stringify({
      projectId,
      operation,
      success: true,
    }));
  } catch (err) {
    console.error(`Git operation ${operation} failed:`, err);
    const redis = getRedisClient();
    await redis.publish('git:completed', JSON.stringify({
      projectId,
      operation,
      success: false,
      error: (err as Error).message,
    }));
  }
}
