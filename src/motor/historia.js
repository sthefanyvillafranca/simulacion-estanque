// La historia del mundo: un censo diario, para poder mirar atrás.
// Solo observa. No cambia nada ni gasta azar: el mundo es el mismo con censo o sin él.
import { MIN_DIA, INICIO } from './calendario.js';
import { aMetros } from './lugar.js';

// Lo que se apunta cada día. De cada cosa se guarda una lista con un número por día.
export const SERIES_HISTORIA = ['hembras', 'machos', 'crias', 'agua', 'insectos'];

// Número de día desde el 1 de enero del año 1 (el mundo empieza en el día 90: 1 de abril).
export const diaDe = minutosDesdeElInicio => Math.floor((INICIO + minutosDesdeElInicio) / MIN_DIA);

// Un censo vacío, que empieza hoy.
export function nuevaHistoria(mundo) {
  const historia = { dia0: diaDe(mundo.t) };            // el primer día apuntado
  for (const serie of SERIES_HISTORIA) historia[serie] = [];
  return historia;
}

// Cuántas ranas hay ahora mismo, por tipo. Las muertas no cuentan.
export function contarRanas(mundo) {
  const cuenta = { hembras: 0, machos: 0, crias: 0 };
  for (const rana of mundo.ranas) {
    if (rana.estado === 'muerta') continue;
    if (!rana.madura) cuenta.crias++;
    else if (rana.sexo === 'h') cuenta.hembras++;
    else cuenta.machos++;
  }
  return cuenta;
}

// Superficie de agua del lugar, en metros cuadrados: la suma del área de cada charca (π × radio²).
export function superficieDeAgua(mundo) {
  let metrosCuadrados = 0;
  for (const cosa of mundo.cosas) {
    if (cosa.tipo === 'agua') metrosCuadrados += Math.PI * aMetros(cosa.r) ** 2;
  }
  return metrosCuadrados;
}

// Una vez al día: apunta el censo en la posición que le toca a ese día.
export function apuntarCenso(mundo) {
  const historia = mundo.historia;
  const posicionDeHoy = diaDe(mundo.t) - historia.dia0;
  const hoy = { ...contarRanas(mundo), agua: Math.round(superficieDeAgua(mundo)), insectos: mundo.insectos.length };
  for (const serie of SERIES_HISTORIA) {
    const lista = historia[serie];
    // si algún día se quedó sin apuntar, se rellena repitiendo el anterior
    while (lista.length < posicionDeHoy) lista.push(lista.length ? lista[lista.length - 1] : hoy[serie]);
    lista[posicionDeHoy] = hoy[serie];
  }
}

// Años que tarda en verse una generación entera: nacer, hacerse adulta y criar.
export const aniosDeUnaGeneracion = especie => especie.numeros.madurez + 1;

// El mundo en unos pocos números, para leerlo de un vistazo.
export function resumenDelMundo(mundo) {
  const cuantasPorDestino = new Map();
  for (const destino of mundo.destinos) cuantasPorDestino.set(destino.que, (cuantasPorDestino.get(destino.que) || 0) + 1);
  const vivas = contarRanas(mundo);
  const quedaAlguna = sexo => mundo.ranas.some(rana => rana.estado !== 'muerta' && rana.sexo === sexo);
  return {
    anios: mundo.t / (365 * MIN_DIA),
    vivas,
    totalVivas: vivas.hembras + vivas.machos + vivas.crias,
    nacidas: mundo.nombres.m + mundo.nombres.h,          // las que han salido del agua aquí
    llegadas: mundo.nombres.f,                           // las que han venido de otros estanques
    yaNoEstan: mundo.destinos.length,
    destinos: [...cuantasPorDestino].sort((una, otra) => otra[1] - una[1]),      // de la causa más frecuente a la menos
    sinRanasDesde: mundo.sinRanasDesde,
    sinHembras: !quedaAlguna('h'),
    sinMachos: !quedaAlguna('m'),
  };
}
