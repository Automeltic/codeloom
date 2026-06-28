import { NavLink, useNavigate } from 'react-router-dom';
import {
  Projector,
  Puzzle,
  Settings,
  LogOut,
  Shield,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

export function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!sidebarOpen) {
    return (
      <div className="fixed left-0 top-0 h-full w-12 bg-surface-900 border-r border-surface-700 flex flex-col items-center py-3 gap-4 z-50">
        <button onClick={toggleSidebar} className="text-surface-400 hover:text-surface-100">
          <PanelLeft size={20} />
        </button>
        <NavLink to="/projects" className="text-surface-400 hover:text-primary-400">
          <Projector size={20} />
        </NavLink>
        <NavLink to="/plugins" className="text-surface-400 hover:text-primary-400">
          <Puzzle size={20} />
        </NavLink>
        <div className="flex-1" />
        <button onClick={handleLogout} className="text-surface-400 hover:text-red-400">
          <LogOut size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-surface-900 border-r border-surface-700 flex flex-col z-50">
      <div className="flex items-center justify-between px-4 py-4 border-b border-surface-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">CL</span>
          </div>
          <span className="font-semibold text-surface-100">CodeLoom</span>
        </div>
        <button onClick={toggleSidebar} className="text-surface-400 hover:text-surface-100">
          <PanelLeftClose size={20} />
        </button>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        <NavLink
          to="/projects"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-primary-600/20 text-primary-400'
                : 'text-surface-300 hover:bg-surface-800 hover:text-surface-100'
            }`
          }
        >
          <Projector size={18} />
          Projects
        </NavLink>
        <NavLink
          to="/plugins"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-primary-600/20 text-primary-400'
                : 'text-surface-300 hover:bg-surface-800 hover:text-surface-100'
            }`
          }
        >
          <Puzzle size={18} />
          Plugins
        </NavLink>
        <NavLink
          to="/admin"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-primary-600/20 text-primary-400'
                : 'text-surface-300 hover:bg-surface-800 hover:text-surface-100'
            }`
          }
        >
          <Shield size={18} />
          Admin
        </NavLink>
      </nav>

      <div className="border-t border-surface-700 px-4 py-3">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 bg-surface-700 rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-surface-200">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-surface-100 truncate">
              {user?.name || 'User'}
            </p>
            <p className="text-xs text-surface-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-surface-400 hover:text-red-400 hover:bg-surface-800 rounded-lg transition-colors"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
