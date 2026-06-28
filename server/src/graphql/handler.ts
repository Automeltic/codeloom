import { buildSchema } from 'graphql';
import { createHandler } from 'graphql-http/lib/use/express';
import { pool } from '../utils/database';
import { generateId } from '../utils/helpers';

const schema = buildSchema(`
  type Query {
    project(id: ID!): Project
    canvas(projectId: ID!, branch: String): Canvas
    suggestions(canvasId: ID!, status: String): [Suggestion]
  }

  type Mutation {
    createProject(input: CreateProjectInput!): Project
    saveCanvas(input: SaveCanvasInput!): Canvas
    createSnapshot(canvasId: ID!): Snapshot
    requestSuggestion(canvasId: ID!, type: String!): Suggestion
  }

  input CreateProjectInput {
    name: String!
    description: String
    gitRepoUrl: String
  }

  input SaveCanvasInput {
    projectId: ID!
    graphJson: JSON!
    branch: String
  }

  scalar JSON

  type Project {
    id: ID!
    name: String!
    description: String
    owner: User
    gitRepoUrl: String
    defaultBranch: String
    canvases: [Canvas]
  }

  type User {
    id: ID!
    name: String!
    email: String!
  }

  type Canvas {
    id: ID!
    project: Project
    branch: String!
    version: Int!
    graphJson: JSON
    blocks: [Block]
    connections: [Connection]
    snapshots: [Snapshot]
    suggestions: [Suggestion]
  }

  type Block {
    id: ID!
    type: String!
    position: Position!
    config: JSON
    code: String
  }

  type Position {
    x: Float!
    y: Float!
  }

  type Connection {
    id: ID!
    sourceBlock: Block!
    sourcePort: String!
    targetBlock: Block!
    targetPort: String!
  }

  type Snapshot {
    id: ID!
    canvasId: ID!
    userId: ID!
    diffJson: JSON!
    createdAt: String!
  }

  type Suggestion {
    id: ID!
    canvasId: ID!
    type: String!
    payload: JSON!
    status: String!
    createdAt: String!
  }
`);

const root = {
  project: async ({ id }: { id: string }) => {
    const result = await pool.query(
      'SELECT p.*, u.name as owner_name, u.email as owner_email FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = $1',
      [id]
    );
    if (result.rows.length === 0) return null;
    const p = result.rows[0];
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      owner: { id: p.owner_id, name: p.owner_name, email: p.owner_email },
      gitRepoUrl: p.git_repo_url,
      defaultBranch: p.default_branch,
    };
  },

  canvas: async ({ projectId, branch }: { projectId: string; branch?: string }) => {
    const result = await pool.query(
      'SELECT * FROM canvases WHERE project_id = $1 AND branch = $2 ORDER BY version DESC LIMIT 1',
      [projectId, branch || 'main']
    );
    if (result.rows.length === 0) return null;
    const c = result.rows[0];
    return {
      id: c.id,
      branch: c.branch,
      version: c.version,
      graphJson: c.graph_json,
    };
  },

  suggestions: async ({ canvasId, status }: { canvasId: string; status?: string }) => {
    let query = 'SELECT * FROM suggestions WHERE canvas_id = $1';
    const params: any[] = [canvasId];
    if (status) {
      query += ' AND status = $2';
      params.push(status);
    }
    query += ' ORDER BY created_at DESC';
    const result = await pool.query(query, params);
    return result.rows;
  },

  createProject: async ({ input }: { input: any }) => {
    const id = generateId();
    await pool.query(
      'INSERT INTO projects (id, name, description, owner_id, git_repo_url) VALUES ($1, $2, $3, $4, $5)',
      [id, input.name, input.description || '', 'system', input.gitRepoUrl || null]
    );
    const result = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
    return result.rows[0];
  },

  saveCanvas: async ({ input }: { input: any }) => {
    const current = await pool.query(
      'SELECT version FROM canvases WHERE project_id = $1 AND branch = $2 ORDER BY version DESC LIMIT 1',
      [input.projectId, input.branch || 'main']
    );
    const newVersion = (current.rows[0]?.version || 0) + 1;
    const id = generateId();
    await pool.query(
      'INSERT INTO canvases (id, project_id, branch, version, graph_json) VALUES ($1, $2, $3, $4, $5)',
      [id, input.projectId, input.branch || 'main', newVersion, JSON.stringify(input.graphJson)]
    );
    return { id, branch: input.branch || 'main', version: newVersion, graphJson: input.graphJson };
  },

  createSnapshot: async ({ canvasId }: { canvasId: string }) => {
    const canvas = await pool.query('SELECT graph_json FROM canvases WHERE id = $1', [canvasId]);
    if (canvas.rows.length === 0) throw new Error('Canvas not found');
    const id = generateId();
    await pool.query(
      'INSERT INTO snapshots (id, canvas_id, user_id, diff_json) VALUES ($1, $2, $3, $4)',
      [id, canvasId, 'system', JSON.stringify({ graph: canvas.rows[0].graph_json })]
    );
    return { id, canvasId, userId: 'system', diffJson: { graph: canvas.rows[0].graph_json } };
  },

  requestSuggestion: async ({ canvasId, type }: { canvasId: string; type: string }) => {
    const id = generateId();
    await pool.query(
      'INSERT INTO suggestions (id, canvas_id, type, payload, status) VALUES ($1, $2, $3, $4, $5)',
      [id, canvasId, type, JSON.stringify({}), 'pending']
    );
    return { id, canvasId, type, payload: {}, status: 'pending' };
  },
};

export const graphqlHandler = createHandler({ schema, rootValue: root });
