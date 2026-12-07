// La historia del mundo: un censo diario, para poder mirar atrás.
// Solo observa. No cambia nada ni gasta azar: el mundo es el mismo con censo o sin él.
import { MIN_DIA, INICIO } from './calendario.js';
import { aMetros } from './lugar.js';

// Lo que se apunta cada día.
export const SERIES_HISTORIA = ['hembras', 'machos', 'crias', 'agua', 'insectos'];

// Número de día desde el 1 de enero del año 1 (el mundo empieza en el día 90: 1 de abril).
export const diaDe = t => Math.floor((INICIO + t) / MIN_DIA);

export function nuevaHistoria(m) {
  const h = { dia0: diaDe(m.t) };            // el primer día apuntado
  for (const serie of SERIES_HISTORIA) h[serie] = [];
  return h;
}

// Cuántas ranas hay ahora mismo, por tipo. Las muertas no cuentan.
export function contarRanas(m) {
  const c = { hembras: 0, machos: 0, crias: 0 };
  for (const r of m.ranas) {
    if (r.estado === 'muerta') continue;
    if (!r.madura) c.crias++;
    else if (r.sexo === 'h') c.hembras++;
    else c.machos++;
  }
  return c;
}

// Superficie de agua del lugar, en metros cuadrados.
export function superficieDeAgua(m) {
  let s = 0;
  for (const e of m.cosas) if (e.tipo === 'agua') s += Math.PI * aMetros(e.r) ** 2;
  return s;
}

// Una vez al día: apunta el censo en la posición que le toca a ese día.
export function apuntarCenso(m) {
  const h = m.historia, i = diaDe(m.t) - h.dia0;
  const hoy = { ...contarRanas(m), agua: Math.round(superficieDeAgua(m)), insectos: m.insectos.length };
  for (const serie of SERIES_HISTORIA) {
    const lista = h[serie];
    while (lista.length < i) lista.push(lista.length ? lista[lista.length - 1] : hoy[serie]);   // un día sin apuntar repite el anterior
    lista[i] = hoy[serie];
  }
}

// Años que tarda en verse una generación entera: nacer, hacerse adulta y criar.
export const aniosDeUnaGeneracion = especie => especie.p.madurez + 1;

// El mundo en unos pocos números, para leerlo de un vistazo.
export function resumenDelMundo(m) {
  const destinos = new Map();
  for (const d of m.destinos) destinos.set(d.que, (destinos.get(d.que) || 0) + 1);
  const vivas = contarRanas(m);
  return {
    anios: m.t / (365 * MIN_DIA),
    vivas,
    totalVivas: vivas.hembras + vivas.machos + vivas.crias,
    nacidas: m.nombres.m + m.nombres.h,              // las que han salido del agua aquí
    llegadas: m.nombres.f,                           // las que han venido de otros estanques
    yaNoEstan: m.destinos.length,
    destinos: [...destinos].sort((a, b) => b[1] - a[1]),    // de la causa más frecuente a la menos
    sinRanasDesde: m.sinRanasDesde,
    sinHembras: !m.ranas.some(r => r.estado !== 'muerta' && r.sexo === 'h'),
    sinMachos: !m.ranas.some(r => r.estado !== 'muerta' && r.sexo === 'm'),
  };
}
