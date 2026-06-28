import { useState, useEffect } from 'react';
import { Package, Download, Trash2, ExternalLink } from 'lucide-react';
import { api } from '../store/authStore';
import toast from 'react-hot-toast';

interface Plugin {
  id: string;
  name: string;
  version: string;
  author: string;
  manifest: any;
  package_url: string | null;
  created_at: string;
}

export function PluginMarketplacePage() {
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [newName, setNewName] = useState('');
  const [newVersion, setNewVersion] = useState('1.0.0');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPackageUrl, setNewPackageUrl] = useState('');

  useEffect(() => {
    loadPlugins();
  }, []);

  const loadPlugins = async () => {
    try {
      const { data } = await api.get('/plugins');
      setPlugins(data);
    } catch {
      toast.error('Failed to load plugins');
    } finally {
      setLoading(false);
    }
  };

  const registerPlugin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/plugins', {
        name: newName,
        version: newVersion,
        author: newAuthor || undefined,
        manifest: { name: newName, version: newVersion },
        packageUrl: newPackageUrl || undefined,
      });
      setShowRegister(false);
      setNewName('');
      setNewVersion('1.0.0');
      setNewAuthor('');
      setNewPackageUrl('');
      toast.success('Plugin registered');
      loadPlugins();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to register plugin');
    }
  };

  const deletePlugin = async (id: string) => {
    if (!confirm('Delete this plugin?')) return;
    try {
      await api.delete(`/plugins/${id}`);
      setPlugins(plugins.filter((p) => p.id !== id));
      toast.success('Plugin deleted');
    } catch {
      toast.error('Failed to delete plugin');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-surface-100">Plugin Marketplace</h1>
            <p className="text-surface-400 mt-1">Extend CodeLoom with custom block types and integrations</p>
          </div>
          <button onClick={() => setShowRegister(true)} className="btn-primary flex items-center gap-2">
            <Package size={18} />
            Register Plugin
          </button>
        </div>

        {showRegister && (
          <form onSubmit={registerPlugin} className="card mb-6 space-y-4">
            <h3 className="font-semibold text-surface-100">Register New Plugin</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-1">Name *</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-1">Version *</label>
                <input
                  type="text"
                  value={newVersion}
                  onChange={(e) => setNewVersion(e.target.value)}
                  className="input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">Author</label>
              <input
                type="text"
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">Package URL</label>
              <input
                type="url"
                value={newPackageUrl}
                onChange={(e) => setNewPackageUrl(e.target.value)}
                className="input"
                placeholder="https://registry.npmjs.org/my-plugin"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">Register</button>
              <button type="button" onClick={() => setShowRegister(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : plugins.length === 0 ? (
          <div className="card text-center py-12">
            <Package size={48} className="mx-auto text-surface-500 mb-4" />
            <h3 className="text-lg font-medium text-surface-300 mb-2">No plugins yet</h3>
            <p className="text-surface-400 mb-4">Register your first plugin to extend CodeLoom's capabilities</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {plugins.map((plugin) => (
              <div key={plugin.id} className="card flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-surface-100">{plugin.name}</h3>
                    <span className="text-xs bg-primary-600/20 text-primary-400 px-2 py-0.5 rounded-full">
                      v{plugin.version}
                    </span>
                  </div>
                  {plugin.author && (
                    <p className="text-sm text-surface-400 mt-1">by {plugin.author}</p>
                  )}
                  {plugin.package_url && (
                    <a
                      href={plugin.package_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1 mt-1"
                    >
                      <ExternalLink size={12} />
                      {plugin.package_url}
                    </a>
                  )}
                  <p className="text-xs text-surface-500 mt-1">
                    Registered {new Date(plugin.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => deletePlugin(plugin.id)}
                  className="btn-ghost p-2 text-surface-500 hover:text-red-400"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
