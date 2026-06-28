import { useCallback } from 'react';
import { Code2, Database, Globe, Puzzle } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';

const blockTypes = [
  { type: 'function', label: 'Function', icon: Code2, description: 'Custom code block' },
  { type: 'api', label: 'API Call', icon: Globe, description: 'HTTP request block' },
  { type: 'database', label: 'Database', icon: Database, description: 'Query database' },
  { type: 'custom', label: 'Custom', icon: Puzzle, description: 'Custom plugin block' },
];

export function BlockPalette() {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);

  const onDragStart = useCallback(
    (event: React.DragEvent, type: string) => {
      event.dataTransfer.setData('application/reactflow', type);
      event.dataTransfer.effectAllowed = 'move';
    },
    []
  );

  if (!sidebarOpen) return null;

  return (
    <div className="w-56 bg-surface-900 border-r border-surface-700 overflow-y-auto flex-shrink-0">
      <div className="p-3 border-b border-surface-700">
        <h3 className="text-xs font-semibold text-surface-400 uppercase tracking-wider">Block Palette</h3>
        <p className="text-xs text-surface-500 mt-0.5">Drag blocks onto canvas</p>
      </div>
      <div className="p-2 space-y-1">
        {blockTypes.map(({ type, label, icon: Icon, description }) => (
          <div
            key={type}
            draggable
            onDragStart={(e) => onDragStart(e, type)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-grab active:cursor-grabbing
                       bg-surface-800 hover:bg-surface-700 border border-surface-700 hover:border-primary-500/50
                       transition-all duration-150 group"
          >
            <div className="w-8 h-8 rounded-lg bg-surface-700 flex items-center justify-center group-hover:bg-primary-600/20 transition-colors">
              <Icon size={16} className="text-surface-400 group-hover:text-primary-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-surface-200">{label}</p>
              <p className="text-xs text-surface-500">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
