import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import Pildora from '@/components/Pildora';
import { ApiRequestError, apiRequest, type ApiList } from '@/api/admin';
import { useAuth } from '@/auth/AuthContext';

type UserInfo = { nombre: string; email: string; telefono?: string | null; activo: boolean };
type Cliente = {
  id: number;
  razonSocial: string;
  ruc: string;
  activo: boolean;
  usuario: UserInfo;
  sedes: { id: number; nombre: string; direccion: string }[];
};
type Especialidad = { id: number; nombre: string; activo: boolean };
type Tecnico = {
  id: number;
  disponible: boolean;
  cargaMax: number;
  usuario: UserInfo;
  especialidades: { especialidadId: number; especialidad: Especialidad }[];
};
type Catalogo = Especialidad & { especialidadId?: number; especialidad?: Especialidad; horasSla?: number };
type ItemActions<T> = {
  onEdit: (item: T) => void;
  onToggle: (item: T) => void;
  onDelete: (item: T) => void;
};
type PanelFormProps<T> = {
  editing: T | null;
  specialties: Especialidad[];
  onSave: (values: object) => Promise<void>;
  onCancel: () => void;
};
type ResourcePanelProps<T extends { id: number }> = {
  token: string;
  isActive: boolean;
  endpoint: string;
  title: string;
  description: string;
  specialties: Especialidad[];
  getActive: (item: T) => boolean;
  renderTable: (items: T[], actions: ItemActions<T>) => ReactNode;
  renderForm: (props: PanelFormProps<T>) => ReactNode;
};

type MainSection = 'clientes' | 'tecnicos' | 'catalogos';
type CatalogSection = 'especialidades' | 'categorias' | 'prioridades';
type SedeFormValue = { rowId: number; nombre: string; direccion: string };

const fieldClass = 'campo mt-1';
const labelClass = 'block text-sm font-medium';
const thClass = 'h-9 px-3 text-xs font-medium text-muted-foreground';
const tdClass = 'px-3 py-1.5';
const trClass = 'h-9 border-b last:border-0 transition-colors hover:bg-accent/50';
const checkClass = 'flex min-h-7 items-center gap-2 text-sm max-md:min-h-9';
const emptyClass = 'rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground';
const tabClass = 'tab-transition-indicator -mb-px h-9 border-b-2 px-3 text-sm font-medium';
const segmentClass = 'tab-transition-indicator h-7 rounded-md px-2.5 text-sm font-medium max-md:h-9';
const mutedClass = 'text-sm text-muted-foreground';

function messageFrom(error: unknown) {
  return error instanceof ApiRequestError ? error.message : 'Ocurrió un error al comunicarse con la API.';
}

function Status({ active }: { active: boolean }) {
  return <Pildora tono={active ? 'success' : 'neutral'}>{active ? 'Activo' : 'Inactivo'}</Pildora>;
}

function ResourcePanel<T extends { id: number }>({
  token,
  isActive,
  endpoint,
  title,
  description,
  specialties,
  getActive,
  renderTable,
  renderForm,
}: ResourcePanelProps<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [editing, setEditing] = useState<T | null>(null);
  const [page, setPage] = useState(1);
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (query) params.set('q', query);
      if (activeFilter) params.set('activo', activeFilter);
      const result = await apiRequest<ApiList<T>>(`${endpoint}?${params.toString()}`);
      setItems(result.data);
      setTotal(result.meta.total);
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeFilter, endpoint, page, query]);

  useEffect(() => {
    if (!token || !isActive) return;
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => { active = false; };
  }, [isActive, load, token]);

  async function save(values: object) {
    setSaving(true);
    setError('');
    try {
      const path = editing ? `${endpoint}/${editing.id}` : endpoint;
      const response = await apiRequest<{ data?: { passwordTemporal?: string; usuario?: { passwordTemporal?: string } } }>(path, {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(values),
      });
      setEditing(null);
      const passwordTemporal = response.data?.passwordTemporal ?? response.data?.usuario?.passwordTemporal;
      setNotice(passwordTemporal
        ? `Cuenta creada. Entrega esta contraseña temporal ahora; no volverá a mostrarse: ${passwordTemporal}`
        : editing ? 'Cambios guardados.' : 'Registro creado.');
      await load();
    } catch (requestError) {
      setError(messageFrom(requestError));
      throw requestError;
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: T) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`${endpoint}/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ activo: !getActive(item) }),
      });
      setNotice(getActive(item) ? 'Registro inactivado.' : 'Registro activado.');
      await load();
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }

  async function deleteItem(item: T) {
    if (!window.confirm('¿Eliminar físicamente este registro? Esta acción no se puede deshacer.')) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`${endpoint}/${item.id}`, { method: 'DELETE' });
      setNotice('Registro eliminado.');
      if (editing?.id === item.id) setEditing(null);
      await load();
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-md font-semibold tracking-tight">{title}</h2>
          <p className={mutedClass}>{description}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setEditing(null)}>
          Nuevo registro
        </Button>
      </div>
      {!token && <p className="aviso aviso-alerta">Conecta con un token JWT para consultar y administrar este recurso.</p>}
      {error && <p role="alert" className="aviso aviso-error">{error}</p>}
      {notice && <p role="status" className="aviso aviso-ok break-words">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <form onSubmit={submitSearch} className="mb-3 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor={`${endpoint}-search`}>Buscar</label>
              <input
                id={`${endpoint}-search`}
                className="campo min-w-48 flex-1"
                value={queryInput}
                onChange={(event) => setQueryInput(event.target.value)}
                placeholder="Buscar por nombre..."
              />
              <label className="sr-only" htmlFor={`${endpoint}-active`}>Filtrar por vigencia</label>
              <select
                id={`${endpoint}-active`}
                className="campo w-auto! min-w-32"
                value={activeFilter}
                onChange={(event) => { setActiveFilter(event.target.value); setPage(1); }}
              >
                <option value="">Todos</option>
                <option value="true">Activos</option>
                <option value="false">Inactivos</option>
              </select>
              <Button type="submit" variant="outline">Buscar</Button>
            </form>

            {!token ? (
              <p className={emptyClass}>Esperando conexión con la API.</p>
            ) : loading ? (
              <p className={mutedClass} role="status">Cargando registros...</p>
            ) : items.length === 0 ? (
              <p className={emptyClass}>No hay registros para mostrar.</p>
            ) : (
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full min-w-[38rem] text-left text-sm">
                  {renderTable(items, {
                    onEdit: setEditing,
                    onToggle: (item) => { void toggleActive(item); },
                    onDelete: (item) => { void deleteItem(item); },
                  })}
                </table>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="tnum text-xs text-muted-foreground">{total} registro(s)</span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Anterior</Button>
                <span className="tnum text-xs text-muted-foreground">Página {page}</span>
                <Button type="button" variant="outline" size="sm" disabled={page * 10 >= total || loading} onClick={() => setPage((value) => value + 1)}>Siguiente</Button>
              </div>
            </div>
          </div>

          <div className="border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <h3 className="mb-3 text-sm font-semibold">{editing ? 'Editar registro' : 'Crear registro'}</h3>
            {renderForm({
              editing,
              specialties,
              onSave: save,
              onCancel: () => { setEditing(null); setError(''); },
            })}
            {saving && <p className="mt-3 text-sm text-muted-foreground" role="status">Guardando...</p>}
          </div>
      </div>
    </section>
  );
}

function ClienteForm({ editing, onSave, onCancel }: PanelFormProps<Cliente>) {
  const nextSedeRowId = useRef(editing?.sedes.length ?? 1);
  const createSedeRow = () => ({ rowId: nextSedeRowId.current++, nombre: '', direccion: '' });
  const [sedes, setSedes] = useState<SedeFormValue[]>(() =>
    editing?.sedes.map(({ nombre, direccion }, rowId) => ({ rowId, nombre, direccion })) ?? [
      { rowId: 0, nombre: '', direccion: '' },
    ],
  );
  const [formError, setFormError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    const form = new FormData(event.currentTarget);
    if (sedes.length === 0 || sedes.some((sede) => !sede.nombre.trim() || !sede.direccion.trim())) {
      setFormError('Agrega al menos una sede e indica su nombre y dirección.');
      return;
    }
    const values: Record<string, unknown> = {
      nombre: form.get('nombre'),
      email: form.get('email'),
      telefono: form.get('telefono') || null,
      razonSocial: form.get('razonSocial'),
      ruc: form.get('ruc'),
      sedes: sedes.map(({ nombre, direccion }) => ({ nombre, direccion })),
    };
    try { await onSave(values); } catch { /* The resource panel displays the API error. */ }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>Nombre de contacto<input className={fieldClass} name="nombre" required maxLength={120} defaultValue={editing?.usuario.nombre ?? ''} /></label>
      <label className={labelClass}>Correo<input className={fieldClass} name="email" type="email" required maxLength={160} defaultValue={editing?.usuario.email ?? ''} /></label>
      <label className={labelClass}>Teléfono<input className={fieldClass} name="telefono" maxLength={20} defaultValue={editing?.usuario.telefono ?? ''} /></label>
      <label className={labelClass}>Razón social<input className={fieldClass} name="razonSocial" required maxLength={160} defaultValue={editing?.razonSocial ?? ''} /></label>
      <label className={labelClass}>RUC (13 dígitos)<input className={fieldClass} name="ruc" required pattern="[0-9]{13}" minLength={13} maxLength={13} defaultValue={editing?.ruc ?? ''} /></label>
      {!editing && <p className="text-xs text-muted-foreground">Se generará una contraseña temporal de un solo uso y se mostrará al guardar.</p>}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={labelClass}>Sedes</span>
          <Button type="button" variant="outline" size="sm" onClick={() => setSedes((current) => [...current, createSedeRow()])}>Agregar sede</Button>
        </div>
        {sedes.map((sede) => (
          <div className="grid gap-2 border-t pt-2 sm:grid-cols-2" key={sede.rowId}>
            <label className={labelClass}>Nombre<input className={fieldClass} required maxLength={120} value={sede.nombre} onChange={(event) => setSedes((current) => current.map((item) => item.rowId === sede.rowId ? { ...item, nombre: event.target.value } : item))} /></label>
            <label className={labelClass}>Dirección<input className={fieldClass} required maxLength={200} value={sede.direccion} onChange={(event) => setSedes((current) => current.map((item) => item.rowId === sede.rowId ? { ...item, direccion: event.target.value } : item))} /></label>
            {sedes.length > 1 && <Button className="sm:col-span-2 sm:justify-self-end" type="button" variant="ghost" size="sm" onClick={() => setSedes((current) => current.filter((item) => item.rowId !== sede.rowId))}>Quitar sede</Button>}
          </div>
        ))}
      </div>
      {formError && <p role="alert" className="aviso aviso-error">{formError}</p>}
      <FormActions editing={!!editing} onCancel={onCancel} />
    </form>
  );
}

function TecnicoForm({ editing, specialties, onSave, onCancel }: PanelFormProps<Tecnico>) {
  const [selected, setSelected] = useState<number[]>(() => editing?.especialidades.map(({ especialidadId }) => especialidadId) ?? []);
  const [formError, setFormError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!selected.length) { setFormError('Selecciona al menos una especialidad.'); return; }
    const form = new FormData(event.currentTarget);
    const values: Record<string, unknown> = {
      nombre: form.get('nombre'),
      email: form.get('email'),
      telefono: form.get('telefono') || null,
      disponible: form.get('disponible') === 'on',
      cargaMax: Number(form.get('cargaMax')),
      especialidadIds: selected,
    };
    try { await onSave(values); } catch { /* The resource panel displays the API error. */ }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>Nombre<input className={fieldClass} name="nombre" required maxLength={120} defaultValue={editing?.usuario.nombre ?? ''} /></label>
      <label className={labelClass}>Correo<input className={fieldClass} name="email" type="email" required maxLength={160} defaultValue={editing?.usuario.email ?? ''} /></label>
      <label className={labelClass}>Teléfono<input className={fieldClass} name="telefono" maxLength={20} defaultValue={editing?.usuario.telefono ?? ''} /></label>
      <label className={labelClass}>Carga máxima<input className={fieldClass} name="cargaMax" type="number" min={1} max={20} required defaultValue={editing?.cargaMax ?? 5} /></label>
      {!editing && <p className="text-xs text-muted-foreground">Se generará una contraseña temporal de un solo uso y se mostrará al guardar.</p>}
      <label className={checkClass}><input className="size-3.5 accent-primary" name="disponible" type="checkbox" defaultChecked={editing?.disponible ?? true} />Disponible para asignaciones</label>
      <fieldset>
        <legend className={`${labelClass} mb-1`}>Especialidades</legend>
        {specialties.length === 0 ? <p className={mutedClass}>No hay especialidades disponibles.</p> : specialties.filter((specialty) => specialty.activo || selected.includes(specialty.id)).map((specialty) => (
          <label className={checkClass} key={specialty.id}>
            <input className="size-3.5 accent-primary" type="checkbox" checked={selected.includes(specialty.id)} disabled={!specialty.activo && !selected.includes(specialty.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, specialty.id] : current.filter((id) => id !== specialty.id))} />
            {specialty.nombre}
            {!specialty.activo && <span className="text-xs text-muted-foreground">(inactiva; desmárcala para quitarla)</span>}
          </label>
        ))}
      </fieldset>
      {formError && <p role="alert" className="aviso aviso-error">{formError}</p>}
      <FormActions editing={!!editing} onCancel={onCancel} />
    </form>
  );
}

function CatalogForm({ editing, specialties, onSave, onCancel, kind }: PanelFormProps<Catalogo> & { kind: CatalogSection }) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Record<string, unknown> = { nombre: form.get('nombre') };
    if (kind === 'categorias') values.especialidadId = Number(form.get('especialidadId'));
    if (kind === 'prioridades') values.horasSla = Number(form.get('horasSla'));
    try { await onSave(values); } catch { /* The resource panel displays the API error. */ }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={labelClass}>Nombre<input className={fieldClass} name="nombre" required maxLength={kind === 'prioridades' ? 20 : 80} defaultValue={editing?.nombre ?? ''} /></label>
      {kind === 'categorias' && (
        <label className={labelClass}>Especialidad requerida
          <select className={fieldClass} name="especialidadId" required defaultValue={editing?.especialidadId ?? ''}>
            <option value="" disabled>Selecciona una especialidad</option>
            {specialties.filter((specialty) => specialty.activo).map((specialty) => <option value={specialty.id} key={specialty.id}>{specialty.nombre}</option>)}
          </select>
        </label>
      )}
      {kind === 'prioridades' && <label className={labelClass}>Horas SLA<input className={fieldClass} name="horasSla" type="number" min={1} required defaultValue={editing?.horasSla ?? 24} /></label>}
      <FormActions editing={!!editing} onCancel={onCancel} />
    </form>
  );
}

function FormActions({ editing, onCancel }: { editing: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2 pt-2">
      <Button type="submit">{editing ? 'Guardar cambios' : 'Crear'}</Button>
      {editing && <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>}
    </div>
  );
}

function ClienteTable(items: Cliente[], actions: ItemActions<Cliente>) {
  return (
    <>
      <thead><tr className="border-b"><th className={thClass}>Cliente</th><th className={thClass}>RUC</th><th className={thClass}>Sedes</th><th className={thClass}>Estado</th><th className={`${thClass} text-right`}>Acciones</th></tr></thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} className={trClass}>
            <td className={tdClass}><span className="font-medium">{item.razonSocial}</span><span className="ml-2 text-muted-foreground">{item.usuario.nombre} · {item.usuario.email}</span></td>
            <td className={`${tdClass} font-mono text-xs`}>{item.ruc}</td><td className={tdClass}>{item.sedes.length}</td>
            <td className={tdClass}><Status active={item.activo} /></td>
            <td className={tdClass}><RowActions item={item} active={item.activo} actions={actions} /></td>
          </tr>
        ))}
      </tbody>
    </>
  );
}

function TecnicoTable(items: Tecnico[], actions: ItemActions<Tecnico>) {
  return (
    <>
      <thead><tr className="border-b"><th className={thClass}>Técnico</th><th className={thClass}>Especialidades</th><th className={thClass}>Disponibilidad / carga máx.</th><th className={thClass}>Estado</th><th className={`${thClass} text-right`}>Acciones</th></tr></thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} className={trClass}>
            <td className={tdClass}><span className="font-medium">{item.usuario.nombre}</span><span className="ml-2 text-muted-foreground">{item.usuario.email}</span></td>
            <td className={tdClass}>{item.especialidades.map(({ especialidad }) => especialidad.nombre).join(', ') || '—'}</td>
            <td className={tdClass}>{item.disponible ? 'Disponible' : 'No disponible'} · {item.cargaMax}</td>
            <td className={tdClass}><Status active={item.usuario.activo} /></td>
            <td className={tdClass}><RowActions item={item} active={item.usuario.activo} actions={actions} /></td>
          </tr>
        ))}
      </tbody>
    </>
  );
}

function CatalogTable(items: Catalogo[], actions: ItemActions<Catalogo>, kind: CatalogSection) {
  return (
    <>
      <thead><tr className="border-b"><th className={thClass}>Nombre</th>{kind === 'categorias' && <th className={thClass}>Especialidad</th>}{kind === 'prioridades' && <th className={thClass}>Horas SLA</th>}<th className={thClass}>Estado</th><th className={`${thClass} text-right`}>Acciones</th></tr></thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} className={trClass}>
            <td className={tdClass}>{item.nombre}</td>
            {kind === 'categorias' && <td className={tdClass}>{item.especialidad?.nombre ?? '—'}</td>}
            {kind === 'prioridades' && <td className={tdClass}>{item.horasSla}</td>}
            <td className={tdClass}><Status active={item.activo} /></td>
            <td className={tdClass}><RowActions item={item} active={item.activo} actions={actions} /></td>
          </tr>
        ))}
      </tbody>
    </>
  );
}

function RowActions<T extends { id: number }>({ item, active, actions }: { item: T; active: boolean; actions: ItemActions<T> }) {
  return (
    <div className="flex justify-end gap-0.5">
      <Button type="button" size="sm" variant="ghost" className="px-2 max-md:h-9" onClick={() => actions.onEdit(item)}>Editar</Button>
      <Button type="button" size="sm" variant="ghost" className="px-2 text-muted-foreground max-md:h-9" onClick={() => actions.onToggle(item)}>{active ? 'Inactivar' : 'Activar'}</Button>
      <Button type="button" size="sm" variant="ghost" className="px-2 text-[var(--tone-danger-fg)] max-md:h-9" onClick={() => actions.onDelete(item)}>Eliminar</Button>
    </div>
  );
}

export default function AdminPage() {
  const { token } = useAuth();
  const [section, setSection] = useState<MainSection>('clientes');
  const [catalogSection, setCatalogSection] = useState<CatalogSection>('especialidades');
  const [specialties, setSpecialties] = useState<Especialidad[]>([]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const params = new URLSearchParams({ page: '1', limit: '100' });
    apiRequest<ApiList<Especialidad>>(`/especialidades?${params.toString()}`)
      .then((result) => { if (active) setSpecialties(result.data); })
      .catch(() => { if (active) setSpecialties([]); });
    return () => { active = false; };
  }, [token]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-lg font-semibold tracking-tight">Administración</h1>
        <p className={mutedClass}>Clientes, técnicos y catálogos: registros, especialidades y parámetros operativos.</p>
      </header>

      <nav className="flex gap-1 border-b" aria-label="Secciones de administración">
        {([['clientes', 'Clientes'], ['tecnicos', 'Técnicos'], ['catalogos', 'Catálogos']] as const).map(([key, label]) => (
          <button key={key} type="button" aria-current={section === key ? 'page' : undefined} className={`${tabClass} ${section === key ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`} onClick={() => setSection(key)}>{label}</button>
        ))}
      </nav>

      <div hidden={section !== 'clientes'} className={section === 'clientes' ? 'tab-panel-enter' : undefined}>
        <ResourcePanel<Cliente>
          token={token} isActive={section === 'clientes'} endpoint="/clientes" title="Clientes" description="Cuentas, RUC y sedes registradas."
          specialties={specialties} getActive={(item) => item.activo} renderTable={ClienteTable}
          renderForm={(props) => <ClienteForm key={props.editing?.id ?? 'new-client'} {...props} />}
        />
      </div>
      <div hidden={section !== 'tecnicos'} className={section === 'tecnicos' ? 'tab-panel-enter' : undefined}>
        <ResourcePanel<Tecnico>
          token={token} isActive={section === 'tecnicos'} endpoint="/tecnicos" title="Técnicos" description="Especialidades, disponibilidad y carga máxima."
          specialties={specialties} getActive={(item) => item.usuario.activo} renderTable={TecnicoTable}
          renderForm={(props) => <TecnicoForm key={props.editing?.id ?? 'new-tech'} {...props} />}
        />
      </div>
      <section hidden={section !== 'catalogos'} className={section === 'catalogos' ? 'tab-panel-enter space-y-4' : 'space-y-4'}>
        <nav className="flex flex-wrap gap-1" aria-label="Catálogos">
          {([['especialidades', 'Especialidades'], ['categorias', 'Categorías'], ['prioridades', 'Parámetros SLA']] as const).map(([key, label]) => (
            <button key={key} type="button" aria-current={catalogSection === key ? 'page' : undefined} className={`${segmentClass} ${catalogSection === key ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'}`} onClick={() => setCatalogSection(key)}>{label}</button>
          ))}
        </nav>
        {(['especialidades', 'categorias', 'prioridades'] as const).map((catalog) => (
          <div key={catalog} hidden={catalogSection !== catalog} className={catalogSection === catalog ? 'tab-panel-enter' : undefined}>
            <ResourcePanel<Catalogo>
              token={token} isActive={section === 'catalogos' && catalogSection === catalog}
              endpoint={`/${catalog}`}
              title={catalog === 'prioridades' ? 'Parámetros operativos' : catalog[0].toUpperCase() + catalog.slice(1)}
              description={catalog === 'categorias' ? 'Cada categoría pertenece a una especialidad.' : catalog === 'prioridades' ? 'Prioridades y horas objetivo de servicio (SLA).' : 'Especialidades disponibles para asignación.'}
              specialties={specialties} getActive={(item) => item.activo}
              renderTable={(items, actions) => CatalogTable(items, actions, catalog)}
              renderForm={(props) => <CatalogForm key={`${catalog}-${props.editing?.id ?? 'new'}`} {...props} kind={catalog} />}
            />
          </div>
        ))}
      </section>
    </div>
  );
}
