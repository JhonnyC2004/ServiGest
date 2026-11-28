import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiRequestError } from '@/api/admin';
import { listarNotificaciones, marcarLeida, marcarTodas, type Notificacion } from '@/api/notificaciones';
import { EVENTO_NOTIFICACION } from '@/components/Campana';
import { Button } from '@/components/ui/button';
import { fechaHora } from '@/lib/solicitudes';

const LIMITE = 20;

export default function NotificacionesPage() {
  const navigate = useNavigate();
  const [soloNoLeidas, setSoloNoLeidas] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Notificacion[] | null>(null);
  const [total, setTotal] = useState(0);
  const [noLeidas, setNoLeidas] = useState(0);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      const r = await listarNotificaciones(`page=${page}&limit=${LIMITE}${soloNoLeidas ? '&leida=false' : ''}`);
      setItems(r.data);
      setTotal(r.meta.total);
      setNoLeidas(r.meta.noLeidas);
      setError('');
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : 'No se pudieron cargar las notificaciones.');
    }
  }, [page, soloNoLeidas]);

  useEffect(() => { queueMicrotask(() => { void cargar(); }); }, [cargar]);
  // Llegan avisos nuevos por SSE mientras la página está abierta.
  useEffect(() => {
    const alAviso = () => { void cargar(); };
    window.addEventListener(EVENTO_NOTIFICACION, alAviso);
    return () => window.removeEventListener(EVENTO_NOTIFICACION, alAviso);
  }, [cargar]);

  async function abrir(n: Notificacion) {
    if (!n.leida) await marcarLeida(n.id).catch(() => undefined);
    if (n.solicitudId) navigate(`/solicitudes/${n.solicitudId}`);
    else void cargar();
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Tus avisos</h1>
          <p className="tnum mt-0.5 text-sm text-muted-foreground">{noLeidas ? `${noLeidas} sin leer` : 'Estás al día'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={soloNoLeidas ? 'default' : 'outline'} aria-pressed={soloNoLeidas} onClick={() => { setSoloNoLeidas((v) => !v); setPage(1); }}>Solo no leídas</Button>
          {noLeidas > 0 && <Button type="button" variant="outline" onClick={() => { void marcarTodas().then(cargar); }}>Marcar todas como leídas</Button>}
        </div>
      </header>

      <section className="overflow-hidden rounded-xl border bg-card">
        {error ? <p role="alert" className="px-4 py-3 text-sm">{error}</p>
          : !items ? <p role="status" className="px-4 py-3 text-sm text-muted-foreground">Cargando…</p>
            : !items.length ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">{soloNoLeidas ? 'No tienes avisos sin leer.' : 'Aún no tienes notificaciones. Aquí verás los cambios de tus solicitudes.'}</p>
            ) : (
              <ul className="divide-y">
                {items.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => { void abrir(n); }} className="flex min-h-9 w-full flex-wrap items-center gap-x-3 px-4 py-1.5 text-left hover:bg-accent/50 focus-visible:-outline-offset-2 max-md:min-h-11">
                      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${n.leida ? 'bg-transparent' : 'bg-primary'}`} />
                      <span className={`min-w-0 flex-1 basis-56 text-sm ${n.leida ? 'text-muted-foreground' : 'font-medium'}`}>{n.mensaje}</span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground max-sm:pl-[18px]">{fechaHora(n.createdAt)}{n.leida ? '' : ' · sin leer'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
      </section>

      {total > LIMITE && (
        <nav className="flex items-center gap-3" aria-label="Paginación">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Anterior</Button>
          <span className="tnum text-sm text-muted-foreground">Página {page} de {Math.ceil(total / LIMITE)}</span>
          <Button type="button" variant="outline" size="sm" disabled={page * LIMITE >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
        </nav>
      )}
    </>
  );
}
