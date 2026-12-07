// Los números del lugar: la escala, el clima, el estanque y los insectos.
// No dependen de la especie que viva en él.
// "estudio": sale de una fuente publicada (están en la página, en «Fuentes»). "supuesto": valor provisional.

// La escala: cuánto mide en la realidad una unidad del mapa.
// El motor calcula en unidades del mapa; las fichas hablan en metros.
export const METROS_POR_UNIDAD = 0.1;

const sinRuido = v => Number(v.toPrecision(12));      // 2.6 / 0.1 da 26.000000000000004; esto lo deja en 26
export const aUnidades = metros => sinRuido(metros / METROS_POR_UNIDAD);
export const aMetros = unidades => sinRuido(unidades * METROS_POR_UNIDAD);

// Traduce un número de una ficha a lo que usa el motor.
// La unidad es el sexto dato de la fila; si no trae, el número no depende de la escala.
export function alMotor(valor, unidad) {
  if (unidad === 'm' || unidad === 'm/min' || unidad === 'm/min²') return aUnidades(valor);   // distancias, velocidades y fuerzas
  if (unidad === 'por m') return sinRuido(valor * METROS_POR_UNIDAD);                          // cosas por cada metro
  if (unidad) throw new Error('Unidad desconocida: «' + unidad + '». Valen: m, m/min, m/min², por m.');
  return valor;
}

export const PARAMS_LUGAR = [
  ['anchoDelMapa', 96, 'Ancho del lugar', 'supuesto', 'una elección: el tamaño de un grupo pequeño de charcas', 'm'],
  ['altoDelMapa', 56, 'Alto del lugar', 'supuesto', '', 'm'],
  ['metrosPorUnidad', METROS_POR_UNIDAD, 'Metros que mide una unidad del mapa', 'supuesto', 'el lugar mide 96 × 56 m; así las charcas quedan a 27 y 53 m del estanque, dentro de lo que se mueve esta rana en época de cría (49 ± 41 m de media, estudio)'],
  ['mmPorDiaDeLluvia', 5.8, 'Lluvia media de un día lluvioso, en mm', 'estudio', 'enero en Madrid: 33 mm en 5,7 días; aplicarlo a todos los meses es un supuesto'],
  ['lluviaHoras', 4, 'Horas que dura la lluvia un día lluvioso, de media', 'supuesto', ''],
  ['lluviaEmpiezaAntesDe', 20, 'La lluvia empieza a una hora cualquiera del día, antes de esta', 'supuesto', ''],
  ['lluviaDuracionMinima', 0.5, 'Un día lluvioso dura como poco esta fracción de `lluviaHoras`', 'supuesto', 'dura entre 0,5 y 1,5 veces esa media'],
  ['llenaPorMm', 0.012, 'Cuánto llena el estanque cada mm de lluvia (1 = lleno)', 'supuesto', ''],
  ['secaPorDia', 0.009, 'Cuánto baja el estanque cada día por evaporación', 'supuesto', 'se multiplica por el calor de la época'],
  ['nivelSeco', 0.03, 'Nivel por debajo del cual el estanque se seca', 'supuesto', ''],
  ['nivelVuelve', 0.15, 'Nivel con el que un lecho seco vuelve a ser estanque', 'supuesto', ''],
  ['radioCasiVacio', 0.35, 'Radio con que se ve una charca casi vacía, respecto a cuando está llena', 'supuesto', 'el resto lo gana según la raíz cuadrada del nivel'],
  ['fondoTemporal', 0.35, 'Profundidad de una charca temporal respecto al estanque (1 = igual)', 'supuesto', 'cuanto menos fondo, antes se llena y antes se seca'],
  ['tempInsectos', 10, 'Temperatura por debajo de la cual no hay insectos, en °C', 'supuesto', ''],
  ['insectosPorPlanta', 1, 'Insectos que caben en una mata, por cada metro de radio', 'supuesto', '', 'por m'],
  ['insectosPorAgua', 0.2, 'Insectos que caben sobre un estanque, por cada metro de radio', 'supuesto', '', 'por m'],
  ['llegaInsecto', 180, 'Minutos que tarda en llegar un insecto nuevo a una mata', 'supuesto', ''],
  ['margenDelBorde', 2.4, 'Distancia al borde del mapa a la que algo empuja a la rana hacia dentro', 'supuesto', 'el borde es un artificio del mapa, no algo del campo', 'm'],
  ['empujeDelBorde', 0.02, 'Fuerza de ese empujón', 'supuesto', '', 'm/min²'],
  ['fueraDelMapa', 3, 'Distancia más allá del borde a la que una rana se da por ida', 'supuesto', '', 'm'],
  ['destinoAlIrse', 6, 'Distancia más allá del borde hacia la que camina la que se va', 'supuesto', '', 'm'],
  ['diasQueSeVeUnCuerpo', 4, 'Días que una rana muerta sigue en el mapa', 'supuesto', 'no cambia ningún resultado: solo lo que se ve'],
  ['entradaFuera', 2, 'Quien llega de fuera aparece a esta distancia del borde, por fuera del mapa', 'supuesto', '', 'm'],
  ['entradaMargen', 4, 'Y nunca a menos de esta distancia del borde de arriba o del de abajo', 'supuesto', '', 'm'],
  ['forasterosPorAnio', 0.63, 'Ranas que llegan de otros estanques en un año, de media', 'estudio', 'derivado: la rana común apareció en 7 de 15 charcas nuevas en su primer año (Andalucía); si las llegadas son al azar, 1 − e^−0,63 ≈ 7/15. Que este lugar tenga vecinos como esas charcas es un supuesto'],
];

// Los mismos números, accesibles por nombre y ya en unidades del mapa: L.secaPorDia, L.llegaInsecto…
export const L = Object.fromEntries(PARAMS_LUGAR.map(p => [p[0], alMotor(p[1], p[5])]));

export const VERSION_MODELO = '0.8.1';

// Por dónde entra quien llega de fuera (una culebra, una rana de otro estanque):
// por el borde izquierdo o el derecho, a cara o cruz, y a una altura cualquiera.
export function puntoDeEntrada(mundo) {
  const porLaIzquierda = mundo.azar() < 0.5;
  const x = porLaIzquierda ? -L.entradaFuera : L.anchoDelMapa + L.entradaFuera;
  const y = L.entradaMargen + mundo.azar() * (L.altoDelMapa - 2 * L.entradaMargen);
  return { porLaIzquierda, x, y, xDelAviso: xDelAviso(porLaIzquierda) };
}

// Lo que entra o sale por un borde ocurre fuera del mapa: el aviso se marca justo dentro, para que se vea.
export const xDelAviso = porLaIzquierda => (porLaIzquierda ? L.entradaFuera : L.anchoDelMapa - L.entradaFuera);
