import type { Datos } from '../datos';
import type { Segmento } from './edificios';
import type { Malla, V3 } from './malla';
import { porteria, tubo } from './objetos';
import { losa, poste, prisma, type Suelo } from './piezas';

/**
 * Parque del Ferrocarril: la cancha, la zona de juegos, las mesas, la piedra con el cartel y las vallas.
 * Colocado a mano con la foto aérea y las fotos de Mari. Las medidas van en metros desde el centro del mapa.
 */

/** Borde del parque con la acera de Calle Aranjuez: de un extremo al otro. */
const ACERA = { x: -277.9, z: 257.4, ux: 0.841, uz: -0.541, largo: 130.3 };
/** Trozos de la valla de la acera [desde, hasta]; los huecos entre ellos son las entradas. */
const VALLA: [number, number][] = [[4, 66], [76, 126]];
/** Cancha: centro, dirección del lado largo y medidas (de la foto aérea). */
const CANCHA = { x: -187.6, z: 231.2, ux: 0.859, uz: -0.512, largo: 32, ancho: 18 };
/** Puertas de la cancha, en el lado del parque: [desde, hasta] sobre el lado largo. */
const PUERTAS: [number, number][] = [[-13.5, -10.5], [6, 9]];

const GRIS = '#5f6668', MADERA = '#6a4e36', AZUL = '#2f5f9e', BLANCO = '#e8e8e2';
const JUEGOS = ['#c8352e', '#e2b52c', '#2d5fa8'];

export function parque(d: Datos, suelo: Suelo, m: Malla, segs: Segmento[]) {
  if (!d.zonas.some((z) => z.nombre === 'Parque del Ferrocarril')) return;

  /** Marco local: s a lo largo, t hacia dentro del parque. */
  const marco = (c: { x: number; z: number; ux: number; uz: number }) => (s: number, t: number): [number, number] => [c.x + c.ux * s - c.uz * t, c.z + c.uz * s + c.ux * t];
  /** Barra recta entre dos puntos, a `h` metros del suelo de cada extremo. */
  const barra = (a: [number, number], b: [number, number], h: number, r: number, color: string) =>
    tubo(m, [a[0], suelo(...a) + h, a[1]] as V3, [b[0], suelo(...b) + h, b[1]] as V3, r, color, 6);

  // --- Valla gris de la acera, con dos barras y barrotes ---
  const A = marco(ACERA);
  for (const [s0, s1] of VALLA) {
    const n = Math.round((s1 - s0) / 2);
    for (let k = 0; k < n; k++) {
      const a = s0 + ((s1 - s0) * k) / n, b = s0 + ((s1 - s0) * (k + 1)) / n, pa = A(a, 0.4), pb = A(b, 0.4);
      barra(pa, pb, 1.0, 0.04, GRIS); barra(pa, pb, 0.82, 0.02, GRIS); barra(pa, pb, 0.12, 0.02, GRIS);
      poste(m, ...pa, suelo(...pa) - 0.1, suelo(...pa) + 1.0, 0.06, GRIS);
      for (let q = 0.16; q < b - a; q += 0.16) { const p = A(a + q, 0.4), y = suelo(...p); poste(m, ...p, y + 0.12, y + 0.82, 0.014, GRIS); }
    }
    segs.push([...A(s0, 0.4), ...A(s1, 0.4)]);
  }

  // --- Cancha de fútbol sala y baloncesto ---
  const C = marco(CANCHA), L = CANCHA.largo / 2, W = CANCHA.ancho / 2;
  losa(m, suelo, CANCHA.x, CANCHA.z, CANCHA.ux, CANCHA.uz, CANCHA.largo, CANCHA.ancho, 0.1, () => '#8b9092', 4);
  const linea = (s: number, t: number, largo: number, ancho: number) => {
    const [x, z] = C(s, t);
    losa(m, suelo, x, z, CANCHA.ux, CANCHA.uz, largo, ancho, 0.12, () => BLANCO, 8);
  };
  const l = L - 1.5, w = W - 1.2;
  linea(0, w, 2 * l, 0.08); linea(0, -w, 2 * l, 0.08); linea(0, 0, 0.08, 2 * w);
  for (const f of [-1, 1]) {
    linea(f * l, 0, 0.08, 2 * w);
    linea(f * (l - 5), 0, 0.08, 8); linea(f * (l - 2.5), 4, 5, 0.08); linea(f * (l - 2.5), -4, 5, 0.08); // área
    const [gx, gz] = C(f * l, 0), y = suelo(gx, gz);
    porteria(m, gx, gz, y, CANCHA.ux * f, CANCHA.uz * f, 3, 2, 0.9, segs);
    // canasta por encima de la portería: poste detrás, brazo, tablero y aro
    const [px, pz] = C(f * (l + 1.1), 0), [bx, bz] = C(f * (l - 0.1), 0), [ax, az] = C(f * (l - 0.45), 0);
    poste(m, px, pz, y - 0.1, y + 3.4, 0.14, AZUL);
    tubo(m, [px, y + 3.35, pz], [bx, y + 3.35, bz], 0.05, AZUL, 6);
    prisma(m, bx, bz, CANCHA.ux, CANCHA.uz, 0.05, 1.8, y + 2.9, y + 3.95, BLANCO);
    for (let k = 0; k < 12; k++) {
      const a0 = (k / 12) * Math.PI * 2, a1 = ((k + 1) / 12) * Math.PI * 2;
      tubo(m, [ax + Math.cos(a0) * 0.23, y + 3.05, az + Math.sin(a0) * 0.23], [ax + Math.cos(a1) * 0.23, y + 3.05, az + Math.sin(a1) * 0.23], 0.012, '#d0532a', 5);
    }
  }
  for (let k = 0; k < 32; k++) { // círculo central
    const a = ((k + 0.5) / 32) * Math.PI * 2, [x, z] = C(Math.cos(a) * 3, Math.sin(a) * 3);
    prisma(m, x, z, CANCHA.ux * -Math.sin(a) - CANCHA.uz * Math.cos(a), CANCHA.uz * -Math.sin(a) + CANCHA.ux * Math.cos(a), 0.6, 0.08, suelo(x, z) + 0.09, suelo(x, z) + 0.125, BLANCO);
  }
  // Valla de madera alrededor, abierta en las puertas
  const madera = (a: [number, number], b: [number, number]) => {
    const g = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(g / 2)), p = (k: number): [number, number] => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    for (let k = 0; k <= n; k++) { const q = p(k); poste(m, ...q, suelo(...q) - 0.1, suelo(...q) + 1.05, 0.12, MADERA); }
    for (let k = 0; k < n; k++) for (const h of [0.5, 0.92]) barra(p(k), p(k + 1), h, 0.045, MADERA);
    segs.push([...a, ...b]);
  };
  const T = W + 0.6, S = L + 0.6;
  let desde = -S;
  for (const [p0, p1] of PUERTAS) { madera(C(desde, -T), C(p0, -T)); desde = p1; }
  madera(C(desde, -T), C(S, -T));
  madera(C(-S, T), C(S, T)); madera(C(-S, -T), C(-S, T)); madera(C(S, -T), C(S, T));
  for (const s of [-S - 0.8, S + 0.8]) for (const t of [-T, T]) { // focos altos en las esquinas
    const [x, z] = C(s, t), y = suelo(x, z), [fx, fz] = C(s - Math.sign(s) * 1.2, t);
    poste(m, x, z, y - 0.2, y + 7, 0.12, '#9aa0a2');
    tubo(m, [x, y + 7, z], [fx, y + 7.15, fz], 0.05, '#9aa0a2', 6);
  }

  // --- Entrada pavimentada y sendero hasta la primera puerta de la cancha ---
  const [ex, ez] = A(71, 4);
  losa(m, suelo, ex, ez, ACERA.ux, ACERA.uz, 11, 8, 0.05, () => '#b3aca0', 3);
  const a = A(75, 7), b = C((PUERTAS[0][0] + PUERTAS[0][1]) / 2, -W - 0.6), g = Math.hypot(b[0] - a[0], b[1] - a[1]);
  losa(m, suelo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / g, (b[1] - a[1]) / g, g + 0.6, 2, 0.06, () => '#a89f8e', 2);

  // --- Zona de juegos: suelo de goma, vallita de colores, tobogán y columpio ---
  const J = marco({ ...ACERA, x: A(54, 7)[0], z: A(54, 7)[1] });
  losa(m, suelo, ...J(0, 0), ACERA.ux, ACERA.uz, 16, 9, 0.05, () => '#9c5a4a', 3);
  const tablas = (a: [number, number], b: [number, number]) => {
    const g = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(g / 0.22), ux = (b[0] - a[0]) / g, uz = (b[1] - a[1]) / g;
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, y = suelo(x, z);
      if (k % 9 === 0) poste(m, x, z, y - 0.1, y + 0.95, 0.1, '#3f6b4c');
      else prisma(m, x, z, ux, uz, 0.13, 0.03, y + 0.1, y + 0.75, JUEGOS[k % 3]);
    }
    barra(a, b, 0.82, 0.035, '#3f6b4c');
    segs.push([...a, ...b]);
  };
  tablas(J(-8, -4.5), J(8, -4.5)); tablas(J(-8, 4.5), J(8, 4.5)); tablas(J(-8, -4.5), J(-8, 4.5));
  tablas(J(8, -4.5), J(8, -1.2)); tablas(J(8, 1.2), J(8, 4.5)); // por aquí se entra
  { // tobogán con torre y arco rojo
    const [x, z] = J(-3.5, 0.5), y = suelo(x, z), { ux, uz } = ACERA;
    prisma(m, x, z, ux, uz, 1.3, 1.3, y + 1.25, y + 1.35, '#c79a5a');
    for (const s of [-0.6, 0.6]) for (const t of [-0.6, 0.6]) { const q = J(-3.5 + s, 0.5 + t); poste(m, ...q, y - 0.1, y + 2.6, 0.09, '#c79a5a'); }
    for (const t of [-0.6, 0.6]) for (let k = 0; k < 8; k++) {
      const p = (i: number): V3 => { const an = (i / 8) * Math.PI, q = J(-3.5 - Math.cos(an) * 0.6, 0.5 + t); return [q[0], y + 2.6 + Math.sin(an) * 0.6, q[1]]; };
      tubo(m, p(k), p(k + 1), 0.05, JUEGOS[0], 6);
    }
    const r0 = J(-2.85, 0.2), r1 = J(-2.85, 0.8), r2 = J(0, 0.8), r3 = J(0, 0.2);
    m.quad([r0[0], y + 1.32, r0[1]], [r1[0], y + 1.32, r1[1]], [r2[0], y + 0.25, r2[1]], [r3[0], y + 0.25, r3[1]], JUEGOS[1], [0, 1, 0]);
    m.quad([r0[0], y + 1.28, r0[1]], [r1[0], y + 1.28, r1[1]], [r2[0], y + 0.21, r2[1]], [r3[0], y + 0.21, r3[1]], JUEGOS[1], [0, -1, 0]);
    for (let k = 0; k < 4; k++) barra(J(-4.15 - 0.16 * (3 - k), 0.1), J(-4.15 - 0.16 * (3 - k), 0.9), 0.3 + k * 0.3, 0.03, JUEGOS[2]);
  }
  { // columpio de dos asientos
    const h = 2.2, y = suelo(...J(4, 0)), alto = (s: number, t: number, v: number): V3 => { const q = J(s, t); return [q[0], y + v, q[1]]; };
    for (const s of [2, 6]) for (const t of [-1, 1]) tubo(m, alto(s, t, 0), alto(s, 0, h), 0.05, '#7a5a3c', 6);
    tubo(m, alto(2, 0, h), alto(6, 0, h), 0.05, '#7a5a3c', 6);
    for (const s of [3.2, 4.8]) {
      for (const q of [-0.22, 0.22]) tubo(m, alto(s + q, 0, h), alto(s + q, 0, 0.5), 0.012, '#4a4e50', 4);
      prisma(m, ...J(s, 0), ACERA.ux, ACERA.uz, 0.5, 0.22, y + 0.45, y + 0.5, '#25282a');
    }
  }

  // --- Mesas de merendero ---
  for (const [s, t] of [[79, 17], [70, 19]]) {
    const y = suelo(...A(s, t));
    prisma(m, ...A(s, t), ACERA.ux, ACERA.uz, 1.8, 0.75, y + 0.7, y + 0.78, MADERA);
    for (const k of [-0.65, 0.65]) { prisma(m, ...A(s, t + k), ACERA.ux, ACERA.uz, 1.8, 0.28, y + 0.42, y + 0.48, MADERA); for (const q of [-0.7, 0.7]) poste(m, ...A(s + q, t + k), y - 0.05, y + 0.42, 0.1, '#b08a52'); }
    for (const q of [-0.6, 0.6]) poste(m, ...A(s + q, t), y - 0.05, y + 0.7, 0.14, '#b08a52');
  }

  // --- La piedra con el cartel azul, mirando a la acera ---
  {
    const y = suelo(...A(73, 14)), capas: [number, number, number, number][] = [[1.3, 0.7, -0.2, 0.5], [1.2, 0.62, 0.5, 0.85], [0.95, 0.52, 0.85, 1.1], [0.6, 0.38, 1.1, 1.25]];
    for (const [a, b, h0, h1] of capas) prisma(m, ...A(73, 14), ACERA.ux, ACERA.uz, a, b, y + h0, y + h1, '#3f4447');
    prisma(m, ...A(73, 13.62), ACERA.ux, ACERA.uz, 0.75, 0.05, y + 0.42, y + 0.85, '#2a7fd0');
    prisma(m, ...A(73, 13.59), ACERA.ux, ACERA.uz, 0.55, 0.02, y + 0.58, y + 0.65, '#f2f4f4');
  }
}
