import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { useCanvasStore } from '../store/canvasStore';
import { useCollaborationStore } from '../store/collaborationStore';

export function useSocket(canvasId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const token = useAuthStore((s) => s.token);
  const setGraph = useCanvasStore((s) => s.setGraph);
  const { setConnected, setUsers, addUser, removeUser, updateCursor } = useCollaborationStore();

  useEffect(() => {
    if (!token || !canvasId) return;

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('canvas:join', { canvasId });
    });

    socket.on('canvas:state', ({ graph }) => {
      if (graph) setGraph(graph);
    });

    socket.on('canvas:presence', (data) => {
      if (data.left) {
        removeUser(data.userId);
      } else if (Array.isArray(data)) {
        setUsers(data);
      } else {
        addUser(data);
      }
    });

    socket.on('canvas:update', ({ operations, userId }) => {
      const store = useCanvasStore.getState();
      if (operations && operations.length > 0) {
        operations.forEach((op: any) => {
          if (op.type === 'move' && op.blockId) {
            store.moveBlock(op.blockId, op.position);
          }
        });
      }
    });

    socket.on('canvas:cursor', ({ userId, cursor }) => {
      updateCursor(userId, cursor);
    });

    socket.on('canvas:saved', () => {
      // Canvas saved by another user
    });

    socket.on('canvas:error', ({ message }) => {
      console.error('Socket error:', message);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    return () => {
      socket.emit('canvas:leave');
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [token, canvasId]);

  const emitUpdate = useCallback((operations: any[]) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('canvas:update', { operations });
    }
  }, []);

  const emitCursor = useCallback((cursor: { x: number; y: number }) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('canvas:cursor', { cursor });
    }
  }, []);

  const emitSave = useCallback((graphJson: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('canvas:save', { graphJson });
    }
  }, []);

  return { emitUpdate, emitCursor, emitSave };
}
