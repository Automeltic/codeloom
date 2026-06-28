import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app';

describe('Auth API', () => {
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    name: 'Test User',
    password: 'testpassword123',
  };
  let token: string;

  it('POST /api/auth/register - creates a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('id');
    expect(res.body.user.email).toBe(testUser.email);
    token = res.body.token;
  });

  it('POST /api/auth/login - authenticates user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  it('POST /api/auth/login - rejects invalid password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });
});

describe('Projects API', () => {
  let token: string;
  let projectId: string;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: `proj-test-${Date.now()}@example.com`,
        name: 'Project Test',
        password: 'testpassword123',
      });
    token = res.body.token;
  });

  it('POST /api/projects - creates a project', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Project', description: 'A test project' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe('Test Project');
    projectId = res.body.id;
  });

  it('GET /api/projects - lists user projects', async () => {
    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('projects');
    expect(Array.isArray(res.body.projects)).toBe(true);
  });

  it('GET /api/projects/:id - gets project details', async () => {
    const res = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(projectId);
  });

  it('PUT /api/projects/:id - updates project', async () => {
    const res = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Project' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Updated Project');
  });

  it('GET /api/projects/:id/canvas - gets canvas', async () => {
    const res = await request(app)
      .get(`/api/projects/${projectId}/canvas`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('graph_json');
  });

  it('POST /api/projects/:id/canvas - saves canvas', async () => {
    const res = await request(app)
      .post(`/api/projects/${projectId}/canvas`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        graph_json: { blocks: {}, connections: {} },
        branch: 'main',
      });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('version');
  });

  it('DELETE /api/projects/:id - deletes project', async () => {
    const res = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Canvas Service', () => {
  it('compiles a simple graph', () => {
    const { compileGraph } = require('../src/services/canvasService');
    const graph = {
      blocks: {
        'b1': { id: 'b1', type: 'function', position: { x: 0, y: 0 }, config: {}, code: 'console.log("hello"); return 42;' },
      },
      connections: {},
    };
    const code = compileGraph(graph);
    expect(code).toContain('console.log');
    expect(code).toContain('result_b1');
  });

  it('executes graph in sandbox', () => {
    const { executeGraphInSandbox } = require('../src/services/canvasService');
    const graph = {
      blocks: {
        'b1': { id: 'b1', type: 'function', position: { x: 0, y: 0 }, config: {}, code: 'console.log("test output"); return 42;' },
      },
      connections: {},
    };
    const result = executeGraphInSandbox(graph);
    expect(result.error).toBeNull();
    expect(result.output).toContain('test output');
  });
});
