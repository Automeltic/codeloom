import { memo } from 'react';
import { Handle, Position, NodeProps } from '@reactflow/core';
import { Code2, Database, Globe, Puzzle } from 'lucide-react';

const iconMap: Record<string, any> = {
  function: Code2,
  api: Globe,
  database: Database,
};

const colorMap: Record<string, string> = {
  function: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  api: 'bg-green-500/20 text-green-400 border-green-500/30',
  database: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
};

export const CustomBlockNode = memo(({ data, selected }: NodeProps) => {
  const Icon = iconMap[data.type] || Puzzle;
  const colors = colorMap[data.type] || 'bg-surface-700 text-surface-300 border-surface-600';

  return (
    <div
      className={`min-w-[200px] rounded-xl border-2 transition-all ${
        selected
          ? 'border-primary-400 shadow-lg shadow-primary-500/20'
          : 'border-surface-600 hover:border-surface-500'
      } bg-surface-800`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-primary-400 !border-2 !border-surface-900"
      />

      <div className={`px-3 py-2 rounded-t-xl border-b ${colors} flex items-center gap-2`}>
        <Icon size={16} />
        <span className="text-sm font-medium capitalize">{data.type}</span>
        {data.config?.name && (
          <span className="text-xs opacity-70 ml-auto truncate">{data.config.name}</span>
        )}
      </div>

      <div className="px-3 py-2 text-xs text-surface-400 font-mono">
        {data.code
          ? data.code.split('\n')[0].substring(0, 40) + (data.code.length > 40 ? '...' : '')
          : 'No code'}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-primary-400 !border-2 !border-surface-900"
      />
    </div>
  );
});

CustomBlockNode.displayName = 'CustomBlockNode';
