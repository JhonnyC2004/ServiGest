import { useEffect, useRef } from 'react';

// Mismo trazado que Logo.tsx, en su caja de 32×32.
const SIMBOLO = 'M10 4h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6ZM12 11h16v4H12ZM4 17h16v4H4Z';
const PASO = 9;
// Recorrido del trazo de la S en esa caja: por aquí viajan los pulsos, como solicitudes que avanzan.
const RUTA = [[26, 7.5], [8, 7.5], [8, 16], [24, 16], [24, 24.5], [6, 24.5]];
const TRAMOS = RUTA.slice(1).map(([x, y], i) => Math.hypot(x - RUTA[i][0], y - RUTA[i][1]));
const LARGO = TRAMOS.reduce((a, b) => a + b, 0);
// Un pulso cambia de tono al avanzar: registrada, en curso, resuelta.
const TONOS = ['--tone-warning-dot', '--tone-accent-dot', '--tone-success-dot'];
const PULSOS = 3;
const VUELTA = 10; // segundos que tarda un pulso en recorrer la S

type Punto = { x: number; y: number; lx: number; ly: number; r: number; a: number; d: number; vivo: boolean };
type Onda = { x: number; y: number; t: number };

function enRuta(u: number) {
  let resto = u * LARGO;
  for (let i = 0; i < TRAMOS.length; i++) {
    if (resto <= TRAMOS[i]) {
      const k = resto / TRAMOS[i];
      return [RUTA[i][0] + (RUTA[i + 1][0] - RUTA[i][0]) * k, RUTA[i][1] + (RUTA[i + 1][1] - RUTA[i][1]) * k];
    }
    resto -= TRAMOS[i];
  }
  return RUTA[RUTA.length - 1];
}

// Panel derecho de las pantallas de acceso. El símbolo, en trama de puntos, respira, deja pasar pulsos de
// color por su trazo y hace ondas con el cursor.
export default function PanelMarca() {
  const panel = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lienzo = ref.current;
    const zona = panel.current;
    if (!lienzo || !zona || typeof Path2D === 'undefined' || typeof ResizeObserver === 'undefined') return; // jsdom no dibuja
    const ctx = lienzo.getContext('2d');
    const prueba = document.createElement('canvas').getContext('2d');
    if (!ctx || !prueba) return;
    const g: CanvasRenderingContext2D = ctx;
    const el: HTMLCanvasElement = lienzo;
    const simbolo = new Path2D(SIMBOLO);
    const dentro = (x: number, y: number) => prueba.isPointInPath(simbolo, x, y, 'evenodd');
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let puntos: Punto[] = [];
    let calor = new Float32Array(0);
    let tono = new Uint8Array(0);
    let ancho = 0;
    let alto = 0;
    let cuadro = 0;
    let inicio = 0;
    let antes = 0;
    let ondas: Onda[] = [];
    let puntero: { x: number; y: number } | null = null;
    let ultimaOnda = { x: -999, y: -999, t: 0 };
    let ondaSola = 0;
    let color = { base: '#888', tonos: ['#888', '#888', '#888'] };
    let centro = { x: 0, y: 0, lado: 1 };

    function leerColores() {
      const css = getComputedStyle(document.documentElement);
      const leer = (nombre: string) => css.getPropertyValue(nombre).trim() || '#888';
      color = { base: leer('--foreground'), tonos: TONOS.map(leer) };
    }

    function preparar() {
      const caja = el.getBoundingClientRect();
      ancho = caja.width;
      alto = caja.height;
      if (!ancho || !alto) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = ancho * dpr;
      el.height = alto * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // El símbolo ocupa el hueco que queda sobre la tarjeta, para que esta no lo tape.
      const libre = (tarjeta.current?.offsetTop ?? alto * 0.7) - 48;
      const lado = Math.max(96, Math.min(ancho * 0.74, libre * 0.86));
      const cx = ancho / 2;
      const cy = 24 + libre / 2;
      centro = { x: cx, y: cy, lado };
      const diag = Math.hypot(ancho, alto);
      puntos = [];
      for (let y = PASO / 2; y < alto; y += PASO) {
        for (let x = PASO / 2; x < ancho; x += PASO) {
          const lx = (x - cx + lado / 2) / lado * 32;
          const ly = (y - cy + lado / 2) / lado * 32;
          // Luz desde arriba a la izquierda: los puntos crecen hacia esa esquina del símbolo.
          const luz = 1 - Math.min(1, Math.hypot(lx - 2, ly - 2) / 40);
          const d = Math.hypot(x - cx, y - cy) / diag;
          if (dentro(lx, ly)) puntos.push({ x, y, lx, ly, d, vivo: true, r: PASO * (0.2 + 0.24 * luz), a: 0.5 + 0.45 * luz });
          else if (dentro(lx - 1.1, ly - 1.1)) puntos.push({ x, y, lx, ly, d, vivo: false, r: PASO * 0.15, a: 0.3 }); // canto que da volumen
          else {
            const a = 0.2 * (1 - Math.min(1, d / 0.6));
            if (a > 0.01) puntos.push({ x, y, lx, ly, d, vivo: false, r: PASO * 0.075, a });
          }
        }
      }
      calor = new Float32Array(puntos.length);
      tono = new Uint8Array(puntos.length);
      return true;
    }

    function dibujar(t: number, dt: number) {
      g.clearRect(0, 0, ancho, alto);
      g.fillStyle = color.base;
      const enfria = Math.exp(-dt * 3.2); // estela corta: el color es un toque, no una mancha
      const viajeros = Array.from({ length: PULSOS }, (_, i) => {
        const u = (t / VUELTA + i / PULSOS) % 1;
        const [x, y] = enRuta(u);
        return { x, y, tono: Math.min(TONOS.length - 1, Math.floor(u * TONOS.length)) };
      });
      const tintes: number[][] = TONOS.map(() => []);
      ondas = ondas.filter((o) => t - o.t < 1.7);

      for (let i = 0; i < puntos.length; i++) {
        const p = puntos[i];
        const k = Math.max(0, Math.min(1, (t / 1.2 - p.d * 0.9) / 0.5));
        if (k <= 0) continue;
        const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k); // entrada: salida exponencial desde el centro
        let { x, y, r, a } = p;
        if (p.vivo) r *= 1 + 0.13 * Math.sin((p.x + p.y) * 0.014 - t * 1.15); // respiración en diagonal
        for (const o of ondas) {
          const dx = p.x - o.x;
          const dy = p.y - o.y;
          const dist = Math.hypot(dx, dy) || 1;
          const edad = t - o.t;
          const banda = Math.exp(-(((dist - edad * 280) / 26) ** 2)) * (1 - edad / 1.7);
          if (banda < 0.01) continue;
          x += dx / dist * banda * 6;
          y += dy / dist * banda * 6;
          r *= 1 + 0.7 * banda;
          a = Math.min(1, a + 0.3 * banda);
        }
        if (puntero) {
          const dx = p.x - puntero.x;
          const dy = p.y - puntero.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 110) {
            const f = (1 - dist / 110) ** 2;
            x += dx / dist * f * 9;
            y += dy / dist * f * 9;
            r *= 1 + 0.3 * f;
          }
        }
        if (p.vivo) {
          calor[i] *= enfria;
          for (const v of viajeros) {
            const w = Math.exp(-((Math.hypot(p.lx - v.x, p.ly - v.y) / 2.1) ** 2));
            if (w > calor[i]) { calor[i] = w; tono[i] = v.tono; }
          }
          if (calor[i] > 0.05) tintes[tono[i]].push(x, y, r * (1 + 0.22 * calor[i]), calor[i] * e);
        }
        g.globalAlpha = a * e;
        r *= 0.4 + 0.6 * e;
        if (r < 1) g.fillRect(x - r, y - r, r * 2, r * 2);
        else { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
      }
      // Los pulsos se pintan encima, cada tono de una vez.
      tintes.forEach((lista, n) => {
        g.fillStyle = color.tonos[n];
        for (let j = 0; j < lista.length; j += 4) {
          g.globalAlpha = lista[j + 3];
          g.beginPath();
          g.arc(lista[j], lista[j + 1], lista[j + 2], 0, Math.PI * 2);
          g.fill();
        }
      });
      g.globalAlpha = 1;
    }

    function ciclo(ahora: number) {
      if (!inicio) { inicio = ahora; antes = ahora; }
      const t = (ahora - inicio) / 1000;
      // Sin cursor, cada tanto sale una onda sola desde el primer pulso.
      if (!puntero && t - ondaSola > 6) {
        ondaSola = t;
        const [lx, ly] = enRuta((t / VUELTA) % 1);
        ondas.push({ x: centro.x + (lx / 32 - 0.5) * centro.lado, y: centro.y + (ly / 32 - 0.5) * centro.lado, t });
      }
      dibujar(t, Math.min(0.1, (ahora - antes) / 1000));
      antes = ahora;
      cuadro = requestAnimationFrame(ciclo);
    }

    function mover(evento: PointerEvent) {
      const caja = el.getBoundingClientRect();
      puntero = { x: evento.clientX - caja.left, y: evento.clientY - caja.top };
      const t = (performance.now() - inicio) / 1000;
      if (inicio && t - ultimaOnda.t > 0.12 && Math.hypot(puntero.x - ultimaOnda.x, puntero.y - ultimaOnda.y) > 46 && ondas.length < 6) {
        ultimaOnda = { ...puntero, t };
        ondas.push(ultimaOnda);
      }
    }
    const salir = () => { puntero = null; };

    leerColores();
    const tamano = new ResizeObserver(() => {
      cancelAnimationFrame(cuadro);
      if (!preparar()) return;
      if (quieto) dibujar(3, 0); // sin movimiento: una sola imagen, con los pulsos detenidos
      else cuadro = requestAnimationFrame(ciclo);
    });
    tamano.observe(el);
    // El tema cambia la clase .dark del documento: se vuelven a leer los colores.
    const tema = new MutationObserver(() => { leerColores(); if (quieto && ancho) dibujar(3, 0); });
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if (!quieto) {
      zona.addEventListener('pointermove', mover);
      zona.addEventListener('pointerleave', salir);
    }
    return () => {
      cancelAnimationFrame(cuadro);
      tamano.disconnect();
      tema.disconnect();
      zona.removeEventListener('pointermove', mover);
      zona.removeEventListener('pointerleave', salir);
    };
  }, []);

  return (
    <aside ref={panel} aria-label="Qué es ServiGest" className="relative isolate hidden overflow-hidden rounded-xl border bg-muted lg:block dark:bg-card">
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      <div ref={tarjeta} className="absolute bottom-6 left-6 max-w-[min(380px,calc(100%-3rem))] rounded-[14px] border bg-background px-5 py-4 shadow-[var(--elev)]">
        <h2 className="text-lg leading-6 font-semibold tracking-tight text-balance">Cada solicitud con responsable, estado y plazo</h2>
        <p className="mt-1.5 text-[13px] text-pretty text-muted-foreground">Del registro al cierre, sin perder ninguna.</p>
      </div>
    </aside>
  );
}
