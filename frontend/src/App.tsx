import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { PublicOnlyRoute, RequirePasswordChanged, RequireRoles, RequireUser } from '@/auth/ProtectedRoute';
import AppShell from '@/components/AppShell';
import AdminPage from '@/pages/AdminPage';
import CargaTecnicosPage from '@/pages/CargaTecnicosPage';
import DashboardPage from '@/pages/DashboardPage';
import NotificacionesPage from '@/pages/NotificacionesPage';
import { ForgotPasswordPage, InitialSetupPage, LoginPage, PasswordChangePage, ProfilePage, ResetPasswordPage } from '@/pages/AuthPages';
import HomePage from '@/pages/HomePage';
import LandingPage from '@/pages/LandingPage';
import UsuariosPage from '@/pages/UsuariosPage';
import NuevaSolicitudPage from '@/pages/NuevaSolicitudPage';
import SolicitudDetallePage from '@/pages/SolicitudDetallePage';
import SolicitudesPage from '@/pages/SolicitudesPage';

// La raíz es pública: presentación para quien no tiene sesión, inicio para quien sí.
function Raiz() {
  const { user, loading } = useAuth();
  if (loading) return <main className="p-8 text-center text-muted-foreground" role="status">Validando sesión...</main>;
  return user ? <Navigate to="/inicio" replace /> : <LandingPage />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Raiz />} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/configurar" element={<InitialSetupPage />} />
        <Route path="/recuperar" element={<ForgotPasswordPage />} />
        <Route path="/restablecer" element={<ResetPasswordPage />} />
      </Route>
      <Route element={<RequireUser />}>
        <Route path="/primer-acceso" element={<PasswordChangePage />} />
        <Route element={<RequirePasswordChanged />}>
          <Route element={<AppShell />}>
            <Route path="/inicio" element={<HomePage />} />
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/notificaciones" element={<NotificacionesPage />} />
            <Route path="/solicitudes" element={<SolicitudesPage />} />
            <Route path="/solicitudes/:id" element={<SolicitudDetallePage />} />
            <Route element={<RequireRoles roles={['coordinador', 'cliente']} />}>
              <Route path="/solicitudes/nueva" element={<NuevaSolicitudPage />} />
            </Route>
            <Route element={<RequireRoles roles={['admin', 'coordinador']} />}>
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/tecnicos/carga" element={<CargaTecnicosPage />} />
            </Route>
            <Route element={<RequireRoles roles={['admin']} />}>
              <Route path="/admin/usuarios" element={<UsuariosPage />} />
            </Route>
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
