import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, GitBranch, ExternalLink } from 'lucide-react';
import { api } from '../store/authStore';
import toast from 'react-hot-toast';

interface Project {
  id: string;
  name: string;
  description: string;
  git_repo_url: string | null;
  default_branch: string;
}

export function ProjectSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [gitRepoUrl, setGitRepoUrl] = useState('');
  const [defaultBranch, setDefaultBranch] = useState('main');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadProject();
  }, [id]);

  const loadProject = async () => {
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data);
      setName(data.name);
      setDescription(data.description || '');
      setGitRepoUrl(data.git_repo_url || '');
      setDefaultBranch(data.default_branch || 'main');
    } catch {
      toast.error('Project not found');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!id) return;
    try {
      const { data } = await api.put(`/projects/${id}`, {
        name,
        description,
        gitRepoUrl: gitRepoUrl || undefined,
      });
      setProject(data);
      toast.success('Project updated');
    } catch {
      toast.error('Failed to update project');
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
      <div className="max-w-2xl mx-auto">
        <button onClick={() => navigate(`/projects/${id}`)} className="btn-ghost mb-4 flex items-center gap-2">
          <ArrowLeft size={16} />
          Back to Canvas
        </button>

        <h1 className="text-2xl font-bold text-surface-100 mb-6">Project Settings</h1>

        <div className="card space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">Project Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">Git Repository URL</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={gitRepoUrl}
                onChange={(e) => setGitRepoUrl(e.target.value)}
                className="input flex-1"
                placeholder="https://github.com/user/repo.git"
              />
              {gitRepoUrl && (
                <a
                  href={gitRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost p-2"
                >
                  <ExternalLink size={18} />
                </a>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">Default Branch</label>
            <div className="flex items-center gap-2">
              <GitBranch size={16} className="text-surface-400" />
              <input
                type="text"
                value={defaultBranch}
                onChange={(e) => setDefaultBranch(e.target.value)}
                className="input"
              />
            </div>
          </div>
          <button onClick={handleSave} className="btn-primary flex items-center gap-2">
            <Save size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
