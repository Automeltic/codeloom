import { useState, useEffect } from 'react';
import { Clock, RotateCcw, Camera } from 'lucide-react';
import { api } from '../../store/authStore';
import { useCanvasStore } from '../../store/canvasStore';
import toast from 'react-hot-toast';

interface Snapshot {
  id: string;
  canvas_id: string;
  user_id: string;
  user_name: string;
  diff_json: any;
  created_at: string;
}

export function SnapshotPanel() {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const canvasId = useCanvasStore((s) => s.currentCanvasId);
  const loadCanvas = useCanvasStore((s) => s.loadCanvas);

  useEffect(() => {
    if (canvasId) loadSnapshots();
  }, [canvasId]);

  const loadSnapshots = async () => {
    if (!canvasId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/snapshots/${canvasId}`);
      setSnapshots(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const createSnapshot = async () => {
    if (!canvasId) return;
    try {
      await api.post(`/snapshots/${canvasId}`);
      toast.success('Snapshot created');
      loadSnapshots();
    } catch {
      toast.error('Failed to create snapshot');
    }
  };

  const restoreSnapshot = async (snapshotId: string) => {
    if (!canvasId) return;
    if (!confirm('Restore this snapshot? Current changes will be lost.')) return;
    try {
      const { data } = await api.post(`/snapshots/${canvasId}/${snapshotId}/restore`);
      useCanvasStore.getState().setGraph(data.graph_json);
      toast.success('Snapshot restored');
    } catch {
      toast.error('Failed to restore snapshot');
    }
  };

  return (
    <div className="w-80 bg-surface-900 border-l border-surface-700 flex flex-col">
      <div className="px-4 py-3 border-b border-surface-700 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-surface-200">Version History</h3>
          <p className="text-xs text-surface-500">Canvas snapshots</p>
        </div>
        <button onClick={createSnapshot} className="btn-ghost p-1.5" title="Create snapshot">
          <Camera size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : snapshots.length === 0 ? (
          <div className="text-center py-8 text-surface-500 text-sm px-4">
            <Clock size={32} className="mx-auto mb-2 opacity-50" />
            <p>No snapshots yet</p>
            <p className="text-xs mt-1">Click the camera icon to create one</p>
          </div>
        ) : (
          <div className="p-2 space-y-2">
            {snapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="bg-surface-800 rounded-lg p-3 border border-surface-700"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-surface-300">
                    {snapshot.user_name || 'Unknown'}
                  </span>
                  <button
                    onClick={() => restoreSnapshot(snapshot.id)}
                    className="btn-ghost p-1 text-primary-400 hover:text-primary-300"
                    title="Restore"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
                <p className="text-xs text-surface-500">
                  {new Date(snapshot.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
