import { v4 as uuidv4 } from 'uuid';

export function generateId(): string {
  return uuidv4();
}

export function sanitizeGraph(graph: any): any {
  if (!graph) return { blocks: {}, connections: {} };
  return {
    blocks: graph.blocks || {},
    connections: graph.connections || {},
  };
}

export function calculateGraphHash(graph: any): string {
  const str = JSON.stringify(sanitizeGraph(graph));
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(16);
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
