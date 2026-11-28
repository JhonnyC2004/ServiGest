import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiRequestError, apiRequest, type ApiList } from '@/api/admin';
import { useAuth, type UserRole } from '@/auth/AuthContext';
import { Button } from '@/components/ui/button';
import Pildora from '@/components/Pildora';

type ManagedUser = {
  id: number;
  nombre: string;
  email: string;
  telefono: string | null;
  activo: boolean;
  debeCambiarPassword: boolean;
  rol: UserRole;
  perfil: 'cliente' | 'tecnico' | null;
};
type UserFormProps = { editing: ManagedUser | null; onSave: (values: object) => Promise<void>; onCancel: () => void };

const fieldClass = 'campo mt-1';
const thClass = 'h-9 px-3 text-xs font-medium text-muted-foreground';
const tdClass = 'px-3 py-1.5';
const labelClass = 'block text-sm font-medium';

function errorMessage(error: unknown) {
  return error instanceof ApiRequestError ? error.message : 'No se pudo completar la solicitud.';
}

function UserForm({ editing, onSave, onCancel }: UserFormProps) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await onSave({
        nombre: form.get('nombre'),
        email: form.get('email'),
        telefono: form.get('telefono') || null,
        ...(editing?.perfil ? {} : { rol: form.get('rol') }),
      });
    } catch {
      // The parent displays the API error.
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <label className={labelClass}>Nombre<input className={fieldClass} name="nombre" required maxLength={120} defaultValue={editing?.nombre ?? ''} /></label>
      <label className={labelClass}>Correo<input className={fieldClass} name="email" type="email" required maxLength={160} defaultValue={editing?.email ?? ''} /></label>
      <label className={labelClass}>Teléfono<input className={fieldClass} name="telefono" maxLength={20} defaultValue={editing?.telefono ?? ''} /></label>
      <label className={labelClass}>Rol
        {editing?.perfil ? (
          <input className={`${fieldClass} opacity-70`} value={editing.rol} readOnly />
        ) : (
          <select className={fieldClass} name="rol" defaultValue={editing?.rol ?? 'coordinador'}>
            <option value="admin">Administrador</option>
            <option value="coordinador">Coordinador</option>
          </select>
        )}
      </label>
      {!editing && <p className="text-xs text-muted-foreground">Se generará una contraseña temporal de un solo uso. Cliente y Técnico se crean desde sus perfiles.</p>}
      <div className="flex gap-2 pt-2">
        <Button type="submit">{editing ? 'Guardar cambios' : 'Crear usuario'}</Button>
        {editing && <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>}
      </div>
    </form>
  );
}

export default function UsuariosPage() {
  const { user: actor } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [page, setPage] = useState(1);
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (query) params.set('q', query);
      if (role) params.set('rol', role);
      if (active) params.set('activo', active);
      const response = await apiRequest<ApiList<ManagedUser>>(`/usuarios?${params.toString()}`);
      setUsers(response.data);
      setTotal(response.meta.total);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [active, page, query, role]);

  useEffect(() => {
    let activeEffect = true;
    queueMicrotask(() => { if (activeEffect) void load(); });
    return () => { activeEffect = false; };
  }, [load]);

  async function save(values: object) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const path = editing ? `/usuarios/${editing.id}` : '/usuarios';
      const response = await apiRequest<{ data: { usuario?: ManagedUser; passwordTemporal?: string } }>(path, {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(values),
      });
      setEditing(null);
      const temp = response.data.passwordTemporal;
      setNotice(temp
        ? `Cuenta creada. Entrega esta contraseña temporal ahora; no volverá a mostrarse: ${temp}`
        : 'Cambios guardados.');
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
      throw requestError;
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(item: ManagedUser) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/usuarios/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ activo: !item.activo }),
      });
      setNotice(item.activo ? 'Usuario desactivado.' : 'Usuario activado.');
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  async function resetPassword(item: ManagedUser) {
    if (!window.confirm(`¿Generar una contraseña temporal nueva para ${item.email}?`)) return;
    setError('');
    setNotice('');
    try {
      const response = await apiRequest<{ data: { passwordTemporal: string } }>(
        `/usuarios/${item.id}/restablecer-password`,
        { method: 'POST' },
      );
      setNotice(`Contraseña temporal de ${item.email}; entrégala ahora, no volverá a mostrarse: ${response.data.passwordTemporal}`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  async function deactivate(item: ManagedUser) {
    if (!window.confirm(`¿Desactivar la cuenta de ${item.email}?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/usuarios/${item.id}`, { method: 'DELETE' });
      setNotice('Cuenta desactivada.');
      if (editing?.id === item.id) setEditing(null);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Usuarios y roles</h1>
          <p className="text-sm text-muted-foreground">Administra cuentas, vigencia y contraseñas temporales.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setEditing(null)}>Nuevo usuario</Button>
      </div>
      {error && <p role="alert" className="aviso aviso-error">{error}</p>}
      {notice && <p role="status" className="break-all aviso aviso-ok">{notice}</p>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <form onSubmit={search} className="mb-3 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="usuarios-search">Buscar usuarios</label>
              <input id="usuarios-search" className="campo min-w-48 flex-1" placeholder="Buscar por nombre o correo" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} />
              <label className="sr-only" htmlFor="usuarios-role">Filtrar por rol</label>
              <select id="usuarios-role" className="campo w-auto!" value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}>
                <option value="">Todos los roles</option>
                <option value="admin">Administrador</option><option value="coordinador">Coordinador</option>
                <option value="tecnico">Técnico</option><option value="cliente">Cliente</option>
              </select>
              <label className="sr-only" htmlFor="usuarios-active">Filtrar por estado</label>
              <select id="usuarios-active" className="campo w-auto!" value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}>
                <option value="">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option>
              </select>
              <Button type="submit" variant="outline">Buscar</Button>
            </form>
            {loading ? <p role="status" className="text-sm text-muted-foreground">Cargando usuarios...</p> : users.length === 0 ? (
              <p className="rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No hay usuarios para mostrar.</p>
            ) : (
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full min-w-[46rem] text-left text-sm">
                  <thead>
                    <tr className="border-b"><th className={thClass}>Cuenta</th><th className={thClass}>Rol / perfil</th><th className={thClass}>Estado</th><th className={`${thClass} text-right`}>Acciones</th></tr>
                  </thead>
                  <tbody>
                    {users.map((item) => (
                      <tr key={item.id} className="h-9 border-b last:border-0 transition-colors hover:bg-accent/50">
                        <td className={tdClass}><span className="font-medium">{item.nombre}</span><span className="ml-2 text-muted-foreground">{item.email}</span></td>
                        <td className={tdClass}>{item.rol}{item.perfil && <span className="ml-2 text-xs text-muted-foreground">Perfil vinculado: {item.perfil}</span>}{item.debeCambiarPassword && <span className="ml-2 text-xs text-[var(--tone-warning-fg)]">Debe cambiar contraseña</span>}</td>
                        <td className={tdClass}><Pildora tono={item.activo ? 'success' : 'neutral'}>{item.activo ? 'Activo' : 'Inactivo'}</Pildora></td>
                        <td className={tdClass}>
                          <div className="flex justify-end gap-0.5">
                            <Button size="sm" type="button" variant="ghost" className="px-2 max-md:h-9" onClick={() => setEditing(item)}>Editar</Button>
                            <Button size="sm" type="button" variant="ghost" className="px-2 text-muted-foreground max-md:h-9" onClick={() => { void resetPassword(item); }}>Restablecer clave</Button>
                            {item.id !== actor?.id && item.activo && <Button size="sm" type="button" variant="ghost" className="px-2 text-[var(--tone-danger-fg)] max-md:h-9" onClick={() => { void deactivate(item); }}>Desactivar</Button>}
                            {item.id !== actor?.id && !item.activo && <Button size="sm" type="button" variant="ghost" className="px-2 max-md:h-9" onClick={() => { void toggleActive(item); }}>Reactivar</Button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="tnum text-xs text-muted-foreground">{total} usuario(s)</span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Anterior</Button>
                <span className="tnum text-xs text-muted-foreground">Página {page}</span>
                <Button type="button" variant="outline" size="sm" disabled={page * 10 >= total || loading} onClick={() => setPage((value) => value + 1)}>Siguiente</Button>
              </div>
            </div>
          </div>

          <div className="border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <h2 className="mb-3 text-sm font-semibold">{editing ? 'Editar usuario' : 'Crear usuario'}</h2>
            <UserForm key={editing?.id ?? 'new-user'} editing={editing} onSave={save} onCancel={() => { setEditing(null); setError(''); }} />
            {busy && <p className="mt-3 text-sm text-muted-foreground" role="status">Guardando...</p>}
          </div>
      </div>
    </div>
  );
}
