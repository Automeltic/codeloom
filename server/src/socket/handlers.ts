import { Server, Socket } from 'socket.io';
import { pool } from '../utils/database';
import { getRedisClient } from '../utils/redis';
import * as Y from 'yjs';

interface CanvasRoom {
  doc: Y.Doc;
  users: Map<string, { userId: string; userName: string; cursor: any }>;
}

const rooms = new Map<string, CanvasRoom>();

export function setupSocketHandlers(io: Server): void {
  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId;
    const userEmail = socket.data.userEmail;

    socket.on('canvas:join', async ({ canvasId }: { canvasId: string }) => {
      socket.join(`canvas:${canvasId}`);
      socket.data.canvasId = canvasId;

      if (!rooms.has(canvasId)) {
        rooms.set(canvasId, {
          doc: new Y.Doc(),
          users: new Map(),
        });
      }

      const room = rooms.get(canvasId)!;
      room.users.set(socket.id, { userId, userName: userEmail, cursor: null });

      try {
        const result = await pool.query(
          'SELECT graph_json FROM canvases WHERE id = $1',
          [canvasId]
        );
        if (result.rows.length > 0) {
          const graphJson = result.rows[0].graph_json;
          const yMap = room.doc.getMap('graph');
          yMap.set('data', JSON.stringify(graphJson));
        }
      } catch (err) {
        console.error('Error loading canvas state:', err);
      }

      socket.emit('canvas:state', {
        graph: JSON.parse(room.doc.getMap('graph').get('data') as string || '{}'),
      });

      const presenceList = Array.from(room.users.values()).map(u => ({
        userId: u.userId,
        userName: u.userName,
        cursor: u.cursor,
      }));
      socket.emit('canvas:presence', presenceList);
      socket.to(`canvas:${canvasId}`).emit('canvas:presence', {
        userId,
        userName: userEmail,
        cursor: null,
      });
    });

    socket.on('canvas:update', ({ operations }: { operations: any[] }) => {
      const canvasId = socket.data.canvasId;
      if (!canvasId) return;

      socket.to(`canvas:${canvasId}`).emit('canvas:update', {
        operations,
        userId,
      });
    });

    socket.on('canvas:cursor', ({ cursor }: { cursor: { x: number; y: number } }) => {
      const canvasId = socket.data.canvasId;
      if (!canvasId) return;

      const room = rooms.get(canvasId);
      if (room) {
        const user = room.users.get(socket.id);
        if (user) {
          user.cursor = cursor;
        }
      }

      socket.to(`canvas:${canvasId}`).emit('canvas:cursor', {
        userId,
        cursor,
      });
    });

    socket.on('canvas:save', async ({ graphJson }: { graphJson: any }) => {
      const canvasId = socket.data.canvasId;
      if (!canvasId) return;

      try {
        await pool.query(
          'UPDATE canvases SET graph_json = $1, version = version + 1 WHERE id = $2',
          [JSON.stringify(graphJson), canvasId]
        );

        const room = rooms.get(canvasId);
        if (room) {
          const yMap = room.doc.getMap('graph');
          yMap.set('data', JSON.stringify(graphJson));
        }

        socket.to(`canvas:${canvasId}`).emit('canvas:saved', {
          userId,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        console.error('Error saving canvas:', err);
        socket.emit('canvas:error', { message: 'Failed to save canvas' });
      }
    });

    socket.on('canvas:leave', () => {
      const canvasId = socket.data.canvasId;
      if (canvasId) {
        const room = rooms.get(canvasId);
        if (room) {
          room.users.delete(socket.id);
          if (room.users.size === 0) {
            rooms.delete(canvasId);
          }
        }
        socket.to(`canvas:${canvasId}`).emit('canvas:presence', {
          userId,
          left: true,
        });
        socket.leave(`canvas:${canvasId}`);
      }
    });

    socket.on('disconnect', () => {
      const canvasId = socket.data.canvasId;
      if (canvasId) {
        const room = rooms.get(canvasId);
        if (room) {
          room.users.delete(socket.id);
          if (room.users.size === 0) {
            rooms.delete(canvasId);
          }
        }
        socket.to(`canvas:${canvasId}`).emit('canvas:presence', {
          userId,
          left: true,
        });
      }
    });
  });
}
