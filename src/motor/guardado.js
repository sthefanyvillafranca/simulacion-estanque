// Guardar y recuperar un mundo entero.
// Un mundo guardado es solo datos (texto JSON): ni funciones ni referencias entre objetos.
// Recuperado, sigue exactamente por donde iba: mismo azar, mismas ranas, mismo día.
import { crearAzar } from './azar.js';
import { VERSION_MODELO } from './lugar.js';
import { variarEspecie } from './especie.js';
import { ESPECIES } from '../especies/todas.js';
import { conectar } from './mundo.js';
import { nuevaHistoria, apuntarCenso, SERIES_HISTORIA } from './historia.js';
import { fecha } from './calendario.js';
import { ponerElAire } from './clima.js';

// Sube este número cuando cambie la forma de los datos: un guardado antiguo ya no se podría leer bien.
export const FORMATO_GUARDADO = 1;

// Del diario se guardan solo los últimos apuntes. No es un número del modelo: solo ocupa sitio.
const APUNTES_DEL_DIARIO_QUE_SE_GUARDAN = 150;

// Convierte un mundo en datos. Lo que en el mundo es una referencia a otro objeto
// (la especie de una rana, la casa de un insecto, la charca de una puesta) se guarda como su identificador.
export function exportarMundo(mundo) {
  const copiaDeLaHistoria = {};
  for (const [clave, valor] of Object.entries(mundo.historia)) copiaDeLaHistoria[clave] = Array.isArray(valor) ? valor.slice() : valor;
  return {
    formato: FORMATO_GUARDADO, version: VERSION_MODELO,
    // el azar: la semilla y por dónde iba la secuencia
    semilla: mundo.semilla, azar: mundo.azar.estado(),
    t: mundo.t, sig: mundo.sig,
    // la especie, y si era una copia con números cambiados, cuáles
    especie: mundo.especie.id, cambiosDeEspecie: mundo.especie.cambios ? { ...mundo.especie.cambios } : null,
    especiesDepredadoras: mundo.especiesDepredadoras.map(especie => especie.id),
    clima: mundo.clima, inmigracion: mundo.inmigracion,
    temperatura: mundo.temperatura, aire: { ...mundo.aire }, inviernoAnunciado: mundo.inviernoAnunciado,
    lluviaDesde: mundo.lluviaDesde, lluviaHasta: mundo.lluviaHasta, lluviaTotal: mundo.lluviaTotal,
    lluviaPorCaer: mundo.lluviaPorCaer, lluviaPorMinuto: mundo.lluviaPorMinuto,
    sinAguaDesde: mundo.sinAguaDesde, sinComidaDesde: mundo.sinComidaDesde, sinRanasDesde: mundo.sinRanasDesde,
    historia: copiaDeLaHistoria,
    hechos: { ...mundo.hechos }, nombres: { ...mundo.nombres },
    cosas: mundo.cosas.map(cosa => ({ ...cosa })),
    // de cada animal se guarda todo menos lo que se recalcula solo (peligro, objetivo) y lo que solo usa la pantalla (dx, dy)
    ranas: mundo.ranas.map(({ especie, peligro, dx, dy, ...loDemas }) => ({ ...loDemas, especie: especie.id })),
    depredadores: mundo.depredadores.map(({ especie, objetivo, dx, dy, ...loDemas }) => ({ ...loDemas, especie: especie.id })),
    insectos: mundo.insectos.map(insecto => ({ ...insecto, casa: insecto.casa.id })),
    puestas: mundo.puestas.map(puesta => ({ ...puesta, charca: puesta.charca.id, especie: puesta.especie.id })),
    diario: mundo.diario.slice(-APUNTES_DEL_DIARIO_QUE_SE_GUARDAN),
    destinos: mundo.destinos.slice(), diasDeLluvia: mundo.diasDeLluvia.slice(),
  };
}

// Reconstruye un mundo a partir de sus datos. Devuelve null si no se pueden leer con esta versión del programa.
// Los campos que no existían en guardados antiguos reciben un valor por defecto, para que sigan abriéndose.
export function importarMundo(datos) {
  const sePuedeLeer = datos && datos.formato === FORMATO_GUARDADO && ESPECIES[datos.especie];
  if (!sePuedeLeer) return null;

  // la especie del mundo: la de la ficha o, si se guardó una copia con números cambiados, esa misma copia
  const especieDeFicha = ESPECIES[datos.especie];
  const especieDelMundo = datos.cambiosDeEspecie ? variarEspecie(especieDeFicha, datos.cambiosDeEspecie) : especieDeFicha;
  const especieDe = id => (id === especieDelMundo.id ? especieDelMundo : ESPECIES[id]);

  // las cosas van primero: los insectos y las puestas se refieren a ellas por su identificador
  const cosas = datos.cosas.map(cosa => ({ ...cosa }));
  const cosaPorId = new Map(cosas.map(cosa => [cosa.id, cosa]));
  const azar = crearAzar(datos.semilla);
  azar.restaurar(datos.azar);

  const mundo = {
    semilla: datos.semilla, azar, t: datos.t, sig: datos.sig,
    especie: especieDelMundo,
    especiesDepredadoras: datos.especiesDepredadoras.map(especieDe),
    clima: datos.clima,
    inmigracion: datos.inmigracion ?? true,              // un guardado de antes de la inmigración la recibe: el lugar deja de ser una isla
    temperatura: datos.temperatura, inviernoAnunciado: datos.inviernoAnunciado,
    lluviaDesde: datos.lluviaDesde, lluviaHasta: datos.lluviaHasta, lluviaTotal: datos.lluviaTotal,
    lluviaPorCaer: datos.lluviaPorCaer ?? 0, lluviaPorMinuto: datos.lluviaPorMinuto ?? 0,      // un guardado antiguo ya tenía su lluvia sumada
    sinAguaDesde: datos.sinAguaDesde, sinComidaDesde: datos.sinComidaDesde, sinRanasDesde: datos.sinRanasDesde ?? null,
    hechos: { ...datos.hechos }, nombres: { f: 0, ...datos.nombres },
    cosas,
    ranas: datos.ranas.map(rana => ({ ...rana, especie: especieDe(rana.especie), peligro: null })),
    depredadores: datos.depredadores.map(culebra => ({ ...culebra, especie: especieDe(culebra.especie), objetivo: null })),
    // un insecto o una puesta cuya charca ya no existe no se recupera
    insectos: datos.insectos.filter(insecto => cosaPorId.has(insecto.casa)).map(insecto => ({ ...insecto, casa: cosaPorId.get(insecto.casa) })),
    puestas: datos.puestas.filter(puesta => cosaPorId.has(puesta.charca)).map(puesta => ({ ...puesta, charca: cosaPorId.get(puesta.charca), especie: especieDe(puesta.especie) })),
    diario: datos.diario.slice(), destinos: datos.destinos.slice(), diasDeLluvia: datos.diasDeLluvia.slice(),
    momentos: [],
  };

  // el censo: si el guardado no lo traía (es de antes de que existiera), empieza a apuntarse desde hoy
  const guardada = datos.historia;
  const traeCenso = guardada && SERIES_HISTORIA.every(serie => Array.isArray(guardada[serie]));
  if (traeCenso) {
    mundo.historia = { dia0: guardada.dia0 };
    for (const serie of SERIES_HISTORIA) mundo.historia[serie] = guardada[serie].slice();
  } else {
    mundo.historia = nuevaHistoria(mundo);
    apuntarCenso(mundo);
  }

  // el aire: un guardado antiguo no lo traía. Se calcula para el día en que está (o el primero, si no tiene clima)
  if (datos.aire) mundo.aire = { ...datos.aire };
  else ponerElAire(mundo, fecha(mundo.clima ? mundo.t : 0));

  conectar(mundo);
  // si se guardó con otra versión del modelo, queda dicho en su diario: desde hoy sigue con las reglas de ahora
  if (datos.version !== VERSION_MODELO) {
    mundo.anotar('Este mundo se guardó con el modelo ' + (datos.version || 'de una versión anterior') + ' y sigue con el ' + VERSION_MODELO + ': algunas reglas han cambiado.', 'version');
  }
  return mundo;
}
