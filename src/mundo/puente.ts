import { alturaTerreno, caja, dentro, pares, registrarSuelo, type Datos, type Edificio } from '../datos';
import type { Segmento } from './edificios';
import type { Malla } from './malla';
import { poste, prisma } from './piezas';

/**
 * Puentes. El Catastro da el puente como si fuera un edificio: aquí se aprovecha su planta (un
 * rectángulo) para dibujar un tablero con pilares y barandillas en vez de una casa.
 */

const HORMIGON = '#b4b0a6', PILAR = '#9c988f', BARANDILLA = '#5d6b70';
const GROSOR = 0.6;      // canto del tablero, en metros
const ENTRE_PILARES = 25; // distancia aproximada entre pilares
const ALTO_BARANDILLA = 1.1;

/** Medidas del puente a partir de su planta: extremos del eje, largo, ancho y altura en cada punto. */
function medir(d: Datos, e: Edificio) {
  const r = pares(e.p);
  const lado = (i: number) => Math.hypot(r[(i + 1) % 4][0] - r[i][0], r[(i + 1) % 4][1] - r[i][1]);
  const medio = (i: number) => [(r[i][0] + r[(i + 1) % 4][0]) / 2, (r[i][1] + r[(i + 1) % 4][1]) / 2];
  // los dos lados cortos son los extremos: el eje va del centro de uno al centro del otro
  const i = lado(0) < lado(1) ? 0 : 1;
  const [ax, az] = medio(i), [bx, bz] = medio(i + 2);
  const largo = Math.hypot(bx - ax, bz - az), ancho = (lado(i) + lado(i + 2)) / 2;
  const ux = (bx - ax) / largo, uz = (bz - az) / largo;
  // cada extremo se apoya en su orilla y el tablero va recto de una a otra
  const ya = alturaTerreno(d, ax, az) + 0.1, yb = alturaTerreno(d, bx, bz) + 0.1;
  const altura = (s: number) => ya + (yb - ya) * Math.max(0, Math.min(1, s / largo));
  return { ax, az, ux, uz, largo, ancho, altura };
}

/** Hace que se pueda andar por encima. Va antes de montar las calles, para que sigan el tablero. */
export function registrarPuentes(d: Datos) {
  for (const e of d.puentes) {
    const { ax, az, ux, uz, altura } = medir(d, e);
    registrarSuelo(d, {
      ...caja(e.p),
      dentro: (x, z) => dentro(x, z, e.p),
      y: (x, z) => altura((x - ax) * ux + (z - az) * uz),
    });
  }
}

/** Dibuja los puentes en la malla `m` y añade a `segmentos` las barandillas, para no caerse al río. */
export function dibujarPuentes(d: Datos, m: Malla, segmentos: Segmento[]) {
  for (const e of d.puentes) {
    const { ax, az, ux, uz, largo, ancho, altura } = medir(d, e);
    const vx = -uz, vz = ux; // dirección perpendicular al eje
    /** Punto a `s` metros del principio y `t` metros del eje. */
    const en = (s: number, t: number): [number, number] => [ax + ux * s + vx * t, az + uz * s + vz * t];

    // tablero y pasamanos: tramos rectos inclinados
    const viga = (t: number, w: number, abajo: number, arriba: number, color: string) => {
      const p = (s: number, tt: number, dy: number): [number, number, number] => { const [x, z] = en(s, tt); return [x, altura(s) + dy, z]; };
      const t0 = t - w / 2, t1 = t + w / 2, n = Math.ceil(largo / 5);
      for (let k = 0; k < n; k++) {
        const a = (largo * k) / n, b = (largo * (k + 1)) / n;
        m.quad(p(a, t0, arriba), p(b, t0, arriba), p(b, t1, arriba), p(a, t1, arriba), color, [0, 1, 0]);
        m.quad(p(a, t0, abajo), p(b, t0, abajo), p(b, t1, abajo), p(a, t1, abajo), color, [0, -1, 0]);
        m.quad(p(a, t0, abajo), p(b, t0, abajo), p(b, t0, arriba), p(a, t0, arriba), color, [-vx, 0, -vz]);
        m.quad(p(a, t1, abajo), p(b, t1, abajo), p(b, t1, arriba), p(a, t1, arriba), color, [vx, 0, vz]);
      }
    };
    viga(0, ancho, -GROSOR, 0.12, HORMIGON); // 12 cm por encima, para tapar el camino de tierra de OpenStreetMap

    // pilares: del fondo del río a la parte de abajo del tablero
    const vanos = Math.max(1, Math.round(largo / ENTRE_PILARES));
    for (let k = 1; k < vanos; k++) {
      const s = (largo * k) / vanos, [x, z] = en(s, 0);
      prisma(m, x, z, ux, uz, 1, ancho * 0.7, alturaTerreno(d, x, z) - 1, altura(s) - GROSOR, PILAR);
    }

    // barandillas: un poste cada 2 m, dos barras y la pared invisible que frena al jugador
    for (const t of [-ancho / 2 + 0.1, ancho / 2 - 0.1]) {
      for (let s = 0; s <= largo; s += 2) {
        const [x, z] = en(s, t);
        poste(m, x, z, altura(s), altura(s) + ALTO_BARANDILLA, 0.06, BARANDILLA);
      }
      viga(t, 0.08, ALTO_BARANDILLA - 0.06, ALTO_BARANDILLA, BARANDILLA);
      viga(t, 0.05, 0.5, 0.55, BARANDILLA);
      segmentos.push([...en(0, t), ...en(largo, t)]);
    }
  }
}
