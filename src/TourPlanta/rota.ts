import type { Ponto } from "./types";

/** Amostras por trecho entre dois pontos da rota (curva suave Catmull-Rom). */
export const AMOSTRAS = 24;

/** Transforma os pontos clicados na planta numa curva suave (lista densa de pontos). */
export const suavizar = (pts: Ponto[]): Ponto[] => {
  if (pts.length < 2) return pts;
  const out: Ponto[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    for (let k = 0; k < AMOSTRAS; k++) {
      const t = k / AMOSTRAS;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** Comprimento acumulado de cada amostra. */
export const acumulado = (curva: Ponto[]): number[] => {
  const acc = [0];
  for (let i = 1; i < curva.length; i++) {
    acc.push(acc[i - 1] + Math.hypot(curva[i].x - curva[i - 1].x, curva[i].y - curva[i - 1].y));
  }
  return acc;
};

/** Índice de amostra correspondente a um ponto da rota original. */
export const amostraDoPonto = (i: number) => i * AMOSTRAS;

/** Pedaço da curva até a distância `d` (para desenhar a linha aos poucos) e o ponto da ponta. */
export const cortarAte = (curva: Ponto[], acc: number[], d: number): { pts: Ponto[]; ponta: Ponto } => {
  if (d <= 0) return { pts: [curva[0]], ponta: curva[0] };
  const pts: Ponto[] = [curva[0]];
  for (let i = 1; i < curva.length; i++) {
    if (acc[i] <= d) {
      pts.push(curva[i]);
      continue;
    }
    const seg = acc[i] - acc[i - 1];
    const t = seg > 0 ? (d - acc[i - 1]) / seg : 0;
    const p = {
      x: curva[i - 1].x + (curva[i].x - curva[i - 1].x) * t,
      y: curva[i - 1].y + (curva[i].y - curva[i - 1].y) * t,
    };
    pts.push(p);
    return { pts, ponta: p };
  }
  return { pts, ponta: curva[curva.length - 1] };
};

export const caminhoSvg = (pts: Ponto[]) =>
  pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
