// Qué es una especie para el motor: una ficha con todos sus números.
// El motor no sabe nada de ranas concretas; solo lee la ficha de cada animal.
// La ficha habla en metros; aquí se traduce una sola vez a unidades del mapa.
import { alMotor } from './lugar.js';

// Todo lo que una ficha tiene que traer, según cómo se comporta el animal.
// Si falta algo, el programa se para y lo dice.
const CLAVES = {
  anfibio: [
    // agua del cuerpo
    'evapora', 'bebe', 'bebeLluvia', 'noche', 'bajoRoca', 'entrePlantas', 'letargo', 'umbralLetargo', 'torpe', 'letal',
    // energía
    'ayuno', 'letargoEnergia', 'bocado', 'lengua', 'energiaPuesta', 'costePuesta', 'energiaInicial', 'energiaAlNacer',
    // conducta: cuánto pesa cada cosa
    'pesoAguaBase', 'pesoAguaSed', 'pesoRefugioDia', 'pesoRefugioNoche', 'refugioSiHayAgua', 'pesoComer',
    'irsePorDiaSinAgua', 'irsePorDiaSinComida', 'hambreParaIrse', 'pesoIrseTope', 'pesoPasear', 'pesoPasearLluvia',
    'sedParaEntrar', 'arraigoMin', 'arraigoMax', 'pesoIrseSinSitio', 'probCambiarDeSitio',
    'sedMaxima', 'pesoMinimo', 'dentroConSed', 'sitioMin', 'sitioMax', 'giroAlPasear', 'bienDentro',
    // invierno
    'tempActividad', 'inviernoEnergia', 'pesoInvernar',
    // miedo
    'distanciaHuida', 'pesoHuir', 'minutosEscondida', 'frenoEscondida',
    // movimiento
    'velocidad', 'agilidad', 'distanciaDeFrenado', 'rendimientoMinimo', 'saltoCiclo', 'saltoActivo', 'saltoImpulso', 'saltoFuerza', 'frenoAlDescansar', 'velocidadParaGirar', 'giroPorMinuto',
    // ciclo de vida
    'puestaDesde', 'puestaHasta', 'probPuesta', 'perdidaMaxPuesta', 'huevos', 'eclosion', 'larva',
    'madurez', 'vejez', 'probMorirDeVieja', 'orillaParaCriar', 'probMachoAlNacer', 'orillaAlSalir', 'criasMin', 'criasMax', 'radioPorAdulto', 'ranasPorAdultoQueCabe',
    // llegar de otro estanque
    'probHembraForastera', 'edadForasteraMin', 'edadForasteraMax', 'perdidaAlLlegar', 'energiaAlLlegar',
  ],
  culebra: [
    'mesDesde', 'mesHasta', 'probLlegada', 'estancia',
    'vista', 'alcance', 'acierto', 'esperaAtaque', 'digestion', 'pesoPerseguir', 'pesoRondar', 'radioDeRonda', 'rondaPorMinuto',
    'velocidad', 'agilidad', 'distanciaDeFrenado', 'frenoAlDescansar', 'pesoMarcharse', 'salidaDestino', 'salidaFuera', 'velocidadParaGirar', 'giroPorMinuto',
  ],
};

export function definirEspecie(ficha) {
  const claves = CLAVES[ficha.conducta];
  if (!claves) throw new Error('La especie «' + ficha.id + '» no dice cómo se comporta (conducta: anfibio o culebra).');
  const p = {};
  // cada fila: nombre, valor, qué es, origen, nota y, si es una distancia o una velocidad, su unidad
  for (const grupo of ficha.grupos) for (const fila of grupo.parametros) p[fila[0]] = alMotor(fila[1], fila[5]);
  const faltan = claves.filter(clave => typeof p[clave] !== 'number');
  if (faltan.length) throw new Error('A la especie «' + ficha.id + '» le faltan estos números: ' + faltan.join(', '));
  return Object.freeze({ ...ficha, p: Object.freeze(p) });
}

// Una copia de una ficha con algunos números cambiados. La ficha original no se toca.
// Sirve para preguntar «¿y si este número fuera otro?» sin editar la ficha de la especie.
// Ejemplo: variarEspecie(RANA_COMUN, { evapora: 0.0005 })
export function variarEspecie(ficha, cambios) {
  const desconocidos = Object.keys(cambios).filter(nombre => !(nombre in ficha.p));
  if (desconocidos.length) throw new Error('La especie «' + ficha.id + '» no tiene estos números: ' + desconocidos.join(', '));
  const grupos = ficha.grupos.map(grupo => ({
    ...grupo,
    parametros: grupo.parametros.map(fila => (fila[0] in cambios ? [fila[0], cambios[fila[0]], ...fila.slice(2)] : fila)),
  }));
  return definirEspecie({ ...ficha, grupos });
}
