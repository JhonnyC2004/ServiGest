import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ChevronLeft, Paperclip } from 'lucide-react';
import { ApiRequestError } from '@/api/admin';
import {
  asignarTecnico, cambiarEstado, descargarAdjunto, listarAdjuntos, listarCategorias, obtenerCarga, obtenerHistorial, obtenerSolicitud, problemaAdjunto, subirAdjunto,
  type Adjunto, type CargaTecnico, type EventoHistorial, type Solicitud,
} from '@/api/solicitudes';
import { useAuth } from '@/auth/AuthContext';
import type { AvisoEnVivo } from '@/api/notificaciones';
import { EVENTO_NOTIFICACION } from '@/components/Campana';
import Modal from '@/components/Modal';
import Pildora from '@/components/Pildora';
import { Button } from '@/components/ui/button';
import { ESTADOS, ESTADOS_ASIGNABLES, PLAZOS, accionesPara, fechaHora, tonoPrioridad, venceEn, type Accion } from '@/lib/solicitudes';

const mensajeDe = (e: unknown) => (e instanceof ApiRequestError ? e.message : 'No se pudo completar la acción.');
const volver = 'inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:min-h-9';
const seccion = 'text-sm font-medium';
const archivo = 'block w-full text-sm text-muted-foreground file:mr-3 file:h-7 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-input file:bg-transparent file:px-3 file:text-sm file:font-medium file:text-foreground hover:file:bg-accent max-md:file:h-9';

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid min-h-8 grid-cols-[6rem_minmax(0,1fr)] items-center gap-2 text-sm">
      <dt className="text-faint">{titulo}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

// Porcentaje del plazo consumido (registro → fecha límite) y texto de lo que falta.
function avancePlazo(s: Solicitud) {
  const inicio = new Date(s.createdAt).getTime();
  const fin = new Date(s.fechaLimite).getTime();
  const ahora = Date.now();
  const usado = fin > inicio ? Math.round(Math.min(100, Math.max(0, ((ahora - inicio) / (fin - inicio)) * 100))) : 100;
  return { usado, falta: ahora < fin ? venceEn(s.fechaLimite, ahora) : '' };
}

export default function SolicitudDetallePage() {
  const id = Number(useParams().id);
  const { user } = useAuth();
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  const [solicitud, setSolicitud] = useState<Solicitud | null>(null);
  const [historial, setHistorial] = useState<EventoHistorial[]>([]);
  const [error, setError] = useState('');
  const [errorAccion, setErrorAccion] = useState<{ mensaje: string; conflicto: boolean } | null>(null);
  const [accion, setAccion] = useState<Accion | null>(null);
  const [texto, setTexto] = useState('');
  const [asignando, setAsignando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [s, h] = await Promise.all([obtenerSolicitud(id), obtenerHistorial(id)]);
      setSolicitud(s);
      setHistorial(h);
      setError('');
    } catch (e) {
      setError(e instanceof ApiRequestError && e.code === 'NO_ENCONTRADO' ? 'La solicitud no existe o no tienes acceso a ella.' : mensajeDe(e));
    }
  }, [id]);

  useEffect(() => { queueMicrotask(() => { void cargar(); }); }, [cargar]);

  // Si otra persona cambia esta solicitud, el aviso SSE la recarga sin que el usuario refresque.
  useEffect(() => {
    const alAviso = (e: Event) => { if ((e as CustomEvent<AvisoEnVivo>).detail.solicitudId === id) void cargar(); };
    window.addEventListener(EVENTO_NOTIFICACION, alAviso);
    return () => window.removeEventListener(EVENTO_NOTIFICACION, alAviso);
  }, [cargar, id]);

  async function ejecutar(objetivo: Accion, contenido?: string) {
    if (!solicitud) return;
    setGuardando(true);
    setErrorAccion(null);
    try {
      const extra = objetivo.pide === 'resolucion' ? { resolucion: contenido } : objetivo.pide ? { comentario: contenido } : {};
      setSolicitud(await cambiarEstado(solicitud.id, { estado: objetivo.estado, version: solicitud.version, ...extra }));
      setHistorial(await obtenerHistorial(solicitud.id));
      setAccion(null);
    } catch (e) {
      setAccion(null);
      setErrorAccion({ mensaje: mensajeDe(e), conflicto: e instanceof ApiRequestError && e.code === 'CONFLICTO_VERSION' });
    } finally {
      setGuardando(false);
    }
  }

  function enviarAccion(event: FormEvent) {
    event.preventDefault();
    if (accion && texto.trim()) void ejecutar(accion, texto.trim());
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert" className="aviso aviso-error">{error}</p>
        <Button asChild variant="outline"><Link to="/solicitudes">Volver a solicitudes</Link></Button>
      </div>
    );
  }
  if (!solicitud || !user) return <p role="status" className="text-sm text-muted-foreground">Cargando solicitud…</p>;

  const acciones = accionesPara(solicitud, user.rol);
  const puedeAsignar = user.rol === 'coordinador' && ESTADOS_ASIGNABLES.includes(solicitud.estado);
  const estado = ESTADOS[solicitud.estado];
  const plazo = solicitud.estadoPlazo && PLAZOS[solicitud.estadoPlazo];
  const avance = solicitud.resolvedAt ? null : avancePlazo(solicitud);

  return (
    <>
      {/* En celular: cabecera, propiedades y luego el contenido. En escritorio el panel va a la derecha. */}
      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <header>
            <Link to="/solicitudes" className={volver}><ChevronLeft strokeWidth={1.75} className="size-4" aria-hidden="true" />Solicitudes</Link>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-faint">{solicitud.codigo}</span>
              <Pildora tono={estado.tono}>{estado.nombre}</Pildora>
            </div>
            <h1 className="mt-1.5 text-[20px] leading-7 font-semibold tracking-tight text-balance">{solicitud.equipo}</h1>
          </header>

          {aviso && <p role="status" className="aviso aviso-ok">{aviso}</p>}
          {errorAccion && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 aviso aviso-error">
              <span>{errorAccion.mensaje}</span>
              {errorAccion.conflicto && <Button type="button" variant="outline" onClick={() => { setErrorAccion(null); void cargar(); }}>Recargar solicitud</Button>}
            </div>
          )}

          {(acciones.length > 0 || puedeAsignar) && (
            <div className="flex flex-wrap gap-2" aria-label="Acciones">
              {puedeAsignar && (
                <Button type="button" onClick={() => setAsignando(true)} disabled={guardando}>
                  {solicitud.tecnico ? 'Reasignar técnico' : 'Asignar técnico'}
                </Button>
              )}
              {acciones.map((a, i) => (
                <Button
                  key={a.estado + a.etiqueta}
                  type="button"
                  // Una sola acción principal: asignar si existe; si no, la primera de la tabla.
                  variant={a.peligro ? 'destructive' : !puedeAsignar && i === 0 ? 'default' : 'outline'}
                  disabled={guardando}
                  onClick={() => { if (a.pide) { setTexto(''); setAccion(a); } else void ejecutar(a); }}
                >
                  {a.etiqueta}
                </Button>
              ))}
            </div>
          )}
        </div>

        <aside aria-label="Propiedades" className="space-y-5 lg:sticky lg:top-6 lg:row-span-2 lg:self-start lg:border-l lg:pl-6 max-lg:border-y max-lg:py-4">
          <dl className="max-lg:grid max-lg:gap-x-6 max-lg:sm:grid-cols-2">
            <Dato titulo="Estado"><Pildora tono={estado.tono}>{estado.nombre}</Pildora></Dato>
            <Dato titulo="Prioridad"><Pildora tono={tonoPrioridad(solicitud.prioridad)}>{solicitud.prioridad}</Pildora></Dato>
            <Dato titulo="Técnico">{solicitud.tecnico?.nombre ?? <span className="text-muted-foreground">Sin asignar</span>}</Dato>
            <Dato titulo="Categoría">{solicitud.categoria.nombre}</Dato>
            {user.rol !== 'cliente' && <Dato titulo="Cliente">{solicitud.cliente.razonSocial}</Dato>}
            <Dato titulo="Sede">{solicitud.sede.nombre}</Dato>
            <Dato titulo="Registrada"><span className="font-mono text-xs">{fechaHora(solicitud.createdAt)}</span></Dato>
            <Dato titulo="Fecha límite"><span className="font-mono text-xs">{fechaHora(solicitud.fechaLimite)}</span></Dato>
            {solicitud.resolvedAt && <Dato titulo="Resuelta"><span className="font-mono text-xs">{fechaHora(solicitud.resolvedAt)}</span></Dato>}
            {solicitud.closedAt && <Dato titulo="Cerrada"><span className="font-mono text-xs">{fechaHora(solicitud.closedAt)}</span></Dato>}
          </dl>

          {plazo && (
            <section aria-label="Plazo" className="border-t pt-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-medium text-faint">Plazo</h2>
                <Pildora tono={plazo.tono}>{plazo.nombre}</Pildora>
              </div>
              {avance && (
                <>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-accent" aria-hidden="true">
                    <div className="h-full rounded-full" style={{ width: `${avance.usado}%`, background: `var(--tone-${plazo.tono}-dot)` }} />
                  </div>
                  <p className="tnum mt-2 flex justify-between gap-2 text-xs text-muted-foreground">
                    <span>Lleva {avance.usado} % del plazo</span>
                    {avance.falta && <span>{avance.falta}</span>}
                  </p>
                </>
              )}
            </section>
          )}
        </aside>

        <div className="min-w-0 space-y-8">
          <p className="max-w-[68ch] whitespace-pre-line text-sm">{solicitud.descripcion}</p>

          {solicitud.resolucion && (
            <section className="space-y-2">
              <h2 className={seccion}>Resolución</h2>
              <p className="max-w-[68ch] whitespace-pre-line text-sm">{solicitud.resolucion}</p>
            </section>
          )}

          <Adjuntos
            solicitudId={solicitud.id}
            puedeSubir={['coordinador', 'cliente'].includes(user.rol) && !['cerrada', 'cancelada'].includes(solicitud.estado)}
          />

          <section className="space-y-3">
            <h2 className={seccion}>Historial</h2>
            <ol>
              {historial.map((h) => (
                <li key={h.id} className="relative pb-4 pl-6 before:absolute before:top-3 before:-bottom-1 before:left-[5px] before:w-px before:bg-border last:pb-0 last:before:hidden">
                  <span aria-hidden="true" className="absolute top-[7px] left-0.5 size-[7px] rounded-full ring-4 ring-background" style={{ background: `var(--tone-${ESTADOS[h.estadoNuevo].tono}-dot)` }} />
                  <p className="text-sm font-medium">
                    {h.estadoAnterior ? `${ESTADOS[h.estadoAnterior].nombre} → ${ESTADOS[h.estadoNuevo].nombre}` : `${ESTADOS[h.estadoNuevo].nombre}`}
                  </p>
                  <p className="text-xs text-muted-foreground">{h.usuario} · <span className="font-mono">{fechaHora(h.fecha)}</span></p>
                  {h.comentario && <p className="mt-2 max-w-[68ch] rounded-xl border bg-card px-3 py-2 text-sm whitespace-pre-line">{h.comentario}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <Modal open={Boolean(accion)} title={accion?.etiqueta ?? ''} onClose={() => setAccion(null)}>
        <form onSubmit={enviarAccion} className="space-y-4">
          <label className="block text-sm font-medium">
            {accion?.pide === 'resolucion' ? 'Resolución' : 'Comentario'}
            <textarea className="campo mt-1.5" rows={5} maxLength={accion?.pide === 'resolucion' ? 4000 : 1000} value={texto} onChange={(e) => setTexto(e.target.value)} required autoFocus />
          </label>
          {accion?.ayuda && <p className="text-xs text-muted-foreground">{accion.ayuda}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAccion(null)}>Volver</Button>
            <Button type="submit" variant={accion?.peligro ? 'destructive' : 'default'} disabled={guardando || !texto.trim()}>{guardando ? 'Guardando…' : accion?.etiqueta}</Button>
          </div>
        </form>
      </Modal>

      {asignando && (
        <AsignarModal
          solicitud={solicitud}
          onClose={() => setAsignando(false)}
          onAsignada={(s) => { setSolicitud(s); setAsignando(false); void obtenerHistorial(s.id).then(setHistorial); }}
        />
      )}
    </>
  );
}

function AsignarModal({ solicitud, onClose, onAsignada }: { solicitud: Solicitud; onClose: () => void; onAsignada: (s: Solicitud) => void }) {
  const [tecnicos, setTecnicos] = useState<CargaTecnico[] | null>(null);
  const [especialidadId, setEspecialidadId] = useState<number | null>(null);
  const [tecnicoId, setTecnicoId] = useState(0);
  const [justificacion, setJustificacion] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const reasignacion = Boolean(solicitud.tecnico);

  useEffect(() => {
    // La especialidad requerida está en la categoría; se lee de /categorias.
    Promise.all([obtenerCarga(), listarCategorias()])
      .then(([t, categorias]) => {
        setTecnicos(t);
        setEspecialidadId(categorias.find((c) => c.id === solicitud.categoria.id)?.especialidadId ?? null);
      })
      .catch((e: unknown) => setError(mensajeDe(e)));
  }, [solicitud.categoria.id]);

  // Mismas tres condiciones que valida la API (regla 5): especialidad, disponibilidad y cupo.
  const motivo = (t: CargaTecnico) => (!t.especialidades.some((e) => e.id === especialidadId) ? 'Sin especialidad'
    : !t.disponible ? 'No disponible' : t.activas.length >= t.cargaMax ? 'Sin cupo' : '');
  const apto = (t: CargaTecnico) => !motivo(t);
  const ordenados = [...(tecnicos ?? [])].sort((a, b) => Number(apto(b)) - Number(apto(a)));

  async function enviar(event: FormEvent) {
    event.preventDefault();
    setGuardando(true);
    setError('');
    try {
      onAsignada(await asignarTecnico(solicitud.id, { tecnicoId, ...(reasignacion ? { justificacion: justificacion.trim() } : {}) }));
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal open title={reasignacion ? 'Reasignar técnico' : 'Asignar técnico'} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Se requiere la especialidad de <strong className="font-medium text-foreground">{solicitud.categoria.nombre}</strong>, disponibilidad y carga por debajo del máximo. La API vuelve a validarlo al confirmar.
        </p>
        {error && <p role="alert" className="aviso aviso-error">{error}</p>}
        {!tecnicos ? <p role="status" className="text-sm text-muted-foreground">Cargando técnicos…</p> : (
          <fieldset className="max-h-72 divide-y overflow-y-auto rounded-md border">
            <legend className="sr-only">Técnicos</legend>
            {ordenados.map((t) => (
              <label key={t.id} className={`flex min-h-11 items-center justify-between gap-3 px-3 py-1.5 text-sm has-checked:bg-accent ${apto(t) ? 'cursor-pointer hover:bg-accent/50' : 'opacity-60'}`}>
                <span className="flex items-center gap-2.5">
                  <input type="radio" name="tecnico" className="accent-primary" value={t.id} checked={tecnicoId === t.id} disabled={!apto(t) || t.id === solicitud.tecnico?.id} onChange={() => setTecnicoId(t.id)} />
                  <span><span className="font-medium">{t.nombre}</span><span className="block text-xs text-muted-foreground">{t.especialidades.map((e) => e.nombre).join(', ')}</span></span>
                </span>
                <span className="text-right text-xs text-muted-foreground">
                  <span className="tnum block">{t.activas.length} / {t.cargaMax} activas</span>
                  {t.id === solicitud.tecnico?.id ? 'Actual' : motivo(t) || 'Apto'}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {reasignacion && (
          <label className="block text-sm font-medium">Justificación
            <textarea className="campo mt-1.5" rows={3} maxLength={1000} value={justificacion} onChange={(e) => setJustificacion(e.target.value)} required />
          </label>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Volver</Button>
          <Button type="submit" disabled={guardando || !tecnicoId || (reasignacion && !justificacion.trim())}>{guardando ? 'Guardando…' : 'Confirmar'}</Button>
        </div>
      </form>
    </Modal>
  );
}

const kb = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

function Adjuntos({ solicitudId, puedeSubir }: { solicitudId: number; puedeSubir: boolean }) {
  const [lista, setLista] = useState<Adjunto[] | null>(null);
  const [error, setError] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  const cargar = useCallback(() => listarAdjuntos(solicitudId).then(setLista).catch((e: unknown) => setError(mensajeDe(e))), [solicitudId]);
  useEffect(() => { queueMicrotask(() => { void cargar(); }); }, [cargar]);

  async function elegir(archivos: FileList | null) {
    if (!archivos?.length || !lista) return;
    setError('');
    setSubiendo(true);
    let subidos = lista.length;
    const problemas: string[] = [];
    for (const archivo of Array.from(archivos)) {
      const problema = problemaAdjunto(archivo, subidos);
      if (problema) { problemas.push(problema); continue; }
      try { await subirAdjunto(solicitudId, archivo); subidos += 1; } catch (e) { problemas.push(`${archivo.name}: ${mensajeDe(e)}`); }
    }
    setError(problemas.join(' '));
    setSubiendo(false);
    void cargar();
  }

  return (
    <section className="space-y-3">
      <h2 className={seccion}>Adjuntos</h2>
      {error && <p role="alert" className="aviso aviso-error">{error}</p>}
      {!lista ? <p role="status" className="text-sm text-muted-foreground">Cargando adjuntos…</p> : !lista.length ? (
        <p className="text-sm text-muted-foreground">No hay archivos adjuntos.</p>
      ) : (
        <ul className="divide-y border-y">
          {lista.map((a) => (
            <li key={a.id} className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 py-1 text-sm">
              <button type="button" className="inline-flex min-w-0 items-center gap-2 rounded-sm text-left text-accent-text hover:underline max-md:min-h-9" onClick={() => { void descargarAdjunto(solicitudId, a).catch((e: unknown) => setError(mensajeDe(e))); }}>
                <Paperclip strokeWidth={1.75} className="size-4 shrink-0 text-faint" aria-hidden="true" />
                <span className="break-all">{a.nombre}</span>
              </button>
              <span className="text-xs text-muted-foreground">{kb(a.tamano)} · {a.subidoPor} · <span className="font-mono">{fechaHora(a.createdAt)}</span></span>
            </li>
          ))}
        </ul>
      )}
      {puedeSubir && (
        <label className="block text-sm">
          <span className="font-medium">Adjuntar archivos</span>
          <span className="block text-xs text-muted-foreground">PDF, PNG, JPG, WEBP o TXT · hasta 5 MB cada uno · máximo 5 por solicitud</span>
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
            disabled={subiendo || !lista || lista.length >= 5}
            className={`${archivo} mt-2`}
            onChange={(e) => { void elegir(e.target.files); e.target.value = ''; }}
          />
          {subiendo && <span role="status" className="mt-1 block text-xs text-muted-foreground">Subiendo…</span>}
        </label>
      )}
    </section>
  );
}
