import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus } from 'lucide-react';
import BotonTema from '@/components/BotonTema';
import Pildora from '@/components/Pildora';
import { ESTADOS, PLAZOS as PLAZOS_ESTADO } from '@/lib/solicitudes';
import Logo from '@/components/Logo';

// Todo lo que se ve aquí es contenido de demostración o reglas reales del sistema
// (docs/tecnico/03-estados-y-reglas.md). No hay métricas ni clientes inventados.

const FLUJO: { estado: keyof typeof ESTADOS; titulo: string; que: string }[] = [
  { estado: 'registrada', titulo: 'El cliente la registra', que: 'Describe el problema, la sede y el equipo afectado. El plazo empieza a correr en ese momento.' },
  { estado: 'aprobada', titulo: 'El coordinador la aprueba', que: 'Revisa que proceda. Si no, la cancela con un motivo.' },
  { estado: 'asignada', titulo: 'Se asigna a un técnico apto', que: 'El coordinador elige a alguien con la especialidad, disponible y con cupo.' },
  { estado: 'en_proceso', titulo: 'El técnico la atiende', que: 'Si le falta un dato, lo pide y la solicitud espera la respuesta del cliente.' },
  { estado: 'resuelta', titulo: 'El técnico documenta qué hizo', que: 'Sin resolución escrita no se puede marcar como resuelta.' },
  { estado: 'cerrada', titulo: 'El coordinador la cierra', que: 'Confirma la resolución o la devuelve con un comentario.' },
];

// La misma solicitud de ejemplo en cada paso del flujo: una línea de historial y un estado del plazo por paso.
const HISTORIAL = [
  { hora: '09:12', texto: 'Ana Cedeño registró la solicitud.' },
  { hora: '09:20', texto: 'Lucía Mora la aprobó.' },
  { hora: '09:31', texto: 'Lucía Mora la asignó a Jorge Villacís.' },
  { hora: '10:05', texto: 'Jorge Villacís inició la atención.' },
  { hora: '13:48', texto: 'Jorge Villacís la marcó como resuelta.' },
  { hora: '14:10', texto: 'Lucía Mora confirmó la resolución y la cerró.' },
];
const PLAZO = [
  { texto: 'Quedan 8 h', uso: 0 },
  { texto: 'Quedan 7 h 52 min', uso: 2 },
  { texto: 'Quedan 7 h 41 min', uso: 4 },
  { texto: 'Quedan 7 h 7 min', uso: 11 },
  { texto: 'Resuelta en 4 h 36 min', uso: 58 },
  { texto: 'Resuelta en 4 h 36 min', uso: 58 },
];

const TECNICOS = [
  { nombre: 'Jorge Villacís', esp: 'Climatización, Electricidad', carga: '3 / 5', motivo: '' },
  { nombre: 'Pedro Salazar', esp: 'Redes, Software', carga: '2 / 5', motivo: 'Sin especialidad' },
  { nombre: 'María Torres', esp: 'Climatización, Hardware', carga: '5 / 5', motivo: 'Sin cupo' },
  { nombre: 'Diego Paredes', esp: 'Climatización, Electricidad', carga: '1 / 5', motivo: 'No disponible' },
];

const PLAZOS = [
  { prioridad: 'Crítica', horas: '4 h', ejemplo: 'Servidor caído, sede sin red' },
  { prioridad: 'Alta', horas: '8 h', ejemplo: 'Cuarto de servidores sin climatización' },
  { prioridad: 'Media', horas: '24 h', ejemplo: 'Impresora de un área fuera de servicio' },
  { prioridad: 'Baja', horas: '72 h', ejemplo: 'Cambio de un periférico' },
];

const ROLES = [
  { rol: 'Cliente', que: 'Registra solicitudes, sigue su estado y responde cuando el técnico pide información.' },
  { rol: 'Coordinador', que: 'Aprueba, asigna y reasigna, vigila los plazos y cierra lo resuelto.' },
  { rol: 'Técnico', que: 'Atiende lo que tiene asignado y documenta la resolución.' },
  { rol: 'Administrador', que: 'Crea usuarios, clientes y sedes, técnicos, catálogos y los plazos por prioridad.' },
];

const titular = 'font-sans font-extrabold tracking-[-0.045em] text-balance';
// Botones de la página pública: negros sólidos en claro; gris translúcido con borde fino en oscuro.
const boton = 'inline-flex h-11 items-center justify-center rounded-[14px] border border-foreground bg-foreground px-5 text-md font-semibold text-background transition-colors duration-150 hover:bg-foreground/85 dark:border-foreground/15 dark:bg-foreground/10 dark:text-foreground dark:hover:bg-foreground/[0.16] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground';
const botonNav = 'inline-flex h-9 items-center justify-center rounded-xl border border-foreground bg-foreground px-4 text-sm font-semibold text-background transition-colors duration-150 hover:bg-foreground/85 dark:border-foreground/15 dark:bg-foreground/10 dark:text-foreground dark:hover:bg-foreground/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground';
const seccion = 'mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28';

function Marca() {
  return (
    <span className="flex items-center gap-2 text-sm font-semibold">
      <Logo className="size-5" />
      ServiGest
    </span>
  );
}

// Ilustración propia guardada como máscara: las líneas toman el color del texto,
// negras en el tema claro y claras en el oscuro, y el papel queda transparente.
function Ilustracion() {
  return (
    <div
      role="img"
      aria-label="Ilustración: un técnico en scooter, con su caja de herramientas, un router y un cable, va por una calle con palmeras hacia la siguiente solicitud."
      className="landing-entrada aspect-[1122/767] w-full bg-foreground [animation-delay:120ms] [mask-image:url(/ilustraciones/tecnico-en-camino.png)] [mask-size:100%_100%] dark:opacity-90"
    />
  );
}

// Ilustraciones propias guardadas como máscaras: toman el color del texto del tema.
function Dibujo({ n, className }: { n: number; className: string }) {
  const url = `url(/ilustraciones/flujo-${n}.png)`;
  return <div aria-hidden="true" className={`bg-foreground [mask-size:100%_100%] ${className}`} style={{ maskImage: url, WebkitMaskImage: url }} />;
}

function Scooter({ className, style }: { className: string; style: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 32 26" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <circle cx="7" cy="21" r="3.5" className="fill-background" />
      <circle cx="25" cy="21" r="3.5" className="fill-background" />
      <path d="M10.5 21h8l4-11M20 10h4M3.5 17h9.5l1.5 4M4.5 13h6v4h-6z" />
      <circle cx="14.5" cy="3.5" r="2.2" />
      <path d="M14 6.2 12.5 13h4l2 4.5M14 8.5l6.5 1.8" />
    </svg>
  );
}

function TarjetaSolicitud({ paso, ancha }: { paso: number; ancha?: boolean }) {
  const estado = ESTADOS[FLUJO[paso].estado];
  const plazo = PLAZOS_ESTADO[paso < 4 ? 'a_tiempo' : 'cumplida'];
  const borde = ancha ? 'border-l' : 'border-t';
  return (
    <div className="rounded-xl border bg-card shadow-[var(--elev)]">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <span className="font-mono text-xs text-muted-foreground">SOL-0142</span>
        <span className="text-xs text-faint">Datos de demostración</span>
        <span key={paso} className="tab-panel-enter ml-auto"><Pildora tono={estado.tono}>{estado.nombre}</Pildora></span>
      </div>
      <div className={ancha ? 'grid min-h-[216px] grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)]' : ''}>
        <div className="px-4 py-4">
          <p className="text-md font-semibold text-pretty">El aire acondicionado no enfría en el cuarto de servidores</p>
          <p className="mt-1 text-sm text-muted-foreground">Importadora Andina · Sede Norte</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Prioridad</dt>
              <dd className="mt-0.5 font-medium">Alta · 8 h</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Técnico</dt>
              <dd key={paso >= 2 ? 'si' : 'no'} className={`tab-panel-enter mt-0.5 ${paso >= 2 ? 'font-medium' : 'text-muted-foreground'}`}>{paso >= 2 ? 'Jorge Villacís' : 'Sin asignar'}</dd>
            </div>
          </dl>
          <div className="mt-4 flex items-center justify-between gap-3 text-xs">
            <span className="tnum text-muted-foreground">{PLAZO[paso].texto}</span>
            <Pildora tono={plazo.tono}>{plazo.nombre}</Pildora>
          </div>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              style={{ width: `${Math.max(PLAZO[paso].uso, 2)}%`, background: `var(--tone-${plazo.tono}-dot)` }}
            />
          </div>
        </div>
        <div className={`px-4 py-3 ${borde}`}>
          <p className="text-xs text-muted-foreground">Historial</p>
          <ol className="mt-1.5 space-y-1.5 text-sm">
            {HISTORIAL.slice(0, paso + 1).map((h) => (
              <li key={h.hora} className="tab-panel-enter flex gap-3">
                <span className="tnum shrink-0 font-mono text-xs leading-5 text-faint">{h.hora}</span>
                <span>{h.texto}</span>
              </li>
            ))}
          </ol>
        </div>
        {(ancha || paso >= 4) && (
          <div className={`px-4 py-3 text-sm ${borde}`}>
            <p className="text-xs text-muted-foreground">Resolución</p>
            <p key={paso >= 4 ? 'si' : 'no'} className={`tab-panel-enter mt-1.5 ${paso >= 4 ? '' : 'text-muted-foreground'}`}>
              {paso >= 4 ? 'Se cambió el capacitor del compresor y se comprobó la temperatura durante 30 minutos.' : 'La escribe el técnico al resolver.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// En pantallas grandes (variante «fijo» de index.css) la sección se queda fija mientras la página baja:
// el scooter avanza por la fila de pasos y la tarjeta muestra el paso por el que va. El scroll no se bloquea.
// En el resto, los pasos van uno debajo de otro, cada uno con su tarjeta.
function Flujo() {
  const zona = useRef<HTMLDivElement>(null);
  const [avance, setAvance] = useState(0);

  useEffect(() => {
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const caja = zona.current?.getBoundingClientRect();
      if (!caja) return;
      const tramo = caja.height - (window.innerHeight - 56); // 56 = alto de la cabecera fija
      setAvance(tramo > 0 ? Math.min(1, Math.max(0, (56 - caja.top) / tramo)) : 0);
    };
    const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(medir); };
    medir();
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
    };
  }, []);

  const activo = Math.min(5, Math.floor(avance * 6));
  const x = `${Math.min(5.5 / 6, Math.max(0.5 / 6, avance)) * 100}%`;
  const paso = FLUJO[activo];

  return (
    <div ref={zona} className="fijo:h-[calc(100dvh-3.5rem+260vh)]">
      <div className={`${seccion} fijo:sticky fijo:top-14 fijo:flex fijo:h-[calc(100dvh-3.5rem)] fijo:flex-col fijo:justify-center fijo:py-6`}>
        <h2 className={`${titular} max-w-[18ch] text-4xl leading-[1.1] md:text-5xl fijo:max-w-none fijo:text-3xl`}>Seis estados, y en cada uno se sabe a quién le toca.</h2>
        <p className="mt-5 max-w-[60ch] text-md leading-6 text-muted-foreground fijo:hidden">
          Solo se ofrecen los cambios válidos, y cada uno queda en el historial.
        </p>

        <ol className="mt-12 max-w-xl space-y-14 fijo:hidden">
          {FLUJO.map((p, i) => (
            <li key={p.estado}>
              <Dibujo n={i + 1} className="size-20" />
              <div className="mt-4"><Pildora tono={ESTADOS[p.estado].tono}>{ESTADOS[p.estado].nombre}</Pildora></div>
              <h3 className="mt-3 text-2xl leading-7 font-bold tracking-[-0.025em] text-balance">{p.titulo}</h3>
              <p className="mt-2 max-w-[44ch] text-md leading-6 text-muted-foreground">{p.que}</p>
              <div className="mt-5"><TarjetaSolicitud paso={i} /></div>
            </li>
          ))}
        </ol>

        <div className="mt-8 hidden fijo:block">
          <div className="relative">
            <ol className="grid grid-cols-6">
              {FLUJO.map((p, i) => (
                <li key={p.estado} className="flex flex-col items-center text-center">
                  <Dibujo n={i + 1} className={`size-[72px] transition-[opacity,scale] duration-300 ease-out motion-reduce:transition-none ${i === activo ? 'scale-110' : i > activo ? 'opacity-35' : ''}`} />
                  <span className={`mt-[60px] text-sm font-medium transition-colors duration-300 ${i <= activo ? '' : 'text-muted-foreground'}`}>{ESTADOS[p.estado].nombre}</span>
                </li>
              ))}
            </ol>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[114px] h-px bg-border">
              <div className="h-px bg-foreground" style={{ width: x }} />
              {FLUJO.map((p, i) => (
                <span
                  key={p.estado}
                  className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors duration-300 ${i <= activo ? 'border-foreground bg-foreground' : 'border-input bg-background'}`}
                  style={{ left: `${((i + 0.5) / 6) * 100}%` }}
                />
              ))}
              <Scooter className="absolute bottom-0 h-[34px] w-[42px] -translate-x-1/2" style={{ left: x }} />
            </div>
          </div>
          <p key={activo} className="tab-panel-enter mt-6 text-center text-md leading-6">
            <span className="font-semibold">{paso.titulo}.</span> <span className="text-muted-foreground">{paso.que}</span>
          </p>
          <div aria-hidden="true" className="mt-5"><TarjetaSolicitud paso={activo} ancha /></div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="landing min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-transparent bg-background/85 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          <Link to="/" aria-label="ServiGest, inicio"><Marca /></Link>
          <nav aria-label="Secciones" className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a className="transition-colors hover:text-foreground" href="#flujo">Flujo</a>
            <a className="transition-colors hover:text-foreground" href="#asignacion">Asignación</a>
            <a className="transition-colors hover:text-foreground" href="#plazos">Plazos</a>
            <a className="transition-colors hover:text-foreground" href="#roles">Roles</a>
          </nav>
          <div className="flex items-center gap-2">
            <BotonTema />
            <Link className={botonNav} to="/login">Iniciar sesión</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 md:px-8 lg:min-h-[calc(100vh-56px)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:py-16">
          <div className="landing-entrada">
            <h1 className={`${titular} text-[2.75rem] leading-[1] sm:text-6xl lg:text-[4.75rem]`}>Servicio técnico <br className="hidden sm:block" />sin cabos sueltos</h1>
            <p className="mt-6 max-w-[44ch] text-lg leading-7 text-muted-foreground">
              Cada solicitud con responsable, estado y plazo. Del registro al cierre, sin perder ninguna.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link className={boton} to="/login">Iniciar sesión</Link>
              <a href="#flujo" className="group inline-flex items-center gap-1.5 text-md font-semibold text-muted-foreground transition-colors hover:text-foreground">
                Ver cómo funciona
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </div>
          <Ilustracion />
        </section>

        <section id="flujo" className="border-t">
          <Flujo />
        </section>

        <section id="asignacion" className="border-t bg-surface">
          <div className={`${seccion} grid items-start gap-12 lg:grid-cols-2`}>
            <div>
              <h2 className={`${titular} text-4xl leading-[1.1] md:text-5xl`}>Asignar no es elegir un nombre de una lista.</h2>
              <p className="mt-5 max-w-[52ch] text-md leading-6 text-muted-foreground">
                Un técnico solo recibe una solicitud si cumple tres condiciones.
              </p>
              <ul className="mt-8 space-y-3 text-sm">
                {['Tiene la especialidad que exige la categoría.', 'Está disponible.', 'Su carga de solicitudes activas está por debajo del máximo.'].map((t) => (
                  <li key={t} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-[var(--tone-success-fg)]" strokeWidth={2} aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-muted-foreground">Reasignar exige además una justificación escrita.</p>
            </div>
            <div className="rounded-xl border bg-card">
              <p className="border-b px-4 py-3 text-sm font-semibold">Asignar técnico · Aire acondicionado</p>
              <ul>
                {TECNICOS.map((t) => (
                  <li key={t.nombre} className={`flex items-center justify-between gap-3 border-b px-4 py-2.5 text-sm last:border-b-0 ${t.motivo ? 'text-muted-foreground' : ''}`}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      {t.motivo
                        ? <Minus className="size-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
                        : <Check className="size-4 shrink-0 text-[var(--tone-success-fg)]" strokeWidth={2} aria-hidden="true" />}
                      <span className="min-w-0">
                        <span className={`block truncate ${t.motivo ? '' : 'font-medium text-foreground'}`}>{t.nombre}</span>
                        <span className="block truncate text-xs text-muted-foreground">{t.esp}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs">
                      <span className="tnum block">{t.carga} activas</span>
                      <span className={t.motivo ? '' : 'text-[var(--tone-success-fg)]'}>{t.motivo || 'Apto'}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t px-4 py-2 text-xs text-faint">Datos de demostración</p>
            </div>
          </div>
        </section>

        <section id="plazos" className="border-t">
          <div className={seccion}>
            <h2 className={`${titular} max-w-[20ch] text-4xl leading-[1.1] md:text-5xl`}>El plazo empieza a correr al registrar, no al asignar.</h2>
            <p className="mt-5 max-w-[60ch] text-md leading-6 text-muted-foreground">
              La prioridad fija las horas. Con menos del 20 % restante, pasa a «Por vencer».
            </p>
            <div className="mt-10 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs font-medium text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">Prioridad</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Plazo</th>
                    <th scope="col" className="py-2 font-medium">Por ejemplo</th>
                  </tr>
                </thead>
                <tbody>
                  {PLAZOS.map((p) => (
                    <tr key={p.prioridad} className="border-b">
                      <th scope="row" className="py-3 pr-4 font-medium">{p.prioridad}</th>
                      <td className="py-3 pr-4 font-mono">{p.horas}</td>
                      <td className="py-3 text-muted-foreground">{p.ejemplo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="roles" className="border-t bg-surface">
          <div className={seccion}>
            <h2 className={`${titular} max-w-[18ch] text-4xl leading-[1.1] md:text-5xl`}>Una sola aplicación, cuatro formas de usarla.</h2>
            <dl className="mt-12">
              {ROLES.map((r) => (
                <div key={r.rol} className="grid gap-1 border-t py-5 sm:grid-cols-[200px_1fr] sm:gap-8">
                  <dt className="text-md font-semibold">{r.rol}</dt>
                  <dd className="max-w-[60ch] text-md leading-6 text-muted-foreground">{r.que}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="border-t">
          <div className={`${seccion} text-center`}>
            <h2 className={`${titular} mx-auto max-w-[16ch] text-4xl leading-[1.1] md:text-6xl`}>Entra con la cuenta que te dieron.</h2>
            <p className="mt-4 text-sm text-muted-foreground">Las cuentas las crea el administrador. No hay registro público.</p>
            <div className="mt-8 flex justify-center">
              <Link className={boton} to="/login">Iniciar sesión</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-xs text-muted-foreground md:px-8">
          <Marca />
          <p>Proyecto integrador de Desarrollo de Aplicaciones Web Avanzado · Universidad de Guayaquil, 2026. ServiGest es una empresa ficticia.</p>
        </div>
      </footer>
    </div>
  );
}
