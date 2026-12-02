import { Check, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiRequestError } from '@/api/admin';
import { obtenerIndicadores, type Indicadores } from '@/api/dashboard';
import { listarCategorias, listarClientes, listarSolicitudes, listarTecnicos, type Solicitud } from '@/api/solicitudes';
import { useAuth, type AuthUser } from '@/auth/AuthContext';
import Pildora from '@/components/Pildora';
import { Button } from '@/components/ui/button';
import { ESTADOS, venceEn } from '@/lib/solicitudes';

type Contador = { etiqueta: string; valor: number | string; enlace: string; destacado?: boolean };
type Paso = { texto: string; detalle: string; enlace: string; hecho: boolean };
type Resumen = { contadores: Contador[]; pasos: Paso[]; recientes: Solicitud[]; proximas: Indicadores['proximasAVencer'] };

const TERMINADAS = ['resuelta', 'cerrada', 'cancelada'];
const contar = (lista: Solicitud[], estado: string) => lista.filter((s) => s.estado === estado).length;
const porEstado = (ind: Indicadores, estado: string) => ind.porEstado.find((e) => e.estado === estado)?.cantidad ?? 0;
const filtro = (estado: string) => `/solicitudes?estado=${estado}`;

// Pasos de docs/ux/07-onboarding.md: se marcan hechos con datos de la API, no con clics.
async function cargarResumen(user: AuthUser): Promise<Resumen> {
  if (user.rol === 'admin' || user.rol === 'coordinador') {
    const ind = await obtenerIndicadores(new URLSearchParams());
    const asignadasAlgunaVez = ['asignada', 'en_proceso', 'pendiente_info', 'resuelta', 'cerrada'].some((e) => porEstado(ind, e) > 0);
    const contadores: Contador[] = [
      { etiqueta: 'Por aprobar', valor: porEstado(ind, 'registrada'), enlace: filtro('registrada'), destacado: porEstado(ind, 'registrada') > 0 },
      { etiqueta: 'Por asignar', valor: porEstado(ind, 'aprobada'), enlace: filtro('aprobada'), destacado: porEstado(ind, 'aprobada') > 0 },
      { etiqueta: 'Por cerrar', valor: porEstado(ind, 'resuelta'), enlace: filtro('resuelta') },
      { etiqueta: 'Vencidas', valor: ind.vencidas, enlace: '/dashboard', destacado: ind.vencidas > 0 },
    ];
    if (user.rol === 'coordinador') {
      return {
        contadores,
        pasos: [
          { texto: 'Revisar las solicitudes por aprobar', detalle: 'Las registradas esperan tu aprobación.', enlace: filtro('registrada'), hecho: ind.total > porEstado(ind, 'registrada') },
          { texto: 'Conocer la carga de los técnicos', detalle: 'Mira quién tiene cupo antes de asignar.', enlace: '/tecnicos/carga', hecho: asignadasAlgunaVez },
          { texto: 'Asignar la primera solicitud', detalle: 'Desde el detalle de una solicitud aprobada.', enlace: filtro('aprobada'), hecho: asignadasAlgunaVez },
        ],
        recientes: [],
        proximas: ind.proximasAVencer,
      };
    }
    const [categorias, tecnicos, clientes] = await Promise.all([listarCategorias(), listarTecnicos(), listarClientes()]);
    return {
      contadores,
      pasos: [
        { texto: 'Revisar categorías y plazos por prioridad', detalle: 'Pestaña Catálogos de Clientes y catálogos.', enlace: '/admin', hecho: categorias.length > 0 },
        { texto: 'Crear técnicos con sus especialidades', detalle: 'Pestaña Técnicos de Clientes y catálogos.', enlace: '/admin', hecho: tecnicos.length > 0 },
        { texto: 'Crear clientes, sedes y sus usuarios', detalle: 'Pestaña Clientes de Clientes y catálogos.', enlace: '/admin', hecho: clientes.length > 0 },
      ],
      recientes: [],
      proximas: ind.proximasAVencer,
    };
  }

  // shortcut: el resumen del técnico y del cliente cuenta sus últimas 100 solicitudes; con más, usar un endpoint de conteos.
  const lista = (await listarSolicitudes(new URLSearchParams({ limit: '100' }))).data;
  const perfil = { texto: 'Completar tu teléfono en el perfil', detalle: 'Para que puedan contactarte por una solicitud.', enlace: '/perfil', hecho: Boolean(user.telefono) };
  if (user.rol === 'tecnico') {
    return {
      contadores: [
        { etiqueta: 'Por iniciar', valor: contar(lista, 'asignada'), enlace: filtro('asignada'), destacado: contar(lista, 'asignada') > 0 },
        { etiqueta: 'En proceso', valor: contar(lista, 'en_proceso'), enlace: filtro('en_proceso') },
        { etiqueta: 'Esperando al cliente', valor: contar(lista, 'pendiente_info'), enlace: filtro('pendiente_info') },
      ],
      pasos: [
        perfil,
        { texto: 'Abrir tu primera solicitud asignada', detalle: 'La encuentras en Solicitudes.', enlace: '/solicitudes', hecho: lista.length > 0 },
        { texto: 'Registrar avance o resolverla', detalle: 'Desde el detalle de la solicitud.', enlace: '/solicitudes', hecho: lista.some((s) => s.estado !== 'asignada') },
      ],
      recientes: lista.slice(0, 5),
      proximas: [],
    };
  }
  return {
    contadores: [
      { etiqueta: 'Te piden información', valor: contar(lista, 'pendiente_info'), enlace: filtro('pendiente_info'), destacado: contar(lista, 'pendiente_info') > 0 },
      { etiqueta: 'Abiertas', valor: lista.filter((s) => !TERMINADAS.includes(s.estado)).length, enlace: '/solicitudes' },
      { etiqueta: 'Resueltas', valor: contar(lista, 'resuelta') + contar(lista, 'cerrada'), enlace: filtro('cerrada') },
    ],
    pasos: [
      perfil,
      { texto: 'Registrar tu primera solicitud', detalle: 'Cuenta qué falla y en qué equipo.', enlace: '/solicitudes/nueva', hecho: lista.length > 0 },
      { texto: 'Ver su estado e historial', detalle: 'Cada cambio queda en el detalle.', enlace: '/solicitudes', hecho: lista.some((s) => s.estado !== 'registrada') },
    ],
    recientes: lista.slice(0, 5),
    proximas: [],
  };
}

function leerOculto(clave: string) {
  try { return localStorage.getItem(clave) === '1'; } catch { return false; }
}

const panel = 'overflow-hidden rounded-xl border bg-card';
const tituloPanel = 'flex h-10 items-center border-b px-4 text-sm font-semibold';
const fila = 'flex min-h-9 items-center justify-between gap-3 px-4 py-1.5 text-sm hover:bg-accent/50 max-md:min-h-11';
const enlaceCodigo = 'font-mono text-accent-text hover:underline';

function PrimerosPasos({ pasos, usuarioId }: { pasos: Paso[]; usuarioId: number }) {
  // shortcut: "Ocultar" vive en localStorage por usuario; si se borra el navegador, vuelve a aparecer.
  const clave = `servigest:primeros-pasos-ocultos:${usuarioId}`;
  const [oculto, setOculto] = useState(() => leerOculto(clave));
  const hechos = pasos.filter((p) => p.hecho).length;
  if (oculto || hechos === pasos.length) return null;
  return (
    <section className={panel}>
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <h2 className="text-sm font-semibold">Primeros pasos</h2>
        <Button type="button" variant="ghost" size="sm" className="-mr-2" onClick={() => { try { localStorage.setItem(clave, '1'); } catch { /* sin almacenamiento: solo se oculta ahora */ } setOculto(true); }}>Ocultar</Button>
      </div>
      <div className="flex items-center gap-3 px-4 pb-3 pt-1">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={pasos.length} aria-valuenow={hechos} aria-label="Primeros pasos completados">
          <div className="h-full rounded-full bg-primary" style={{ width: `${(hechos / pasos.length) * 100}%` }} />
        </div>
        <p className="tnum text-xs text-muted-foreground">{hechos} de {pasos.length}</p>
      </div>
      <ol className="divide-y border-t">
        {pasos.map((p) => {
          const marca = p.hecho
            ? <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" strokeWidth={2.5} /></span>
            : <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-[1.5px] border-faint" />;
          const texto = (
            <span className="min-w-0 flex-1">
              <span className={`block text-sm ${p.hecho ? 'text-muted-foreground line-through' : 'font-medium text-foreground'}`}>{p.texto}</span>
              <span className="block text-xs text-muted-foreground">{p.detalle}</span>
            </span>
          );
          return (
            <li key={p.texto}>
              {p.hecho
                ? <div className="flex items-center gap-3 px-4 py-2">{marca}{texto}</div>
                : (
                  <Link to={p.enlace} className="flex items-center gap-3 px-4 py-2 hover:bg-accent/50 focus-visible:-outline-offset-2">
                    {marca}{texto}
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-faint" strokeWidth={1.75} />
                  </Link>
                )}
              <span className="sr-only">{p.hecho ? '(hecho)' : '(pendiente)'}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Vacio({ titulo, texto, accion, enlace }: { titulo: string; texto: string; accion: string; enlace: string }) {
  return (
    <section className={`${panel} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm`}>
      <div>
        <p className="font-medium">{titulo}</p>
        <p className="text-muted-foreground">{texto}</p>
      </div>
      <Button asChild variant="outline"><Link to={enlace}>{accion}</Link></Button>
    </section>
  );
}

const SALUDO: Record<AuthUser['rol'], string> = {
  admin: 'Configura el sistema y revisa los indicadores.',
  coordinador: 'Aprueba, asigna y vigila los plazos.',
  tecnico: 'Atiende las solicitudes que te asignan.',
  cliente: 'Registra y sigue tus solicitudes de servicio.',
};

export default function HomePage() {
  const { user } = useAuth();
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let activo = true;
    cargarResumen(user)
      .then((r) => { if (activo) setResumen(r); })
      .catch((e: unknown) => { if (activo) setError(e instanceof ApiRequestError ? e.message : 'No se pudo cargar tu resumen.'); });
    return () => { activo = false; };
  }, [user]);

  if (!user) return null;
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Hola, {user.nombre}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{SALUDO[user.rol]}</p>
        </div>
        {(user.rol === 'cliente' || user.rol === 'coordinador') && <Button asChild><Link to="/solicitudes/nueva">Nueva solicitud</Link></Button>}
      </header>

      {error && <p role="alert" className="aviso aviso-error">{error}</p>}
      {!resumen ? !error && <p role="status" className="text-sm text-muted-foreground">Cargando tu resumen…</p> : (
        <>
          <PrimerosPasos pasos={resumen.pasos} usuarioId={user.id} />
          {/* Contadores separados por líneas finas: el gap de 1px deja ver el borde entre celdas. */}
          <section className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none" aria-label="Resumen">
            {resumen.contadores.map((c) => (
              <Link key={c.etiqueta} to={c.enlace} className="flex min-h-11 items-baseline justify-between gap-3 bg-card px-4 py-2.5 hover:bg-accent focus-visible:-outline-offset-2 max-sm:last:odd:col-span-2">
                <span className="text-sm text-muted-foreground">{c.etiqueta}</span>
                <span className={`tnum text-md font-semibold ${c.destacado ? 'text-accent-text' : ''}`}>{c.valor}</span>
              </Link>
            ))}
          </section>

          {resumen.recientes.length > 0 && (
            <section className={panel}>
              <h2 className={tituloPanel}>{user.rol === 'tecnico' ? 'Tus solicitudes recientes' : 'Tus últimas solicitudes'}</h2>
              <ul className="divide-y">
                {resumen.recientes.map((s) => (
                  <li key={s.id} className={fila}>
                    <span className="min-w-0 truncate"><Link className={enlaceCodigo} to={`/solicitudes/${s.id}`}>{s.codigo}</Link> <span className="text-faint">·</span> {s.equipo}</span>
                    <Pildora tono={ESTADOS[s.estado].tono}>{ESTADOS[s.estado].nombre}</Pildora>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {resumen.proximas.length > 0 && (
            <section className={panel}>
              <h2 className={tituloPanel}>Próximas a vencer</h2>
              <ul className="divide-y">
                {resumen.proximas.map((p) => (
                  <li key={p.id} className={fila}>
                    <Link className={enlaceCodigo} to={`/solicitudes/${p.id}`}>{p.codigo}</Link>
                    <span className="tnum text-muted-foreground">{venceEn(p.fechaLimite)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {resumen.recientes.length === 0 && user.rol === 'cliente' && (
            <Vacio titulo="Todavía no registraste solicitudes." texto="Cuando algo falle, regístralo aquí y sigue su avance hasta que se cierre." accion="Registrar solicitud" enlace="/solicitudes/nueva" />
          )}
          {resumen.recientes.length === 0 && user.rol === 'tecnico' && (
            <Vacio titulo="No tienes solicitudes asignadas." texto="Cuando el coordinador te asigne una, te llegará un aviso a la campana." accion="Ver notificaciones" enlace="/notificaciones" />
          )}
        </>
      )}
    </>
  );
}
