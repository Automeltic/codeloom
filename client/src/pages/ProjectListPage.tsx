import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderGit2, ExternalLink, Trash2 } from 'lucide-react';
import { api } from '../store/authStore';
import toast from 'react-hot-toast';

interface Project {
  id: string;
  name: string;
  description: string;
  git_repo_url: string | null;
  created_at: string;
}

export function ProjectListPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newGitUrl, setNewGitUrl] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects);
    } catch (err) {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/projects', {
        name: newName,
        description: newDesc,
        gitRepoUrl: newGitUrl || undefined,
      });
      setProjects([data, ...projects]);
      setShowCreate(false);
      setNewName('');
      setNewDesc('');
      setNewGitUrl('');
      toast.success('Project created');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    }
  };

  const deleteProject = async (id: string) => {
    if (!confirm('Delete this project? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects(projects.filter((p) => p.id !== id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error('Failed to delete project');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-surface-100">Projects</h1>
            <p className="text-surface-400 mt-1">Manage your code collaboration workspaces</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} />
            New Project
          </button>
        </div>

        {showCreate && (
          <form onSubmit={createProject} className="card mb-6 space-y-4">
            <h3 className="font-semibold text-surface-100">Create New Project</h3>
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">Name *</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="input"
                placeholder="My Awesome Project"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">Description</label>
              <textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="input"
                rows={2}
                placeholder="What does this project do?"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">Git Repository URL</label>
              <input
                type="url"
                value={newGitUrl}
                onChange={(e) => setNewGitUrl(e.target.value)}
                className="input"
                placeholder="https://github.com/user/repo.git"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">Create</button>
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        )}

        {projects.length === 0 ? (
          <div className="card text-center py-12">
            <FolderGit2 size={48} className="mx-auto text-surface-500 mb-4" />
            <h3 className="text-lg font-medium text-surface-300 mb-2">No projects yet</h3>
            <p className="text-surface-400 mb-4">Create your first project to start building with CodeLoom</p>
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="card flex items-start justify-between hover:border-primary-500/50 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-surface-100 truncate">{project.name}</h3>
                  {project.description && (
                    <p className="text-sm text-surface-400 mt-1 line-clamp-2">{project.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-surface-500">
                    <span>Created {new Date(project.created_at).toLocaleDateString()}</span>
                    {project.git_repo_url && (
                      <span className="flex items-center gap-1">
                        <ExternalLink size={12} />
                        Git linked
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteProject(project.id);
                  }}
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
