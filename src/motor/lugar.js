// Los números del lugar: el clima, el estanque y los insectos.
// No dependen de la especie que viva en él.
// "estudio": sale de una fuente publicada (ver docs/ODD.md). "supuesto": valor provisional.
export const PARAMS_LUGAR = [
  ['mmPorDiaDeLluvia', 5.8, 'Lluvia media de un día lluvioso, en mm', 'estudio', 'enero en Madrid: 33 mm en 5,7 días; aplicarlo a todos los meses es un supuesto'],
  ['lluviaHoras', 4, 'Horas que dura la lluvia un día lluvioso, de media', 'supuesto', ''],
  ['llenaPorMm', 0.012, 'Cuánto llena el estanque cada mm de lluvia (1 = lleno)', 'supuesto', ''],
  ['secaPorDia', 0.009, 'Cuánto baja el estanque cada día por evaporación', 'supuesto', 'se multiplica por el calor de la época'],
  ['nivelSeco', 0.03, 'Nivel por debajo del cual el estanque se seca', 'supuesto', ''],
  ['nivelVuelve', 0.15, 'Nivel con el que un lecho seco vuelve a ser estanque', 'supuesto', ''],
  ['fondoTemporal', 0.35, 'Profundidad de una charca temporal respecto al estanque (1 = igual)', 'supuesto', 'cuanto menos fondo, antes se llena y antes se seca'],
  ['tempInsectos', 10, 'Temperatura por debajo de la cual no hay insectos, en °C', 'supuesto', ''],
  ['insectosPorPlanta', 0.1, 'Insectos que caben en una mata, por unidad de radio', 'supuesto', ''],
  ['insectosPorAgua', 0.02, 'Insectos que caben sobre un estanque, por unidad de radio', 'supuesto', ''],
  ['llegaInsecto', 180, 'Minutos que tarda en llegar un insecto nuevo a una mata', 'supuesto', ''],
  ['forasterosPorAnio', 0.63, 'Ranas que llegan de otros estanques en un año, de media', 'estudio', 'derivado: la rana común apareció en 7 de 15 charcas nuevas en su primer año (Andalucía); si las llegadas son al azar, 1 − e^−0,63 ≈ 7/15. Que este lugar tenga vecinos como esas charcas es un supuesto'],
];

// Los mismos números, accesibles por nombre: L.secaPorDia, L.llegaInsecto…
export const L = Object.fromEntries(PARAMS_LUGAR.map(p => [p[0], p[1]]));

export const VERSION_MODELO = '0.7.0';
