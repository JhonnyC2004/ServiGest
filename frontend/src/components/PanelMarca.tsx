import { useEffect, useRef } from 'react';
import { Clock, History, Users } from 'lucide-react';

// Mismo trazado que Logo.tsx, en su caja de 32×32.
const SIMBOLO = 'M10 4h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6ZM12 11h16v4H12ZM4 17h16v4H4Z';
const PASO = 9;

type Punto = { x: number; y: number; r: number; a: number; d: number };

// Panel derecho de las pantallas de acceso. El símbolo se dibuja en trama de puntos.
export default function PanelMarca() {
  const ref = useRef<HTMLCanvasElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lienzo = ref.current;
    if (!lienzo || typeof Path2D === 'undefined' || typeof ResizeObserver === 'undefined') return; // jsdom no dibuja
    const ctx = lienzo.getContext('2d');
    const prueba = document.createElement('canvas').getContext('2d');
    if (!ctx || !prueba) return;
    const simbolo = new Path2D(SIMBOLO);
    const dentro = (x: number, y: number) => prueba.isPointInPath(simbolo, x, y, 'evenodd');
    let puntos: Punto[] = [];
    let ancho = 0;
    let alto = 0;
    let cuadro = 0;
    let animado = false;

    function preparar() {
      const caja = lienzo!.getBoundingClientRect();
      ancho = caja.width;
      alto = caja.height;
      if (!ancho || !alto) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      lienzo!.width = ancho * dpr;
      lienzo!.height = alto * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      // El símbolo ocupa el hueco entre las etiquetas de arriba (56 px) y la tarjeta, para que esta no lo tape.
      const libre = (tarjeta.current?.offsetTop ?? alto * 0.62) - 16 - 56;
      const lado = Math.max(96, Math.min(ancho * 0.72, libre * 0.9));
      const cx = ancho * 0.52;
      const cy = 56 + libre / 2;
      const diag = Math.hypot(ancho, alto);
      puntos = [];
      for (let y = PASO / 2; y < alto; y += PASO) {
        for (let x = PASO / 2; x < ancho; x += PASO) {
          const lx = (x - cx + lado / 2) / lado * 32;
          const ly = (y - cy + lado / 2) / lado * 32;
          // Luz desde arriba a la izquierda: los puntos crecen hacia esa esquina del símbolo.
          const luz = 1 - Math.min(1, Math.hypot(lx - 2, ly - 2) / 40);
          let r: number;
          let a: number;
          if (dentro(lx, ly)) { r = PASO * (0.2 + 0.26 * luz); a = 0.55 + 0.45 * luz; }
          else if (dentro(lx - 1.1, ly - 1.1)) { r = PASO * 0.16; a = 0.32; } // canto que da volumen
          else { r = PASO * 0.07; a = 0.18 * (1 - Math.min(1, Math.hypot(x - cx, y - cy) / (diag * 0.6))); }
          if (a > 0.01) puntos.push({ x, y, r, a, d: Math.hypot(x - cx, y - cy) / diag });
        }
      }
      return true;
    }

    function dibujar(t: number) {
      ctx!.clearRect(0, 0, ancho, alto);
      ctx!.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim() || '#888';
      for (const p of puntos) {
        const k = Math.max(0, Math.min(1, (t - p.d * 0.9) / 0.5));
        if (k <= 0) continue;
        const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k); // salida exponencial
        ctx!.globalAlpha = p.a * e;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r * (0.4 + 0.6 * e), 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }

    function entrar() {
      animado = true;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return dibujar(2);
      const inicio = performance.now();
      const paso = (ahora: number) => {
        const t = (ahora - inicio) / 1200;
        dibujar(t);
        cuadro = t < 1.5 ? requestAnimationFrame(paso) : 0;
      };
      cuadro = requestAnimationFrame(paso);
    }

    const tamano = new ResizeObserver(() => {
      cancelAnimationFrame(cuadro);
      if (!preparar()) return;
      if (animado) dibujar(2);
      else entrar();
    });
    tamano.observe(lienzo);
    // El tema cambia la clase .dark del documento: se vuelve a pintar con el color nuevo.
    const tema = new MutationObserver(() => { if (ancho && !cuadro) dibujar(2); });
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      cancelAnimationFrame(cuadro);
      tamano.disconnect();
      tema.disconnect();
    };
  }, []);

  return (
    <aside aria-label="Qué es ServiGest" className="relative isolate hidden overflow-hidden rounded-xl border bg-muted lg:block dark:bg-card">
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      <div className="absolute inset-x-4 top-4 flex flex-wrap justify-between gap-3 font-mono text-[11px] leading-none font-medium tracking-[0.08em] uppercase">
        <span className="rounded-md border bg-background px-2.5 py-[7px]">Solicitudes · Asignación · Plazos</span>
        <span className="rounded-md border bg-background px-2.5 py-[7px]">ServiGest</span>
      </div>
      <div ref={tarjeta} className="absolute inset-x-6 bottom-6 max-w-[460px] rounded-[14px] border bg-background p-6 shadow-[var(--elev)]">
        <h2 className="text-[22px] leading-7 font-semibold tracking-tight text-balance">Cada solicitud con responsable, estado y plazo</h2>
        <p className="mt-2.5 text-sm text-pretty text-muted-foreground">
          Registra, asigna y cierra el servicio técnico en un solo lugar. Cliente, técnico, coordinador y administrador ven solo lo que les toca.
        </p>
        <ul className="mt-4 flex flex-wrap gap-1.5 text-xs font-medium">
          <li className="flex items-center gap-1.5 rounded-full border bg-muted px-2.5 py-[5px] dark:bg-card"><Users className="size-[13px] text-muted-foreground" aria-hidden="true" />4 roles</li>
          <li className="flex items-center gap-1.5 rounded-full border bg-muted px-2.5 py-[5px] dark:bg-card"><Clock className="size-[13px] text-muted-foreground" aria-hidden="true" />Plazo según la prioridad</li>
          <li className="flex items-center gap-1.5 rounded-full border bg-muted px-2.5 py-[5px] dark:bg-card"><History className="size-[13px] text-muted-foreground" aria-hidden="true" />Historial de cada cambio</li>
        </ul>
      </div>
    </aside>
  );
}
