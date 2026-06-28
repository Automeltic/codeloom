import { create } from 'zustand';
import { api } from './authStore';

interface Block {
  id: string;
  type: string;
  position: { x: number; y: number };
  config: Record<string, any>;
  code: string;
}

interface Connection {
  id: string;
  sourceBlockId: string;
  sourcePort: string;
  targetBlockId: string;
  targetPort: string;
}

interface Graph {
  blocks: Record<string, Block>;
  connections: Record<string, Connection>;
}

interface CanvasState {
  currentCanvasId: string | null;
  graph: Graph;
  selectedBlockId: string | null;
  undoStack: Graph[];
  redoStack: Graph[];
  isDirty: boolean;
  isPreviewOpen: boolean;
  previewOutput: string;
  previewError: string | null;

  setCanvasId: (id: string) => void;
  setGraph: (graph: Graph) => void;
  addBlock: (block: Block) => void;
  updateBlock: (id: string, updates: Partial<Block>) => void;
  removeBlock: (id: string) => void;
  moveBlock: (id: string, position: { x: number; y: number }) => void;
  addConnection: (connection: Connection) => void;
  removeConnection: (id: string) => void;
  selectBlock: (id: string | null) => void;
  undo: () => void;
  redo: () => void;
  saveCanvas: (projectId: string) => Promise<void>;
  loadCanvas: (projectId: string, branch?: string) => Promise<void>;
  setPreviewOpen: (open: boolean) => void;
  setPreviewOutput: (output: string, error: string | null) => void;
  reset: () => void;
}

const emptyGraph: Graph = { blocks: {}, connections: {} };

export const useCanvasStore = create<CanvasState>()((set, get) => ({
  currentCanvasId: null,
  graph: emptyGraph,
  selectedBlockId: null,
  undoStack: [],
  redoStack: [],
  isDirty: false,
  isPreviewOpen: false,
  previewOutput: '',
  previewError: null,

  setCanvasId: (id) => set({ currentCanvasId: id }),

  setGraph: (graph) => set({ graph, isDirty: true }),

  addBlock: (block) => {
    const state = get();
    const newGraph = {
      blocks: { ...state.graph.blocks, [block.id]: block },
      connections: { ...state.graph.connections },
    };
    set({
      graph: newGraph,
      undoStack: [...state.undoStack.slice(-50), state.graph],
      redoStack: [],
      isDirty: true,
    });
  },

  updateBlock: (id, updates) => {
    const state = get();
    const block = state.graph.blocks[id];
    if (!block) return;
    const newGraph = {
      blocks: {
        ...state.graph.blocks,
        [id]: { ...block, ...updates, position: updates.position || block.position },
      },
      connections: { ...state.graph.connections },
    };
    set({
      graph: newGraph,
      undoStack: [...state.undoStack.slice(-50), state.graph],
      redoStack: [],
      isDirty: true,
    });
  },

  removeBlock: (id) => {
    const state = get();
    const { [id]: _, ...remainingBlocks } = state.graph.blocks;
    const remainingConnections: Record<string, Connection> = {};
    Object.entries(state.graph.connections).forEach(([connId, conn]) => {
      if (conn.sourceBlockId !== id && conn.targetBlockId !== id) {
        remainingConnections[connId] = conn;
      }
    });
    const newGraph = { blocks: remainingBlocks, connections: remainingConnections };
    set({
      graph: newGraph,
      undoStack: [...state.undoStack.slice(-50), state.graph],
      redoStack: [],
      selectedBlockId: state.selectedBlockId === id ? null : state.selectedBlockId,
      isDirty: true,
    });
  },

  moveBlock: (id, position) => {
    const state = get();
    const block = state.graph.blocks[id];
    if (!block) return;
    set({
      graph: {
        blocks: { ...state.graph.blocks, [id]: { ...block, position } },
        connections: { ...state.graph.connections },
      },
      isDirty: true,
    });
  },

  addConnection: (connection) => {
    const state = get();
    const newGraph = {
      blocks: { ...state.graph.blocks },
      connections: { ...state.graph.connections, [connection.id]: connection },
    };
    set({
      graph: newGraph,
      undoStack: [...state.undoStack.slice(-50), state.graph],
      redoStack: [],
      isDirty: true,
    });
  },

  removeConnection: (id) => {
    const state = get();
    const { [id]: _, ...remainingConnections } = state.graph.connections;
    const newGraph = { blocks: { ...state.graph.blocks }, connections: remainingConnections };
    set({
      graph: newGraph,
      undoStack: [...state.undoStack.slice(-50), state.graph],
      redoStack: [],
      isDirty: true,
    });
  },

  selectBlock: (id) => set({ selectedBlockId: id }),

  undo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const previous = state.undoStack[state.undoStack.length - 1];
    set({
      graph: previous,
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, state.graph],
      isDirty: true,
    });
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;
    const next = state.redoStack[state.redoStack.length - 1];
    set({
      graph: next,
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack, state.graph],
      isDirty: true,
    });
  },

  saveCanvas: async (projectId) => {
    const state = get();
    if (!state.currentCanvasId) return;
    try {
      await api.post(`/projects/${projectId}/canvas`, {
        graph_json: state.graph,
        branch: 'main',
      });
      set({ isDirty: false });
    } catch (err) {
      console.error('Failed to save canvas:', err);
      throw err;
    }
  },

  loadCanvas: async (projectId, branch = 'main') => {
    try {
      const { data } = await api.get(`/projects/${projectId}/canvas?branch=${branch}`);
      set({
        currentCanvasId: data.id,
        graph: data.graph_json || emptyGraph,
        isDirty: false,
        undoStack: [],
        redoStack: [],
      });
    } catch (err) {
      console.error('Failed to load canvas:', err);
      set({ graph: emptyGraph });
    }
  },

  setPreviewOpen: (open) => set({ isPreviewOpen: open }),

  setPreviewOutput: (output, error) => set({ previewOutput: output, previewError: error }),

  reset: () => set({
    currentCanvasId: null,
    graph: emptyGraph,
    selectedBlockId: null,
    undoStack: [],
    redoStack: [],
    isDirty: false,
    isPreviewOpen: false,
    previewOutput: '',
    previewError: null,
  }),
}));
