import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProjectListPage } from './pages/ProjectListPage';
import { CanvasPage } from './pages/CanvasPage';
import { ProjectSettingsPage } from './pages/ProjectSettingsPage';
import { PluginMarketplacePage } from './pages/PluginMarketplacePage';
import { AdminPage } from './pages/AdminPage';
import { Layout } from './components/layout/Layout';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/projects" replace />} />
        <Route path="projects" element={<ProjectListPage />} />
        <Route path="projects/:id" element={<CanvasPage />} />
        <Route path="projects/:id/settings" element={<ProjectSettingsPage />} />
        <Route path="plugins" element={<PluginMarketplacePage />} />
        <Route path="admin" element={<AdminPage />} />
      </Route>
    </Routes>
  );
}
