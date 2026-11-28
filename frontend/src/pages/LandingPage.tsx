import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus } from 'lucide-react';
import BotonTema from '@/components/BotonTema';
import Pildora from '@/components/Pildora';
import { ESTADOS } from '@/lib/solicitudes';

// Todo lo que se ve aquí es contenido de demostración o reglas reales del sistema
// (docs/tecnico/03-estados-y-reglas.md). No hay métricas ni clientes inventados.

const FLUJO: { estado: keyof typeof ESTADOS; quien: string; que: string }[] = [
  { estado: 'registrada', quien: 'Cliente', que: 'Describe el problema, la sede y el equipo afectado.' },
  { estado: 'aprobada', quien: 'Coordinador', que: 'Revisa que proceda. Si no, la cancela con un motivo.' },
  { estado: 'asignada', quien: 'Coordinador', que: 'Elige un técnico que cumpla las tres condiciones.' },
  { estado: 'en_proceso', quien: 'Técnico', que: 'Atiende. Si le falta un dato, lo pide y la solicitud espera.' },
  { estado: 'resuelta', quien: 'Técnico', que: 'Documenta qué hizo. Sin resolución no se puede cerrar.' },
  { estado: 'cerrada', quien: 'Coordinador', que: 'Confirma la resolución o la devuelve con un comentario.' },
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

const titular = 'font-display font-normal tracking-[-0.02em] text-balance';
// Botones de la página pública: gris translúcido con borde fino.
const boton = 'inline-flex h-11 items-center justify-center rounded-[14px] border border-foreground/15 bg-foreground/10 px-5 text-md font-semibold text-foreground transition-colors duration-150 hover:bg-foreground/[0.16] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground';
const botonNav = 'inline-flex h-9 items-center justify-center rounded-xl border border-foreground/15 bg-foreground/10 px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-foreground/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground';
const seccion = 'mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28';

function Marca() {
  return (
    <span className="flex items-center gap-2 text-sm font-semibold">
      <span aria-hidden="true" className="grid size-5 place-items-center rounded-[5px] bg-foreground text-[11px] font-bold text-background">S</span>
      ServiGest
    </span>
  );
}

// Vista reducida del detalle real de una solicitud; decorativa para lectores de pantalla.
function VistaSolicitud() {
  return (
    <div aria-hidden="true" className="landing-entrada rounded-xl border bg-card shadow-[var(--elev)] [animation-delay:120ms]">
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <span className="font-mono text-xs text-muted-foreground">SOL-2026-000029</span>
        <Pildora tono="review">Pendiente de información</Pildora>
        <Pildora tono="warning">Por vencer</Pildora>
      </div>
      <div className="space-y-4 px-4 py-4">
        <p className="text-md font-semibold">Split del cuarto de servidores</p>
        <dl className="grid grid-cols-[88px_1fr] gap-y-2 text-sm">
          <dt className="text-muted-foreground">Prioridad</dt><dd>Media · 24 h</dd>
          <dt className="text-muted-foreground">Técnico</dt><dd>Jorge Villacís</dd>
          <dt className="text-muted-foreground">Sede</dt><dd>Consultorios Samborondón</dd>
        </dl>
        <div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-muted-foreground">Plazo</span>
            <span className="tnum font-medium text-[var(--tone-warning-fg)]">quedan 3 h 12</span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-[87%] rounded-full bg-[var(--tone-warning-dot)]" />
          </div>
        </div>
        <ol className="space-y-2.5 border-t pt-4 text-sm">
          <li className="flex gap-2.5"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--tone-review-dot)]" /><span><span className="font-medium">En proceso → Pendiente de información</span><span className="block text-xs text-muted-foreground">Jorge Villacís · Se necesita el número de serie y una foto de la etiqueta.</span></span></li>
          <li className="flex gap-2.5"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--tone-neutral-dot)]" /><span><span className="font-medium">Asignada → En proceso</span><span className="block text-xs text-muted-foreground">Jorge Villacís</span></span></li>
        </ol>
      </div>
      <p className="border-t px-4 py-2 text-xs text-faint">Datos de demostración</p>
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
        <section className="landing-hero relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 md:px-8 lg:min-h-[calc(100vh-56px)] lg:grid-cols-[1.15fr_1fr] lg:py-16">
          <div className="landing-entrada">
            <h1 className={`${titular} landing-titular text-[2.75rem] leading-[1.04] sm:text-6xl lg:text-[4.5rem]`}>Servicio técnico <br className="hidden sm:block" />sin cabos sueltos</h1>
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
          <VistaSolicitud />
        </section>

        <section id="flujo" className="border-t">
          <div className={seccion}>
            <h2 className={`${titular} max-w-[18ch] text-4xl leading-[1.1] md:text-5xl`}>Seis estados, y en cada uno se sabe a quién le toca.</h2>
            <p className="mt-5 max-w-[60ch] text-md leading-6 text-muted-foreground">
              Solo se ofrecen los cambios válidos, y cada uno queda en el historial.
            </p>
            <ol className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {FLUJO.map((p) => (
                <li key={p.estado} className="border-t pt-4">
                  <Pildora tono={ESTADOS[p.estado].tono}>{ESTADOS[p.estado].nombre}</Pildora>
                  <p className="mt-3 text-sm font-medium">{p.quien}</p>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">{p.que}</p>
                </li>
              ))}
            </ol>
          </div>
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
            <p className="mt-4 text-xs text-faint">Valores iniciales. El administrador puede cambiarlos.</p>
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
