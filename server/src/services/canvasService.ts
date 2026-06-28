import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';

export interface Block {
  id: string;
  type: string;
  position: { x: number; y: number };
  config: Record<string, any>;
  code: string;
}

export interface Connection {
  id: string;
  sourceBlockId: string;
  sourcePort: string;
  targetBlockId: string;
  targetPort: string;
}

export interface Graph {
  blocks: Record<string, Block>;
  connections: Record<string, Connection>;
}

export function compileGraph(graph: Graph): string {
  const blocks = Object.values(graph.blocks);
  const connections = Object.values(graph.connections);

  const sortedBlocks = topologicalSort(blocks, connections);
  const codeParts: string[] = [];

  for (const blockId of sortedBlocks) {
    const block = graph.blocks[blockId];
    if (!block) continue;

    const incomingConns = connections.filter(c => c.targetBlockId === blockId);
    const inputVars = incomingConns.map(c => {
      const sourceBlock = graph.blocks[c.sourceBlockId];
      return sourceBlock ? `result_${sourceBlock.id.replace(/-/g, '_')}` : 'null';
    });

    const code = block.code || '// No code defined';
    const wrappedCode = `
// Block: ${block.type} (${block.id})
const result_${block.id.replace(/-/g, '_')} = (() => {
  const inputs = [${inputVars.join(', ')}];
  ${code}
})();
`;
    codeParts.push(wrappedCode);
  }

  return codeParts.join('\n');
}

function topologicalSort(blocks: Block[], connections: Connection[]): string[] {
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  blocks.forEach(b => {
    adj.set(b.id, []);
    inDegree.set(b.id, 0);
  });

  connections.forEach(c => {
    const deps = adj.get(c.targetBlockId);
    if (deps) {
      deps.push(c.sourceBlockId);
    }
    inDegree.set(c.targetBlockId, (inDegree.get(c.targetBlockId) || 0) + 1);
  });

  const queue: string[] = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  const sorted: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    sorted.push(id);
    const deps = adj.get(id) || [];
    deps.forEach(depId => {
      const deg = inDegree.get(depId) || 0;
      inDegree.set(depId, deg - 1);
      if (deg - 1 === 0) queue.push(depId);
    });
  }

  return sorted;
}

export function executeGraphInSandbox(graph: Graph): { output: string; error: string | null } {
  try {
    const code = compileGraph(graph);
    const capturedOutput: string[] = [];
    const fakeConsole = {
      log: (...args: any[]) => capturedOutput.push(args.map(String).join(' ')),
      error: (...args: any[]) => capturedOutput.push('ERROR: ' + args.map(String).join(' ')),
      warn: (...args: any[]) => capturedOutput.push('WARN: ' + args.map(String).join(' ')),
    };

    const fn = new Function('console', code);
    fn(fakeConsole);

    return { output: capturedOutput.join('\n'), error: null };
  } catch (err) {
    return { output: '', error: (err as Error).message };
  }
}
