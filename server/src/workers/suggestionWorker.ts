import { getRedisClient } from '../utils/redis';
import { pool } from '../utils/database';

let isRunning = false;

export function startSuggestionWorker(): void {
  if (isRunning) return;
  isRunning = true;

  const processQueue = async () => {
    const redis = getRedisClient();
    while (true) {
      try {
        const data = await redis.brpop('suggestion:queue', 5);
        if (!data) continue;

        const job = JSON.parse(data[1]);
        await processSuggestion(job);
      } catch (err) {
        console.error('Suggestion worker error:', err);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  };

  processQueue();
  console.log('Suggestion worker started');
}

async function processSuggestion(job: { suggestionId: string; canvasId: string; type: string; graph: any }): Promise<void> {
  const { suggestionId, canvasId, type, graph } = job;

  try {
    let payload: any = {};

    switch (type) {
      case 'ordering':
        payload = await generateOrderingSuggestions(graph);
        break;
      case 'dead_code':
        payload = await detectDeadCode(graph);
        break;
      case 'pipeline':
        payload = await generatePipelineConfig(graph);
        break;
    }

    await pool.query(
      'UPDATE suggestions SET payload = $1, status = $2 WHERE id = $3',
      [JSON.stringify(payload), 'completed', suggestionId]
    );

    const redis = getRedisClient();
    await redis.publish('suggestion:completed', JSON.stringify({
      suggestionId,
      canvasId,
      type,
      payload,
    }));
  } catch (err) {
    console.error('Suggestion processing failed:', err);
    await pool.query(
      'UPDATE suggestions SET status = $1 WHERE id = $2',
      ['failed', suggestionId]
    );
  }
}

async function generateOrderingSuggestions(graph: any): Promise<any> {
  const blocks = Object.values(graph.blocks || {}) as any[];
  const connections = Object.values(graph.connections || {}) as any[];

  const dependencyGraph = new Map<string, string[]>();
  blocks.forEach((block: any) => {
    dependencyGraph.set(block.id, []);
  });
  connections.forEach((conn: any) => {
    const deps = dependencyGraph.get(conn.targetBlockId) || [];
    deps.push(conn.sourceBlockId);
    dependencyGraph.set(conn.targetBlockId, deps);
  });

  const sorted: string[] = [];
  const visited = new Set<string>();
  const visit = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);
    const deps = dependencyGraph.get(id) || [];
    deps.forEach(visit);
    sorted.push(id);
  };
  blocks.forEach((b: any) => visit(b.id));

  const suggestions = sorted.map((id, index) => ({
    blockId: id,
    suggestedOrder: index + 1,
    reason: `Block should execute in position ${index + 1} based on dependency analysis`,
  }));

  return { suggestions, type: 'ordering' };
}

async function detectDeadCode(graph: any): Promise<any> {
  const blocks = Object.values(graph.blocks || {}) as any[];
  const connections = Object.values(graph.connections || {}) as any[];

  const connectedBlocks = new Set<string>();
  connections.forEach((conn: any) => {
    connectedBlocks.add(conn.sourceBlockId);
    connectedBlocks.add(conn.targetBlockId);
  });

  const deadBlocks = blocks
    .filter((block: any) => !connectedBlocks.has(block.id))
    .map((block: any) => ({
      blockId: block.id,
      blockType: block.type,
      reason: 'Block is not connected to any other block and has no effect on output',
    }));

  return { deadBlocks, type: 'dead_code' };
}

async function generatePipelineConfig(graph: any): Promise<any> {
  const blocks = Object.values(graph.blocks || {}) as any[];
  const connections = Object.values(graph.connections || {}) as any[];

  const stages = blocks.map((block: any) => ({
    name: block.type,
    action: block.config?.action || 'build',
    image: block.config?.image || 'node:20',
    script: block.code || 'echo "No code defined"',
  }));

  const yaml = `name: CodeLoom Pipeline
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
${stages.map((s, i) => `      - name: Stage ${i + 1} - ${s.name}
        run: ${s.script}`).join('\n')}
`;

  return { pipeline: { stages, yaml }, type: 'pipeline' };
}
