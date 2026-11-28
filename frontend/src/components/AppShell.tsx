import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, ChartColumn, CircleUser, ClipboardList, Gauge, House, LogOut, Menu, Users, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import BotonTema from '@/components/BotonTema';
import Campana from '@/components/Campana';

const ROLES = { admin: 'Administrador', coordinador: 'Coordinador', tecnico: 'Técnico', cliente: 'Cliente' } as const;

const linkStyle = ({ isActive }: { isActive: boolean }) =>
  `flex h-8 items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors max-md:h-10 ${isActive ? 'bg-sidebar-accent text-foreground' : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'}`;

function Enlace({ to, icono: Icono, children }: { to: string; icono: LucideIcon; children: string }) {
  return (
    <NavLink className={linkStyle} to={to} end={to === '/admin'}>
      <Icono className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {children}
    </NavLink>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const canManage = user?.rol === 'admin' || user?.rol === 'coordinador';

  // En celular el menú se cierra al navegar.
  useEffect(() => { queueMicrotask(() => setMenu(false)); }, [pathname]);

  async function signOut() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', {
        replace: true,
        state: { notice: 'La sesión se cerró en este navegador, pero no se pudo confirmar con el servidor.' },
      });
    }
  }

  const iniciales = (user?.nombre ?? '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      {menu && <button type="button" aria-label="Cerrar menú" className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMenu(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-200 ease-out motion-reduce:transition-none md:sticky md:top-0 md:h-screen md:w-auto md:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-12 items-center justify-between px-4">
          <Link className="flex items-center gap-2 text-sm font-semibold" to="/inicio">
            <span aria-hidden="true" className="grid size-5 place-items-center rounded-[5px] bg-primary text-[11px] font-bold text-primary-foreground">S</span>
            ServiGest
          </Link>
          <button type="button" aria-label="Cerrar menú" className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-sidebar-accent md:hidden" onClick={() => setMenu(false)}>
            <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2" aria-label="Navegación principal">
          <Enlace to="/inicio" icono={House}>Inicio</Enlace>
          <Enlace to="/solicitudes" icono={ClipboardList}>Solicitudes</Enlace>
          {canManage && <Enlace to="/dashboard" icono={ChartColumn}>Dashboard</Enlace>}
          {canManage && <Enlace to="/tecnicos/carga" icono={Gauge}>Carga de técnicos</Enlace>}
          {canManage && <Enlace to="/admin" icono={Building2}>Clientes y catálogos</Enlace>}
          {user?.rol === 'admin' && <Enlace to="/admin/usuarios" icono={Users}>Usuarios</Enlace>}
          <Enlace to="/perfil" icono={CircleUser}>Mi perfil</Enlace>
        </nav>
        <div className="border-t border-sidebar-border p-2">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--tone-accent-bg)] text-[11px] font-semibold text-[var(--tone-accent-fg)]">{iniciales}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{user?.nombre}</span>
              <span className="block text-xs text-muted-foreground">{user ? ROLES[user.rol] : ''}</span>
            </span>
          </div>
          <button type="button" className={`${linkStyle({ isActive: false })} w-full`} onClick={() => { void signOut(); }}>
            <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-20 flex h-12 items-center justify-between gap-2 border-b bg-background/85 px-4 backdrop-blur-sm md:px-6">
          <button type="button" aria-label="Abrir menú" aria-expanded={menu} className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-accent md:hidden" onClick={() => setMenu(true)}>
            <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span className="text-sm font-semibold md:hidden">ServiGest</span>
          <div className="ml-auto flex items-center gap-1">
            <BotonTema />
            <Campana />
          </div>
        </div>
        <main className="page-transition-content mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-8 md:py-8"><Outlet /></main>
      </div>
    </div>
  );
}
