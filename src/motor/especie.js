// Qué es una especie para el motor: una ficha con todos sus números.
// El motor no sabe nada de ranas concretas; solo lee la ficha de cada animal.
// La ficha habla en metros; aquí se traduce una sola vez a unidades del mapa.
import { alMotor } from './lugar.js';

// Todos los números que el motor le va a pedir a un animal, según cómo se comporta.
// Si a una ficha le falta uno, le sobra uno o lo repite, el programa se para y lo dice.
const NUMEROS_NECESARIOS = {
  anfibio: [
    // agua del cuerpo
    'pielPierde', 'pielMedidaTemp', 'pielMedidaHumedad', 'superficieCoef', 'superficieExp', 'pielExpuesta', 'masaAdulta', 'masaAlNacer',
    'bebe', 'bebeLluvia', 'bajoRoca', 'entrePlantas', 'letargo', 'umbralLetargo', 'torpe', 'letal',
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
const ORIGENES = ['estudio', 'supuesto'];

// Comprueba una ficha y la deja lista para el motor: le añade `numeros`, con cada número
// accesible por su nombre y ya traducido a unidades del mapa. Después ya no se puede modificar.
// Cada fila de la ficha trae: nombre, valor, qué es, origen, nota y, si mide algo en el espacio, su unidad.
export function definirEspecie(ficha) {
  const necesarios = NUMEROS_NECESARIOS[ficha.conducta];
  if (!necesarios) throw new Error('La especie «' + ficha.id + '» no dice cómo se comporta (conducta: anfibio o culebra).');
  const numeros = {};
  for (const grupo of ficha.grupos) {
    for (const [nombre, valor, , origen, , unidad] of grupo.parametros) {
      if (nombre in numeros) throw new Error('La especie «' + ficha.id + '» trae dos veces el número «' + nombre + '».');
      if (!necesarios.includes(nombre)) throw new Error('La especie «' + ficha.id + '» trae un número que el motor no usa: «' + nombre + '». ¿Está mal escrito?');
      if (!ORIGENES.includes(origen)) throw new Error('En la especie «' + ficha.id + '», el número «' + nombre + '» no dice si sale de un estudio o es un supuesto.');
      numeros[nombre] = alMotor(valor, unidad);
    }
  }
  const faltan = necesarios.filter(nombre => typeof numeros[nombre] !== 'number');
  if (faltan.length) throw new Error('A la especie «' + ficha.id + '» le faltan estos números: ' + faltan.join(', '));
  return Object.freeze({ ...ficha, numeros: Object.freeze(numeros) });
}

// Una copia de una ficha con algunos números cambiados. La ficha original no se toca.
// Sirve para preguntar «¿y si este número fuera otro?» sin editar la ficha de la especie.
// Ejemplo: variarEspecie(RANA_COMUN, { pielPierde: 0.46 })
// La copia recuerda qué se le cambió (`cambios`), para poder guardar y recuperar un mundo que la use.
export function variarEspecie(ficha, cambios) {
  const desconocidos = Object.keys(cambios).filter(nombre => !(nombre in ficha.numeros));
  if (desconocidos.length) throw new Error('La especie «' + ficha.id + '» no tiene estos números: ' + desconocidos.join(', '));
  const grupos = ficha.grupos.map(grupo => ({
    ...grupo,
    parametros: grupo.parametros.map(fila => {
      const nombre = fila[0];
      return nombre in cambios ? [nombre, cambios[nombre], ...fila.slice(2)] : fila;
    }),
  }));
  const todosLosCambios = Object.freeze({ ...ficha.cambios, ...cambios });      // si ya era una copia, se suman a los que traía
  return definirEspecie({ ...ficha, grupos, cambios: todosLosCambios });
}
