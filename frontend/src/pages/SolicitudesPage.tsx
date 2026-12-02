import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { ApiRequestError } from '@/api/admin';
import { listarSolicitudes, type EstadoCodigo, type Solicitud } from '@/api/solicitudes';
import { useAuth } from '@/auth/AuthContext';
import Pildora from '@/components/Pildora';
import { Button } from '@/components/ui/button';
import { ESTADOS, PLAZOS, fechaHora, tonoPrioridad } from '@/lib/solicitudes';

const LIMITE = 10;
// .campo fija width:100%; el ancho lo pone cada <label>.
const fecha = 'flex w-44 items-center gap-2 text-xs text-muted-foreground max-md:w-full';
const celda = 'whitespace-nowrap px-2.5';
const TITULOS = { cliente: 'Mis solicitudes', tecnico: 'Asignadas a mí', coordinador: 'Solicitudes', admin: 'Solicitudes' };
const vacio = { q: '', estado: '', desde: '', hasta: '' };

// Se vuelve a montar al cambiar ?estado= (por ejemplo, del inicio a Solicitudes) para no arrastrar filtros viejos.
export default function SolicitudesRuta() {
  return <SolicitudesPage key={useSearchParams()[0].get('estado') ?? ''} />;
}

function SolicitudesPage() {
  const { user } = useAuth();
  const rol = user?.rol ?? 'cliente';
  // Los enlaces del inicio llegan filtrados por estado (?estado=registrada).
  const estadoInicial = useSearchParams()[0].get('estado') ?? '';
  const [borrador, setBorrador] = useState({ ...vacio, estado: estadoInicial });
  const [filtros, setFiltros] = useState({ ...vacio, estado: estadoInicial });
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Solicitud[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    const params = new URLSearchParams({ page: String(page), limit: String(LIMITE) });
    for (const [clave, valor] of Object.entries(filtros)) if (valor) params.set(clave, valor);
    queueMicrotask(() => {
      if (!activo) return;
      setLoading(true);
      listarSolicitudes(params)
        .then((r) => { if (activo) { setItems(r.data); setTotal(r.meta.total); setError(''); } })
        .catch((e: unknown) => { if (activo) setError(e instanceof ApiRequestError ? e.message : 'No se pudieron cargar las solicitudes.'); })
        .finally(() => { if (activo) setLoading(false); });
    });
    return () => { activo = false; };
  }, [filtros, page, intento]);

  function aplicar(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setFiltros(borrador);
  }
  const hayFiltros = Object.values(filtros).some(Boolean);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold tracking-tight">{TITULOS[rol]}</h1>
        {(rol === 'cliente' || rol === 'coordinador') && (
          <Button asChild><Link to="/solicitudes/nueva"><Plus strokeWidth={1.75} className="size-4" aria-hidden="true" />Nueva solicitud</Link></Button>
        )}
      </header>

      <form onSubmit={aplicar} className="flex flex-wrap items-center gap-2" aria-label="Filtros de solicitudes">
        <label className="w-64 max-md:w-full">
          <span className="sr-only">Buscar</span>
          <input className="campo" placeholder="Código, equipo o descripción" value={borrador.q} onChange={(e) => setBorrador({ ...borrador, q: e.target.value })} />
        </label>
        <label className="w-52 max-md:w-full">
          <span className="sr-only">Estado</span>
          <select className="campo" value={borrador.estado} onChange={(e) => setBorrador({ ...borrador, estado: e.target.value })}>
            <option value="">Todos los estados</option>
            {(Object.keys(ESTADOS) as EstadoCodigo[]).map((codigo) => <option key={codigo} value={codigo}>{ESTADOS[codigo].nombre}</option>)}
          </select>
        </label>
        <label className={fecha}>Desde
          <input type="date" className="campo min-w-0 flex-1" value={borrador.desde} max={borrador.hasta || undefined} onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })} />
        </label>
        <label className={fecha}>Hasta
          <input type="date" className="campo min-w-0 flex-1" value={borrador.hasta} min={borrador.desde || undefined} onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })} />
        </label>
        <Button type="submit" variant="outline">Filtrar</Button>
        {hayFiltros && <Button type="button" variant="ghost" onClick={() => { setBorrador(vacio); setFiltros(vacio); setPage(1); }}>Limpiar</Button>}
      </form>

      <div className="overflow-hidden rounded-xl border bg-card">
        {error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>{error}</span>
            <Button type="button" variant="outline" onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>
          </div>
        ) : loading && !items.length ? (
          <p role="status" className="px-4 py-3 text-sm text-muted-foreground">Cargando solicitudes…</p>
        ) : !items.length ? (
          <div className="px-4 py-8 text-sm">
            <p className="font-medium">{hayFiltros ? 'Ninguna solicitud coincide con los filtros.' : 'Todavía no hay solicitudes.'}</p>
            <p className="mt-1 text-muted-foreground">
              {hayFiltros ? 'Prueba con otros filtros o límpialos.' : rol === 'tecnico' ? 'Aquí verás las solicitudes que te asignen.' : 'Cuando se registre una, aparecerá aquí.'}
            </p>
          </div>
        ) : (
          <>
            {/* En celular, tarjetas: estado y plazo a la vista sin deslizar la tabla de lado. */}
            <ul className="divide-y md:hidden" aria-busy={loading}>
              {items.map((s) => (
                <li key={s.id}>
                  <Link to={`/solicitudes/${s.id}`} className="block space-y-1.5 px-4 py-3 hover:bg-accent/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-accent-text">{s.codigo}</span>
                      <Pildora tono={ESTADOS[s.estado].tono}>{ESTADOS[s.estado].nombre}</Pildora>
                    </div>
                    <p className="text-sm font-medium">{s.equipo}</p>
                    <p className="text-xs text-muted-foreground">{rol !== 'cliente' && `${s.cliente.razonSocial} · `}{s.categoria.nombre}{rol !== 'tecnico' && ` · ${s.tecnico?.nombre ?? 'Sin asignar'}`}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Pildora tono={tonoPrioridad(s.prioridad)}>{s.prioridad}</Pildora>
                      {s.estadoPlazo && <Pildora tono={PLAZOS[s.estadoPlazo].tono}>{PLAZOS[s.estadoPlazo].nombre}</Pildora>}
                      <span className="font-mono text-xs text-muted-foreground">{fechaHora(s.fechaLimite)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[56rem] text-left text-sm" aria-busy={loading}>
                <thead className="border-b text-xs text-muted-foreground">
                  <tr className="h-8">
                    <th className={`${celda} font-medium`}>Código</th>
                    <th className={`${celda} font-medium`}>Equipo</th>
                    {rol !== 'cliente' && <th className={`${celda} font-medium`}>Cliente</th>}
                    <th className={`${celda} font-medium`}>Estado</th>
                    <th className={`${celda} font-medium`}>Prioridad</th>
                    <th className={`${celda} font-medium`}>Plazo</th>
                    {rol !== 'tecnico' && <th className={`${celda} font-medium`}>Técnico</th>}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((s) => (
                    <tr key={s.id} className="h-9 hover:bg-accent/50">
                      <td className={`${celda} font-mono text-xs`}><Link className="text-accent-text hover:underline" to={`/solicitudes/${s.id}`}>{s.codigo}</Link></td>
                      <td className={`${celda} max-w-44 truncate`}><span className="font-medium">{s.equipo}</span><span className="ml-2 text-muted-foreground">{s.categoria.nombre} · {s.sede.nombre}</span></td>
                      {rol !== 'cliente' && <td className={`${celda} max-w-36 truncate`}>{s.cliente.razonSocial}</td>}
                      <td className={celda}><Pildora tono={ESTADOS[s.estado].tono}>{ESTADOS[s.estado].nombre}</Pildora></td>
                      <td className={celda}><Pildora tono={tonoPrioridad(s.prioridad)}>{s.prioridad}</Pildora></td>
                      <td className={celda}>
                        <span className="flex items-center gap-2">
                          {s.estadoPlazo && <Pildora tono={PLAZOS[s.estadoPlazo].tono}>{PLAZOS[s.estadoPlazo].nombre}</Pildora>}
                          <span className="font-mono text-xs text-muted-foreground">{fechaHora(s.fechaLimite)}</span>
                        </span>
                      </td>
                      {rol !== 'tecnico' && <td className={`${celda} max-w-40 truncate`}>{s.tecnico?.nombre ?? <span className="text-muted-foreground">Sin asignar</span>}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {total > LIMITE && (
        <nav className="flex items-center justify-between gap-3" aria-label="Paginación">
          <span className="tnum text-xs text-muted-foreground">Página {page} de {Math.ceil(total / LIMITE)} · {total} solicitudes</span>
          <span className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>Anterior</Button>
            <Button type="button" variant="outline" size="sm" disabled={page * LIMITE >= total || loading} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
          </span>
        </nav>
      )}
    </>
  );
}
