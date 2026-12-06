// Qué es una especie para el motor: una ficha con todos sus números.
// El motor no sabe nada de ranas concretas; solo lee la ficha de cada animal.

// Todo lo que una ficha tiene que traer, según cómo se comporta el animal.
// Si falta algo, el programa se para y lo dice.
const CLAVES = {
  anfibio: [
    // agua del cuerpo
    'evapora', 'bebe', 'bebeLluvia', 'noche', 'bajoRoca', 'entrePlantas', 'letargo', 'umbralLetargo', 'torpe', 'letal',
    // energía
    'ayuno', 'letargoEnergia', 'bocado', 'lengua', 'energiaPuesta', 'costePuesta',
    // conducta: cuánto pesa cada cosa
    'pesoAguaBase', 'pesoAguaSed', 'pesoRefugioDia', 'pesoRefugioNoche', 'refugioSiHayAgua', 'pesoComer',
    'irsePorDiaSinAgua', 'irsePorDiaSinComida', 'hambreParaIrse', 'pesoIrseTope', 'pesoPasear', 'pesoPasearLluvia',
    'sedParaEntrar', 'arraigoMin', 'arraigoMax',
    // invierno
    'tempActividad', 'inviernoEnergia',
    // miedo
    'distanciaHuida', 'pesoHuir', 'minutosEscondida',
    // movimiento
    'velocidad', 'agilidad', 'saltoCiclo', 'saltoActivo', 'saltoImpulso',
    // ciclo de vida
    'puestaDesde', 'puestaHasta', 'probPuesta', 'perdidaMaxPuesta', 'huevos', 'eclosion', 'larva',
    'madurez', 'vejez', 'criasMin', 'criasMax', 'radioPorAdulto',
    // llegar de otro estanque
    'probHembraForastera', 'edadForasteraMin', 'edadForasteraMax', 'perdidaAlLlegar', 'energiaAlLlegar',
  ],
  culebra: [
    'mesDesde', 'mesHasta', 'probLlegada', 'estancia',
    'vista', 'alcance', 'acierto', 'esperaAtaque', 'digestion',
    'velocidad', 'agilidad',
  ],
};

export function definirEspecie(ficha) {
  const claves = CLAVES[ficha.conducta];
  if (!claves) throw new Error('La especie «' + ficha.id + '» no dice cómo se comporta (conducta: anfibio o culebra).');
  const p = {};
  for (const grupo of ficha.grupos) for (const fila of grupo.parametros) p[fila[0]] = fila[1];
  const faltan = claves.filter(clave => typeof p[clave] !== 'number');
  if (faltan.length) throw new Error('A la especie «' + ficha.id + '» le faltan estos números: ' + faltan.join(', '));
  return Object.freeze({ ...ficha, p: Object.freeze(p) });
}
