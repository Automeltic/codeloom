import { Shield, Users, Activity, Settings } from 'lucide-react';

export function AdminPage() {
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-surface-100 mb-6">Admin Panel</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="card">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <Users size={20} className="text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-surface-100">0</p>
                <p className="text-sm text-surface-400">Active Users</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                <Activity size={20} className="text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-surface-100">0</p>
                <p className="text-sm text-surface-400">Active Projects</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-surface-100 mb-4 flex items-center gap-2">
            <Settings size={18} />
            System Settings
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-surface-700">
              <div>
                <p className="text-sm font-medium text-surface-200">Allow Registration</p>
                <p className="text-xs text-surface-400">Enable new user sign-ups</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-9 h-5 bg-surface-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-600" />
              </label>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-surface-700">
              <div>
                <p className="text-sm font-medium text-surface-200">AI Suggestions</p>
                <p className="text-xs text-surface-400">Enable AI-powered suggestions</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-9 h-5 bg-surface-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-600" />
              </label>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-surface-200">Plugin Runtime</p>
                <p className="text-xs text-surface-400">Enable third-party plugin execution</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-9 h-5 bg-surface-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-600" />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
