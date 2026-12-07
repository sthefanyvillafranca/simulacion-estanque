// Guardar y recuperar un mundo entero.
// Un mundo guardado es solo datos (texto JSON): ni funciones ni referencias entre objetos.
// Recuperado, sigue exactamente por donde iba: mismo azar, mismas ranas, mismo día.
import { crearAzar } from './azar.js';
import { VERSION_MODELO } from './lugar.js';
import { ESPECIES } from '../especies/todas.js';
import { conectar } from './mundo.js';
import { nuevaHistoria, apuntarCenso, SERIES_HISTORIA } from './historia.js';

// Sube este número cuando cambie la forma de los datos: un guardado antiguo ya no se podría leer bien.
export const FORMATO_GUARDADO = 1;

export function exportarMundo(m) {
  return {
    formato: FORMATO_GUARDADO, version: VERSION_MODELO,
    semilla: m.semilla, azar: m.azar.estado(), t: m.t, sig: m.sig,
    especie: m.especie.id, especiesDepredadoras: m.especiesDepredadoras.map(e => e.id),
    clima: m.clima, inmigracion: m.inmigracion, lluviaDesde: m.lluviaDesde, lluviaHasta: m.lluviaHasta, lluviaTotal: m.lluviaTotal, lluviaPorCaer: m.lluviaPorCaer, lluviaPorMinuto: m.lluviaPorMinuto,
    temperatura: m.temperatura, inviernoAnunciado: m.inviernoAnunciado,
    sinAguaDesde: m.sinAguaDesde, sinComidaDesde: m.sinComidaDesde, sinRanasDesde: m.sinRanasDesde,
    historia: Object.fromEntries(Object.entries(m.historia).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v])),
    hechos: { ...m.hechos }, nombres: { ...m.nombres },
    cosas: m.cosas.map(e => ({ ...e })),
    // de cada animal se guarda todo menos lo que se recalcula solo y lo que solo usa la pantalla
    ranas: m.ranas.map(({ especie, peligro, dx, dy, ...resto }) => ({ ...resto, especie: especie.id })),
    insectos: m.insectos.map(i => ({ ...i, casa: i.casa.id })),
    puestas: m.puestas.map(p => ({ ...p, charca: p.charca.id, especie: p.especie.id })),
    depredadores: m.depredadores.map(({ especie, objetivo, dx, dy, ...resto }) => ({ ...resto, especie: especie.id })),
    diario: m.diario.slice(-150), destinos: m.destinos.slice(), diasDeLluvia: m.diasDeLluvia.slice(),
  };
}

// Devuelve el mundo, o null si esos datos no se pueden leer con esta versión del programa.
export function importarMundo(datos) {
  if (!datos || datos.formato !== FORMATO_GUARDADO || !ESPECIES[datos.especie]) return null;
  const cosas = datos.cosas.map(e => ({ ...e }));
  const cosaPorId = new Map(cosas.map(e => [e.id, e]));
  const azar = crearAzar(datos.semilla);
  azar.restaurar(datos.azar);
  const m = {
    semilla: datos.semilla, azar, t: datos.t, sig: datos.sig,
    especie: ESPECIES[datos.especie], especiesDepredadoras: datos.especiesDepredadoras.map(id => ESPECIES[id]),
    // un guardado de antes de la inmigración la recibe al abrirse: el lugar deja de ser una isla
    clima: datos.clima, inmigracion: datos.inmigracion ?? true, lluviaDesde: datos.lluviaDesde, lluviaHasta: datos.lluviaHasta, lluviaTotal: datos.lluviaTotal,
    lluviaPorCaer: datos.lluviaPorCaer ?? 0, lluviaPorMinuto: datos.lluviaPorMinuto ?? 0,   // un guardado antiguo ya tenía su lluvia sumada
    temperatura: datos.temperatura, inviernoAnunciado: datos.inviernoAnunciado,
    sinAguaDesde: datos.sinAguaDesde, sinComidaDesde: datos.sinComidaDesde, sinRanasDesde: datos.sinRanasDesde ?? null,
    hechos: { ...datos.hechos }, nombres: { f: 0, ...datos.nombres },
    cosas,
    ranas: datos.ranas.map(r => ({ ...r, especie: ESPECIES[r.especie], peligro: null })),
    insectos: datos.insectos.filter(i => cosaPorId.has(i.casa)).map(i => ({ ...i, casa: cosaPorId.get(i.casa) })),
    puestas: datos.puestas.filter(p => cosaPorId.has(p.charca)).map(p => ({ ...p, charca: cosaPorId.get(p.charca), especie: ESPECIES[p.especie] })),
    depredadores: datos.depredadores.map(c => ({ ...c, especie: ESPECIES[c.especie], objetivo: null })),
    diario: datos.diario.slice(), destinos: datos.destinos.slice(), diasDeLluvia: datos.diasDeLluvia.slice(),
    momentos: [],
  };
  // un guardado de antes del censo empieza a apuntar su historia desde hoy
  const h = datos.historia;
  if (h && SERIES_HISTORIA.every(serie => Array.isArray(h[serie]))) {
    m.historia = { dia0: h.dia0 };
    for (const serie of SERIES_HISTORIA) m.historia[serie] = h[serie].slice();
  } else {
    m.historia = nuevaHistoria(m);
    apuntarCenso(m);
  }
  return conectar(m);
}
