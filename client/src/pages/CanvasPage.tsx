import { useCallback, useRef, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
  Connection,
  Node,
  Edge,
  NodeTypes,
  MarkerType,
} from '@reactflow/core';
import { Background } from '@reactflow/background';
import { Controls } from '@reactflow/controls';
import { MiniMap } from '@reactflow/minimap';
import '@reactflow/core/dist/style.css';
import { ArrowLeft, Save, Undo2, Redo2, Eye, EyeOff, Sparkles, GitBranch, History } from 'lucide-react';
import { useCanvasStore } from '../store/canvasStore';
import { useUIStore } from '../store/uiStore';
import { useSocket } from '../hooks/useSocket';
import { api } from '../store/authStore';
import { CustomBlockNode } from '../components/canvas/CustomBlockNode';
import { BlockPalette } from '../components/blocks/BlockPalette';
import { PreviewPanel } from '../components/panels/PreviewPanel';
import { ChatPanel } from '../components/chat/ChatPanel';
import { SnapshotPanel } from '../components/panels/SnapshotPanel';
import { CodeEditor } from '../components/blocks/CodeEditor';
import toast from 'react-hot-toast';

const nodeTypes: NodeTypes = {
  customBlock: CustomBlockNode,
};

export function CanvasPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  const {
    graph,
    selectedBlockId,
    isPreviewOpen,
    isDirty,
    undo,
    redo,
    addBlock,
    updateBlock,
    removeBlock,
    addConnection,
    removeConnection,
    selectBlock,
    saveCanvas,
    loadCanvas,
    setPreviewOpen,
    setPreviewOutput,
    reset,
  } = useCanvasStore();

  const { activePanel, setActivePanel } = useUIStore();
  const { emitUpdate, emitCursor, emitSave } = useSocket(useCanvasStore.getState().currentCanvasId);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    if (projectId) {
      loadCanvas(projectId);
    }
    return () => reset();
  }, [projectId]);

  useEffect(() => {
    const flowNodes: Node[] = Object.values(graph.blocks).map((block) => ({
      id: block.id,
      type: 'customBlock',
      position: block.position,
      data: {
        ...block,
        selected: block.id === selectedBlockId,
        onCodeChange: (code: string) => updateBlock(block.id, { code }),
        onConfigChange: (config: any) => updateBlock(block.id, { config }),
      },
    }));

    const flowEdges: Edge[] = Object.values(graph.connections).map((conn) => ({
      id: conn.id,
      source: conn.sourceBlockId,
      target: conn.targetBlockId,
      sourceHandle: conn.sourcePort,
      targetHandle: conn.targetPort,
      type: 'smoothstep',
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: { stroke: '#818cf8', strokeWidth: 2 },
    }));

    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [graph, selectedBlockId]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;
      const id = `conn-${Date.now()}`;
      addConnection({
        id,
        sourceBlockId: params.source,
        sourcePort: params.sourceHandle || 'output',
        targetBlockId: params.target,
        targetPort: params.targetHandle || 'input',
      });
    },
    [addConnection]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      if (!type || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const id = `block-${Date.now()}`;
      const block = {
        id,
        type,
        position,
        config: getDefaultConfig(type),
        code: getDefaultCode(type),
      };

      addBlock(block);
    },
    [reactFlowInstance, addBlock]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectBlock(node.id);
    },
    [selectBlock]
  );

  const onPaneClick = useCallback(() => {
    selectBlock(null);
  }, [selectBlock]);

  const handleSave = async () => {
    if (!projectId) return;
    try {
      await saveCanvas(projectId);
      emitSave(graph);
      toast.success('Canvas saved');
    } catch {
      toast.error('Failed to save');
    }
  };

  const handlePreview = () => {
    setPreviewOpen(!isPreviewOpen);
    if (!isPreviewOpen) {
      const blocks = Object.values(graph.blocks);
      const connections = Object.values(graph.connections);
      const sortedBlocks = topologicalSort(blocks, connections);
      const codeParts: string[] = [];

      for (const blockId of sortedBlocks) {
        const block = graph.blocks[blockId];
        if (!block) continue;
        const incomingConns = connections.filter((c) => c.targetBlockId === blockId);
        const inputVars = incomingConns.map((c) => {
          const sourceBlock = graph.blocks[c.sourceBlockId];
          return sourceBlock ? `result_${sourceBlock.id.replace(/-/g, '_')}` : 'null';
        });
        const code = block.code || '// No code';
        const wrapped = `
(function() {
  const inputs = [${inputVars.join(', ')}];
  ${code}
})();
`;
        codeParts.push(wrapped);
      }

      const fullCode = codeParts.join('\n');
      try {
        const captured: string[] = [];
        const fakeConsole = {
          log: (...args: any[]) => captured.push(args.map(String).join(' ')),
          error: (...args: any[]) => captured.push('ERROR: ' + args.map(String).join(' ')),
        };
        const fn = new Function('console', fullCode);
        fn(fakeConsole);
        setPreviewOutput(captured.join('\n'), null);
      } catch (err) {
        setPreviewOutput('', (err as Error).message);
      }
    }
  };

  const handleRequestSuggestion = async () => {
    const canvasId = useCanvasStore.getState().currentCanvasId;
    if (!canvasId) {
      toast.error('No canvas loaded');
      return;
    }
    try {
      const { data } = await api.post(`/suggestions/${canvasId}`, { type: 'ordering' });
      toast.success('Suggestion requested');
      const poll = setInterval(async () => {
        const { data: result } = await api.get(`/suggestions/${data.id}`);
        if (result.status === 'completed') {
          clearInterval(poll);
          toast.success('AI suggestion ready!');
        } else if (result.status === 'failed') {
          clearInterval(poll);
          toast.error('Suggestion failed');
        }
      }, 2000);
    } catch {
      toast.error('Failed to request suggestion');
    }
  };

  const selectedBlock = selectedBlockId ? graph.blocks[selectedBlockId] : null;

  return (
    <div className="h-full flex">
      <BlockPalette />
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 bg-surface-900 border-b border-surface-700">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/projects')} className="btn-ghost p-1.5">
              <ArrowLeft size={18} />
            </button>
            <span className="text-sm font-medium text-surface-300">
              {isDirty ? 'Unsaved changes' : 'Canvas'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={undo} className="btn-ghost p-1.5" title="Undo">
              <Undo2 size={16} />
            </button>
            <button onClick={redo} className="btn-ghost p-1.5" title="Redo">
              <Redo2 size={16} />
            </button>
            <div className="w-px h-5 bg-surface-600" />
            <button onClick={handleRequestSuggestion} className="btn-ghost p-1.5" title="AI Suggestions">
              <Sparkles size={16} />
            </button>
            <button
              onClick={() => setActivePanel(activePanel === 'history' ? null : 'history')}
              className={`btn-ghost p-1.5 ${activePanel === 'history' ? 'text-primary-400' : ''}`}
              title="Version History"
            >
              <History size={16} />
            </button>
            <button
              onClick={handlePreview}
              className={`btn-ghost p-1.5 ${isPreviewOpen ? 'text-primary-400' : ''}`}
              title="Preview"
            >
              {isPreviewOpen ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <div className="w-px h-5 bg-surface-600" />
            <button onClick={handleSave} className="btn-primary text-sm flex items-center gap-1.5" disabled={!isDirty}>
              <Save size={16} />
              Save
            </button>
          </div>
        </div>

        <div className="flex-1 flex">
          <div className="flex-1 relative" ref={reactFlowWrapper}>
            <ReactFlowProvider>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onInit={setReactFlowInstance}
                onDragOver={onDragOver}
                onDrop={onDrop}
                onNodeClick={onNodeClick}
                onPaneClick={onPaneClick}
                nodeTypes={nodeTypes}
                fitView
                deleteKeyCode="Delete"
                onNodesDelete={(nodes) => nodes.forEach((n) => removeBlock(n.id))}
                onEdgesDelete={(edges) => edges.forEach((e) => removeConnection(e.id))}
              >
                <Background color="#334155" gap={20} />
                <Controls />
                <MiniMap
                  nodeColor="#4f46e5"
                  maskColor="rgba(15, 23, 42, 0.8)"
                  style={{ background: '#1e293b' }}
                />
              </ReactFlow>
            </ReactFlowProvider>
          </div>

          {isPreviewOpen && <PreviewPanel />}
          {activePanel === 'history' && <SnapshotPanel />}
        </div>
      </div>

      {selectedBlock && (
        <div className="w-80 bg-surface-900 border-l border-surface-700 overflow-y-auto">
          <div className="p-4 border-b border-surface-700">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-surface-100 capitalize">{selectedBlock.type}</h3>
              <button onClick={() => selectBlock(null)} className="text-surface-400 hover:text-surface-100 text-lg leading-none">&times;</button>
            </div>
            <p className="text-xs text-surface-400 mt-1">ID: {selectedBlock.id}</p>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Block Type</label>
              <input
                type="text"
                value={selectedBlock.type}
                onChange={(e) => updateBlock(selectedBlock.id, { type: e.target.value })}
                className="input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Position X</label>
              <input
                type="number"
                value={Math.round(selectedBlock.position.x)}
                onChange={(e) =>
                  updateBlock(selectedBlock.id, {
                    position: { ...selectedBlock.position, x: parseFloat(e.target.value) },
                  })
                }
                className="input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Position Y</label>
              <input
                type="number"
                value={Math.round(selectedBlock.position.y)}
                onChange={(e) =>
                  updateBlock(selectedBlock.id, {
                    position: { ...selectedBlock.position, y: parseFloat(e.target.value) },
                  })
                }
                className="input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Code</label>
              <CodeEditor
                value={selectedBlock.code}
                onChange={(code) => updateBlock(selectedBlock.id, { code })}
                height="200px"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Config (JSON)</label>
              <CodeEditor
                value={JSON.stringify(selectedBlock.config, null, 2)}
                onChange={(val) => {
                  try {
                    const config = JSON.parse(val);
                    updateBlock(selectedBlock.id, { config });
                  } catch {}
                }}
                height="150px"
                language="json"
              />
            </div>
            <button
              onClick={() => {
                removeBlock(selectedBlock.id);
                selectBlock(null);
              }}
              className="btn-danger w-full text-sm"
            >
              Delete Block
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function getDefaultConfig(type: string): Record<string, any> {
  switch (type) {
    case 'function':
      return { name: 'myFunction', language: 'javascript' };
    case 'api':
      return { method: 'GET', url: 'https://api.example.com/data', headers: {} };
    case 'database':
      return { query: 'SELECT * FROM users', connection: 'default' };
    default:
      return {};
  }
}

function getDefaultCode(type: string): string {
  switch (type) {
    case 'function':
      return '// Define your function\nconsole.log("Hello from CodeLoom!");\nreturn "Hello, World!";';
    case 'api':
      return '// API call logic\nconst response = await fetch(inputs[0] || "https://api.example.com/data");\nconst data = await response.json();\nconsole.log("API response:", data);\nreturn data;';
    case 'database':
      return '// Database query logic\nconsole.log("Executing query...");\nreturn { rows: [], count: 0 };';
    default:
      return '// Write your code here\nconsole.log("Hello!");';
  }
}

function topologicalSort(blocks: any[], connections: any[]): string[] {
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  blocks.forEach((b: any) => { adj.set(b.id, []); inDegree.set(b.id, 0); });
  connections.forEach((c: any) => {
    const deps = adj.get(c.targetBlockId);
    if (deps) deps.push(c.sourceBlockId);
    inDegree.set(c.targetBlockId, (inDegree.get(c.targetBlockId) || 0) + 1);
  });
  const queue: string[] = [];
  inDegree.forEach((deg, id) => { if (deg === 0) queue.push(id); });
  const sorted: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    sorted.push(id);
    (adj.get(id) || []).forEach((depId) => {
      const deg = inDegree.get(depId) || 0;
      inDegree.set(depId, deg - 1);
      if (deg - 1 === 0) queue.push(depId);
    });
  }
  return sorted;
}
