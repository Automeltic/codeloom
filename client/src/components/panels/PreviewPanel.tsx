import { useCanvasStore } from '../../store/canvasStore';

export function PreviewPanel() {
  const { previewOutput, previewError } = useCanvasStore();

  return (
    <div className="w-96 bg-surface-900 border-l border-surface-700 flex flex-col">
      <div className="px-4 py-3 border-b border-surface-700">
        <h3 className="text-sm font-semibold text-surface-200">Live Preview</h3>
        <p className="text-xs text-surface-500">Combined block output</p>
      </div>
      <div className="flex-1 overflow-auto p-4">
        {previewError ? (
          <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3">
            <p className="text-xs font-medium text-red-400 mb-1">Execution Error</p>
            <pre className="text-sm text-red-300 font-mono whitespace-pre-wrap">{previewError}</pre>
          </div>
        ) : previewOutput ? (
          <pre className="text-sm text-surface-200 font-mono whitespace-pre-wrap bg-surface-800 rounded-lg p-3 border border-surface-700">
            {previewOutput}
          </pre>
        ) : (
          <div className="flex items-center justify-center h-full text-surface-500 text-sm">
            <p>No output yet. Add blocks and connect them to see the preview.</p>
          </div>
        )}
      </div>
      <div className="px-4 py-2 border-t border-surface-700 bg-surface-800/50">
        <div className="flex items-center gap-2 text-xs text-surface-500">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          Sandbox ready
        </div>
      </div>
    </div>
  );
}
