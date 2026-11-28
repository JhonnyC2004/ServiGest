import { useEffect, useRef } from 'react';

// Contorno del símbolo (el de Logo.tsx) en su caja de 32×32, como tramos rectos y arcos de radio 6.
// Cada punto que termina un tramo recto lleva un nodo, como en un editor de vectores.
type Tramo = { linea: [number, number] } | { arco: [number, number, number, number] }; // arco: centro x, y, ángulo inicial y final
const INICIO: [number, number] = [10, 4];
const CONTORNO: Tramo[] = [
  { linea: [22, 4] }, { arco: [22, 10, -90, 0] }, { linea: [28, 11] }, { linea: [12, 11] }, { linea: [12, 15] }, { linea: [28, 15] },
  { linea: [28, 22] }, { arco: [22, 22, 0, 90] }, { linea: [10, 28] }, { arco: [10, 22, 90, 180] }, { linea: [4, 21] }, { linea: [20, 21] },
  { linea: [20, 17] }, { linea: [4, 17] }, { linea: [4, 10] }, { arco: [10, 10, 180, 270] },
];
// Guías del plano: las líneas sobre las que está construido el símbolo.
const GUIAS_X = [4, 12, 20, 28];
const GUIAS_Y = [4, 11, 15, 17, 21, 28];
const CENTROS = [[10, 10], [22, 10], [10, 22], [22, 22]];
const RADIO = 130; // alcance del cursor, en px

// Cada punto es un resorte: el cursor lo empuja y, al alejarse, vuelve con rebote.
type Punto = { x: number; y: number; ox: number; oy: number; vx: number; vy: number };
const punto = (x: number, y: number): Punto => ({ x, y, ox: 0, oy: 0, vx: 0, vy: 0 });

function contornoEnCaja() {
  const pts: [number, number][] = [INICIO];
  const nodos: number[] = [0];
  let [x, y] = INICIO;
  for (const tramo of CONTORNO) {
    if ('linea' in tramo) {
      const [fx, fy] = tramo.linea;
      const n = Math.ceil(Math.hypot(fx - x, fy - y) / 0.6);
      for (let i = 1; i <= n; i++) pts.push([x + (fx - x) * i / n, y + (fy - y) * i / n]);
      [x, y] = [fx, fy];
    } else {
      const [cx, cy, a0, a1] = tramo.arco;
      for (let i = 1; i <= 14; i++) {
        const a = (a0 + (a1 - a0) * i / 14) * Math.PI / 180;
        pts.push([cx + 6 * Math.cos(a), cy + 6 * Math.sin(a)]);
      }
      [x, y] = pts[pts.length - 1];
    }
    nodos.push(pts.length - 1);
  }
  nodos.pop(); // el último coincide con el primero
  return { pts, nodos };
}
const FORMA = contornoEnCaja();

// Panel derecho de las pantallas de acceso: el símbolo como plano técnico, en trazos finos.
// Las líneas se doblan con el cursor y vuelven solas.
export default function PanelMarca() {
  const panel = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lienzo = ref.current;
    const zona = panel.current;
    if (!lienzo || !zona || typeof ResizeObserver === 'undefined') return;
    const ctx = lienzo.getContext('2d'); // jsdom no dibuja: devuelve null
    if (!ctx) return;
    const g: CanvasRenderingContext2D = ctx;
    const el: HTMLCanvasElement = lienzo;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let contorno: Punto[] = [];
    let guias: { pts: Punto[]; fase: number }[] = [];
    let marcas: Punto[] = [];
    let cota: Punto[] = [];
    let todos: Punto[] = [];
    let ancho = 0;
    let alto = 0;
    let cuadro = 0;
    let inicio = 0;
    let antes = 0;
    let puntero: { x: number; y: number } | null = null;
    let color = '#888';

    function preparar() {
      const caja = el.getBoundingClientRect();
      ancho = caja.width;
      alto = caja.height;
      if (!ancho || !alto) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = ancho * dpr;
      el.height = alto * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // El símbolo ocupa el hueco que queda sobre la tarjeta, con margen para guías y cotas.
      const libre = (tarjeta.current?.offsetTop ?? alto * 0.7) - 24;
      const lado = Math.max(96, Math.min(ancho * 0.62, libre * 0.74));
      const X = (lx: number) => ancho / 2 + (lx - 16) / 32 * lado;
      const Y = (ly: number) => 12 + libre / 2 + (ly - 16) / 32 * lado;
      const recta = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14));
        return Array.from({ length: n + 1 }, (_, i) => punto(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n));
      };
      contorno = FORMA.pts.map(([lx, ly]) => punto(X(lx), Y(ly)));
      guias = [
        ...GUIAS_X.map((lx) => recta(X(lx), 0, X(lx), alto)),
        ...GUIAS_Y.map((ly) => recta(0, Y(ly), ancho, Y(ly))),
      ].map((pts, i) => ({ pts, fase: i * 2.4 }));
      marcas = CENTROS.map(([lx, ly]) => punto(X(lx), Y(ly)));
      cota = recta(X(4), Y(0.6), X(28), Y(0.6)); // cota de ancho, sobre el símbolo
      todos = [...contorno, ...guias.flatMap((guia) => guia.pts), ...marcas, ...cota];
      return true;
    }

    function fisica(dt: number) {
      for (const p of todos) {
        let tx = 0;
        let ty = 0;
        if (puntero) {
          const dx = p.x - puntero.x;
          const dy = p.y - puntero.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < RADIO) {
            const f = (1 - dist / RADIO) ** 2;
            tx = dx / dist * f * 26;
            ty = dy / dist * f * 26;
          }
        }
        // Resorte poco amortiguado: llega, se pasa un poco y se asienta.
        p.vx += ((tx - p.ox) * 150 - p.vx * 9) * dt;
        p.vy += ((ty - p.oy) * 150 - p.vy * 9) * dt;
        p.ox += p.vx * dt;
        p.oy += p.vy * dt;
      }
    }

    function trazar(pts: Punto[], hasta = pts.length, desde = 0) {
      g.beginPath();
      for (let i = desde; i < hasta; i++) {
        const p = pts[i];
        if (i === desde) g.moveTo(p.x + p.ox, p.y + p.oy);
        else g.lineTo(p.x + p.ox, p.y + p.oy);
      }
    }

    const suave = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)); // salida exponencial

    function dibujar(t: number) {
      g.clearRect(0, 0, ancho, alto);
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineJoin = 'round';

      // Guías punteadas: entran una tras otra y luego laten despacio, cada una a su ritmo.
      g.lineWidth = 1;
      g.setLineDash([3, 6]);
      guias.forEach((guia, i) => {
        g.globalAlpha = suave((t - i * 0.05) / 0.5) * (0.13 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.7 + guia.fase)));
        trazar(guia.pts);
        g.stroke();
      });
      g.setLineDash([]);

      // Centros de los arcos y cota de ancho.
      const detalle = suave((t - 1.3) / 0.5);
      g.globalAlpha = 0.4 * detalle;
      for (const m of marcas) {
        const x = m.x + m.ox;
        const y = m.y + m.oy;
        g.beginPath();
        g.moveTo(x - 4, y); g.lineTo(x + 4, y);
        g.moveTo(x, y - 4); g.lineTo(x, y + 4);
        g.stroke();
      }
      trazar(cota);
      g.stroke();
      for (const p of [cota[0], cota[cota.length - 1]]) {
        g.beginPath();
        g.moveTo(p.x + p.ox, p.y + p.oy - 4); g.lineTo(p.x + p.ox, p.y + p.oy + 4);
        g.stroke();
      }
      const medio = cota[Math.floor(cota.length / 2)];
      g.font = '500 10px "Geist Mono", ui-monospace, monospace';
      g.textAlign = 'center';
      g.fillText('24', medio.x + medio.ox, medio.y + medio.oy - 7);

      // El contorno se traza de principio a fin; el relleno apenas se insinúa.
      const visto = Math.floor(contorno.length * suave((t - 0.35) / 1.1));
      if (visto > 1) {
        if (visto === contorno.length) {
          trazar(contorno);
          g.closePath();
          g.globalAlpha = 0.05;
          g.fill();
        }
        g.globalAlpha = 0.62;
        g.lineWidth = 1.25;
        trazar(contorno, visto);
        if (visto === contorno.length) g.closePath();
        g.stroke();
        // Un tramo más claro recorre el contorno sin parar.
        if (visto === contorno.length) {
          const largo = Math.floor(contorno.length * 0.09);
          const cabeza = Math.floor((t * 0.07 % 1) * contorno.length);
          g.globalAlpha = 1;
          g.lineWidth = 2;
          g.beginPath();
          for (let i = 0; i <= largo; i++) {
            const p = contorno[(cabeza + i) % contorno.length];
            if (i === 0) g.moveTo(p.x + p.ox, p.y + p.oy);
            else g.lineTo(p.x + p.ox, p.y + p.oy);
          }
          g.stroke();
        }
      }

      // Nodos en los vértices, cuando el trazo ya pasó por ellos.
      g.lineWidth = 1;
      for (const i of FORMA.nodos) {
        if (i >= visto) continue;
        const p = contorno[i];
        g.globalAlpha = 1;
        g.clearRect(p.x + p.ox - 2.5, p.y + p.oy - 2.5, 5, 5);
        g.globalAlpha = 0.85;
        g.strokeRect(p.x + p.ox - 2.5, p.y + p.oy - 2.5, 5, 5);
      }
      g.globalAlpha = 1;
    }

    function ciclo(ahora: number) {
      if (!inicio) { inicio = ahora; antes = ahora; }
      fisica(Math.min(0.033, (ahora - antes) / 1000));
      antes = ahora;
      dibujar((ahora - inicio) / 1000);
      cuadro = requestAnimationFrame(ciclo);
    }

    function mover(evento: PointerEvent) {
      const caja = el.getBoundingClientRect();
      puntero = { x: evento.clientX - caja.left, y: evento.clientY - caja.top };
    }
    const salir = () => { puntero = null; };
    const leerColor = () => { color = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim() || '#888'; };

    leerColor();
    const tamano = new ResizeObserver(() => {
      cancelAnimationFrame(cuadro);
      if (!preparar()) return;
      if (quieto) dibujar(10); // sin movimiento: el plano ya terminado, en una sola imagen
      else cuadro = requestAnimationFrame(ciclo);
    });
    tamano.observe(el);
    // El tema cambia la clase .dark del documento: se vuelve a leer el color.
    const tema = new MutationObserver(() => { leerColor(); if (quieto && ancho) dibujar(10); });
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
