// Una rana, un minuto: balance de agua → energía → pesos → fuerzas.
// Todos los números salen de la ficha de su especie (rana.especie.numeros).
import { UNA_VUELTA } from './azar.js';
import { L } from './lugar.js';
import { MIN_DIA, esDeDia } from './calendario.js';
import { llueve, presionDeSaturacion } from './clima.js';

// El tamaño del mapa, en unidades del motor (960 × 560: con la escala, 96 × 56 m).
export const ANCHO = L.anchoDelMapa;
export const ALTO = L.altoDelMapa;

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const estaDentroDe = (rana, cosa) => Math.hypot(cosa.x - rana.x, cosa.y - rana.y) < cosa.r;

// ---------- el agua del cuerpo ----------
// Dentro del agua o bajo la lluvia recupera; fuera, pierde por la piel.
export function balanceDeAgua(mundo, rana, fechaYHora) {
  const ficha = rana.especie.numeros;
  // dónde está ahora mismo. Se mira siempre, también en el agua o lloviendo: si no, se quedaría con lo de antes
  rana.enAgua = mundo.cosas.some(cosa => cosa.tipo === 'agua' && estaDentroDe(rana, cosa));
  rana.cobijo = cobijoDe(mundo, rana);
  if (rana.enAgua) {
    rana.perdida = Math.max(0, rana.perdida - ficha.bebe);
    return;
  }
  // bajo la lluvia no pierde agua: la recupera despacio por la piel
  if (llueve(mundo)) {
    rana.perdida = Math.max(0, rana.perdida - ficha.bebeLluvia);
    return;
  }
  // fuera del agua pierde por la piel: según lo seco que esté el aire y su tamaño, y menos a cubierto o aletargada
  let ritmo = perdidaPorLaPiel(mundo, rana, fechaYHora);
  if (rana.cobijo === 'rocas') ritmo *= ficha.bajoRoca;
  if (rana.cobijo === 'plantas') ritmo *= ficha.entrePlantas;
  const duerme = rana.estado === 'aletargada' || rana.estado === 'invernando';
  if (duerme) ritmo *= ficha.letargo;
  rana.perdida += ritmo;
  if (rana.perdida > rana.perdidaMax) rana.perdidaMax = rana.perdida;      // se recuerda la mayor pérdida que ha tenido
}

// Cuánto pesa una rana, en gramos: crece en línea recta desde que sale del agua hasta que es adulta.
export function masaDe(mundo, rana) {
  const ficha = rana.especie.numeros;
  const loQueHaCrecido = Math.min(1, edad(mundo, rana) / ficha.madurez);
  return ficha.masaAlNacer + (ficha.masaAdulta - ficha.masaAlNacer) * loQueHaCrecido;
}

// Parte de su masa que pierde por la piel en un minuto, al aire y sin nada que la cubra.
// Sale de una medida: los gramos de agua que pierde cada 100 cm² de piel en una hora, con un aire conocido.
// Con un aire más seco pierde en proporción más, y una rana pequeña pierde más deprisa
// porque tiene más piel por cada gramo de cuerpo.
export function perdidaPorLaPiel(mundo, rana, fechaYHora) {
  const ficha = rana.especie.numeros;
  const masa = masaDe(mundo, rana);                                                                    // gramos
  const pielAlAire = ficha.superficieCoef * Math.pow(masa, ficha.superficieExp) * ficha.pielExpuesta;  // cm²
  const sequedadAhora = esDeDia(fechaYHora) ? mundo.aire.dia : mundo.aire.noche;                       // kPa
  const sequedadDeLaMedida = presionDeSaturacion(ficha.pielMedidaTemp) * (1 - ficha.pielMedidaHumedad / 100);
  const gramosPorHora = (ficha.pielPierde / 100) * pielAlAire * (sequedadAhora / sequedadDeLaMedida);
  return gramosPorHora / masa / 60;
}

// Bajo qué está: 'rocas', 'plantas' o nada (null). Si está bajo las dos cosas, mandan las rocas.
function cobijoDe(mundo, rana) {
  let cobijo = null;
  for (const cosa of mundo.cosas) {
    if (!estaDentroDe(rana, cosa)) continue;
    if (cosa.tipo === 'rocas') cobijo = 'rocas';
    else if (cosa.tipo === 'plantas' && !cobijo) cobijo = 'plantas';
  }
  return cobijo;
}

// ---------- la energía ----------
// Vivir gasta energía: la rana la repone comiendo insectos.
export function gastarEnergia(mundo, rana) {
  const ficha = rana.especie.numeros;
  const gastoPorMinuto = 1 / (ficha.ayuno * MIN_DIA);            // reservas llenas ÷ minutos que aguanta sin comer
  const ahorro = rana.estado === 'aletargada' ? ficha.letargoEnergia : rana.estado === 'invernando' ? ficha.inviernoEnergia : 1;
  rana.energia -= gastoPorMinuto * ahorro;
}

// ---------- el miedo ----------
// ¿Hay cerca un depredador despierto que coma animales como este? Devuelve el más cercano, o null.
export function peligroCerca(mundo, rana) {
  let masCercano = null, distanciaMinima = rana.especie.numeros.distanciaHuida;
  for (const depredador of mundo.depredadores) {
    const leCome = depredador.especie.presas.includes(rana.especie.id);
    if (!depredador.acecha || !leCome) continue;
    const aCuanto = distancia(depredador, rana);
    if (aCuanto < distanciaMinima) {
      distanciaMinima = aCuanto;
      masCercano = depredador;
    }
  }
  return masCercano;
}

// A salvo de un depredador: aletargada, enterrada en el fango o metida entre las rocas.
export function aSalvo(mundo, rana) {
  const escondida = mundo.t < rana.escondidaHasta;
  if (rana.estado !== 'activa' || escondida) return true;
  return mundo.cosas.some(cosa => cosa.tipo === 'rocas' && estaDentroDe(rana, cosa));
}

// ---------- lo que quiere: los pesos ----------
// Cuánto le tira cada cosa ahora mismo, según su sed, su hambre, la hora y lo que hay en el lugar.
export function calcularPesos(mundo, rana, fechaYHora) {
  const ficha = rana.especie.numeros;
  rana.peligro = peligroCerca(mundo, rana);
  // la sed va de 0 (hidratada) a 1 (en el umbral en que empieza a moverse peor)
  const sed = Math.min(ficha.sedMaxima, rana.perdida / ficha.torpe);
  // el hambre va de 0 (reservas llenas) a 1 (vacías)
  const hambre = 1 - rana.energia;
  const hayAgua = mundo.cosas.some(cosa => cosa.tipo === 'agua');
  const hayRefugio = mundo.cosas.some(cosa => cosa.tipo === 'rocas' || cosa.tipo === 'plantas');
  const hayComida = mundo.insectos.length > 0;
  const diasSinAgua = hayAgua ? 0 : (mundo.t - mundo.sinAguaDesde) / MIN_DIA;
  const diasSinComida = hayComida ? 0 : (mundo.t - mundo.sinComidaDesde) / MIN_DIA;
  // de noche o lloviendo es cuando menos agua se pierde: buen momento para viajar
  const buenMomentoParaViajar = !esDeDia(fechaYHora) || llueve(mundo);

  // irse por falta de agua: más cuantos más días sin ella (las caseras tardan más en decidirse que las viajeras)
  const irsePorAgua = !hayAgua && buenMomentoParaViajar
    ? Math.min(ficha.pesoIrseTope, (diasSinAgua * ficha.irsePorDiaSinAgua) / rana.arraigo) : 0;
  // irse por falta de comida: solo si lleva días sin nada que comer y ya tiene hambre
  const irsePorComida = !hayComida && buenMomentoParaViajar && hambre > ficha.hambreParaIrse
    ? Math.min(ficha.pesoIrseTope, (diasSinComida * ficha.irsePorDiaSinComida) / rana.arraigo) : 0;
  const pesoRefugioAhora = esDeDia(fechaYHora) ? ficha.pesoRefugioDia : ficha.pesoRefugioNoche;

  rana.pesos = {
    // el agua siempre le tira un poco; con sed, mucho
    agua: hayAgua ? ficha.pesoAguaBase + sed * ficha.pesoAguaSed : 0,
    // el refugio tira cuando hay sed y más de día; casi nada si hay agua
    refugio: hayRefugio ? sed * pesoRefugioAhora * (hayAgua ? ficha.refugioSiHayAgua : 1) : 0,
    irse: Math.max(irsePorAgua, irsePorComida),
    // comer: poco con las reservas llenas, mucho cuando se vacían. La sed le quita las ganas: primero beber, luego cazar
    comer: hayComida ? hambre * hambre * ficha.pesoComer * Math.max(0, 1 - sed) : 0,
    // con lluvia se anima a moverse más
    pasear: llueve(mundo) ? ficha.pesoPasearLluvia : ficha.pesoPasear,
    // huir: nada si no hay peligro, y más que cualquier otra cosa si lo hay
    huir: rana.peligro ? ficha.pesoHuir : 0,
  };
}

// ---------- lo que hace: de los pesos a las fuerzas ----------
// Primero, cuatro situaciones que mandan sobre todo lo demás, en este orden:
// el invierno, el letargo, estar escondida y huir. Si no se da ninguna, cada peso se convierte en una fuerza.
export function decidir(mundo, rana, fechaYHora) {
  calcularPesos(mundo, rana, fechaYHora);
  const hayAgua = mundo.cosas.some(cosa => cosa.tipo === 'agua');
  rana.tira = [];                                  // hacia dónde tira cada cosa: lo usa la pantalla para dibujar los hilos

  if (pasaElInvierno(mundo, rana, fechaYHora)) return;
  if (estaAletargada(mundo, rana, hayAgua)) return;
  if (sigueEscondida(mundo, rana)) return;
  if (huye(mundo, rana)) return;

  const refugio = irHaciaLoQueQuiere(mundo, rana);
  rana.hace = loQueMasLeTira(rana, refugio);
}

// Tira de la rana hacia un punto con un peso, y lo deja apuntado para dibujar el hilo.
function tirarHacia(rana, x, y, peso) {
  buscar(rana, x, y, peso);
  rana.tira.push([x, y, peso]);
}

// Por debajo de su temperatura de actividad, hiberna. Devuelve true si el invierno decide por ella.
function pasaElInvierno(mundo, rana, fechaYHora) {
  const ficha = rana.especie.numeros;
  const haceFrio = mundo.temperatura < ficha.tempActividad;
  if (rana.estado === 'invernando') {
    if (haceFrio) {
      rana.hace = 'hibernando';
      return true;
    }
    rana.estado = 'activa';                          // vuelve el calor: despierta, y sigue decidiendo como siempre
    const aviso = 'fin' + fechaYHora.anio;
    if (mundo.inviernoAnunciado !== aviso) {         // se anota una vez por año, no una por rana
      mundo.inviernoAnunciado = aviso;
      mundo.anotar('Vuelve el calor: las ranas despiertan de la hibernación.', 'invierno', rana.x, rana.y);
    }
  }
  if (!haceFrio || rana.estado !== 'activa') return false;

  // busca dónde pasarlo: el fondo del agua o, si no hay, un refugio
  const sitio = masCercana(mundo, rana, 'agua') || masCercana(mundo, rana, 'rocas') || masCercana(mundo, rana, 'plantas');
  if (!sitio) return false;
  rana.hace = 'buscar dónde pasar el invierno';
  tirarHacia(rana, sitio.x, sitio.y, ficha.pesoInvernar);
  const haLlegado = distancia(sitio, rana) < sitio.r * ficha.bienDentro;
  if (haLlegado) {
    rana.estado = 'invernando';
    rana.vx = rana.vy = 0;
    const aviso = 'ini' + fechaYHora.anio;
    if (mundo.inviernoAnunciado !== aviso) {
      mundo.inviernoAnunciado = aviso;
      mundo.anotar('Llega el frío: las ranas se entierran para pasar el invierno.', 'invierno', rana.x, rana.y);
    }
  }
  return true;
}

// El letargo de la sequía. Devuelve true si la rana está (o acaba de quedar) aletargada.
function estaAletargada(mundo, rana, hayAgua) {
  const ficha = rana.especie.numeros;
  if (rana.estado === 'aletargada') {
    if (!hayAgua) {
      rana.hace = 'aletargada, esperando agua';
      return true;
    }
    rana.estado = 'activa';                          // vuelve a haber agua: despierta
    mundo.anotar(rana.nombre + ' despertó: vuelve a haber agua.', 'letargo', rana.x, rana.y);
  }
  // sin agua, ya a cubierto y con bastante sed: se aletarga
  const seAletarga = !hayAgua && rana.cobijo && rana.perdida > ficha.umbralLetargo;
  if (!seAletarga) return false;
  rana.estado = 'aletargada';
  rana.vx = rana.vy = 0;
  rana.letargos++;
  mundo.anotar(rana.nombre + ' se aletargó bajo ' + (rana.cobijo === 'rocas' ? 'las rocas' : 'las plantas') + ' para gastar menos agua.', 'letargo', rana.x, rana.y);
  return true;
}

// Enterrada en el fango: no se mueve hasta que se le pasa el susto.
function sigueEscondida(mundo, rana) {
  if (mundo.t >= rana.escondidaHasta) return false;
  const ficha = rana.especie.numeros;
  rana.hace = 'escondida en el fango';
  rana.vx *= ficha.frenoEscondida;
  rana.vy *= ficha.frenoEscondida;
  return true;
}

// Con un depredador cerca solo huye: al agua si la hay, y si no, lejos de él.
function huye(mundo, rana) {
  if (!(rana.pesos.huir > 0)) return false;
  const ficha = rana.especie.numeros;
  rana.hace = 'huir de la culebra';
  const charca = masCercana(mundo, rana, 'agua');
  if (charca) {
    tirarHacia(rana, charca.x, charca.y, rana.pesos.huir);
    const haLlegadoAlFondo = distancia(charca, rana) < charca.r * ficha.bienDentro;
    if (haLlegadoAlFondo) {
      rana.escondidaHasta = mundo.t + ficha.minutosEscondida;      // se entierra en el fango
      mundo.avisar('escondite', rana.x, rana.y);
    }
  } else {
    // el punto que queda justo al otro lado, a la misma distancia que el depredador
    const x = rana.x + (rana.x - rana.peligro.x), y = rana.y + (rana.y - rana.peligro.y);
    tirarHacia(rana, x, y, rana.pesos.huir);
  }
  return true;
}

// Lo normal: cada peso se convierte en una fuerza hacia su destino, y todas se suman.
// Devuelve el refugio hacia el que tira, si hay alguno (hace falta para contar qué quiere).
function irHaciaLoQueQuiere(mundo, rana) {
  const ficha = rana.especie.numeros, pesos = rana.pesos;

  const agua = masCercana(mundo, rana, 'agua');
  if (agua && pesos.agua > 0) {
    // sin sed se queda en su sitio de la orilla; con sed se mete dentro
    const cuantoSeMete = rana.perdida > ficha.sedParaEntrar ? ficha.dentroConSed : 1;
    tirarHacia(rana, agua.x + rana.sitio[0] * agua.r * cuantoSeMete, agua.y + rana.sitio[1] * agua.r * cuantoSeMete, pesos.agua);
  }

  // refugio: las rocas más cercanas; si no hay rocas, las plantas
  const refugio = masCercana(mundo, rana, 'rocas') || masCercana(mundo, rana, 'plantas');
  if (refugio && pesos.refugio > ficha.pesoMinimo) tirarHacia(rana, refugio.x, refugio.y, pesos.refugio);

  // con hambre va a por el insecto más cercano; si lo tiene a su alcance, se lo come
  const presa = insectoMasCercano(mundo, rana);
  if (presa && pesos.comer > ficha.pesoMinimo) {
    tirarHacia(rana, presa.x, presa.y, pesos.comer);
    if (distancia(presa, rana) < ficha.lengua) comer(mundo, rana, presa);
  }

  if (pesos.irse > 0) {
    const bordeX = rana.x < ANCHO / 2 ? -L.destinoAlIrse : ANCHO + L.destinoAlIrse;      // el borde que le queda más cerca
    tirarHacia(rana, bordeX, rana.y, pesos.irse);
  }

  deambular(mundo, rana, pesos.pasear);
  return refugio;
}

function comer(mundo, rana, insecto) {
  insecto.comido = true;
  mundo.avisar('bocado', rana.x, rana.y);
  rana.energia = Math.min(1, rana.energia + rana.especie.numeros.bocado);
  rana.comidas++;
}

// Lo que más pesa es lo que «quiere» ahora: es el texto que se lee en su tarjeta.
function loQueMasLeTira(rana, refugio) {
  const pesos = rana.pesos;
  const mayor = Object.keys(pesos).reduce((a, b) => (pesos[b] > pesos[a] ? b : a));
  if (mayor === 'agua') return rana.enAgua ? 'está en el agua' : 'volver al agua';
  if (mayor === 'refugio') return refugio ? 'ponerse a cubierto' : 'busca sombra y no hay';
  if (mayor === 'irse') return 'irse a buscar otra charca';
  if (mayor === 'comer') return 'cazar un insecto';
  return 'pasear';
}

// ---------- las fuerzas ----------
// Son las de The Nature of Code: fuerza = lo que quiero − lo que llevo.

// Cuánto rinde según la sed: hasta el umbral se mueve normal; después cae deprisa hasta un mínimo.
export function rendimiento(rana) {
  const ficha = rana.especie.numeros;
  if (rana.perdida < ficha.torpe) return 1;
  const caminoHastaMorir = (rana.perdida - ficha.torpe) / (ficha.letal - ficha.torpe);      // 0 en el umbral, 1 al morir
  return Math.max(ficha.rendimientoMinimo, 1 - caminoHastaMorir * (1 - ficha.rendimientoMinimo));
}

export const velocidadMaxima = rana => rana.especie.numeros.velocidad * rendimiento(rana);

// Ir hacia un punto: quiere ir a su velocidad máxima, y frena al acercarse.
export function buscar(rana, x, y, peso) {
  const ficha = rana.especie.numeros, tope = velocidadMaxima(rana);
  const haciaX = x - rana.x, haciaY = y - rana.y, lejos = Math.hypot(haciaX, haciaY) || 1;
  const rapidez = lejos < ficha.distanciaDeFrenado ? (tope * lejos) / ficha.distanciaDeFrenado : tope;
  const quieroX = (haciaX / lejos) * rapidez, quieroY = (haciaY / lejos) * rapidez;
  empujar(rana, quieroX - rana.vx, quieroY - rana.vy, peso);
}

// Pasear sin rumbo: el rumbo cambia un poco cada minuto, al azar.
export function deambular(mundo, rana, peso) {
  rana.rumbo += (mundo.azar() - 0.5) * rana.especie.numeros.giroAlPasear;
  const tope = velocidadMaxima(rana);
  empujar(rana, Math.cos(rana.rumbo) * tope - rana.vx, Math.sin(rana.rumbo) * tope - rana.vy, peso);
}

// Suma una fuerza a la aceleración de la rana. La fuerza tiene un tope (agilidad): no puede girar en seco.
export function empujar(rana, fuerzaX, fuerzaY, peso) {
  const fuerza = Math.hypot(fuerzaX, fuerzaY), tope = rana.especie.numeros.agilidad;
  if (fuerza > tope) {
    fuerzaX *= tope / fuerza;
    fuerzaY *= tope / fuerza;
  }
  rana.ax += fuerzaX * peso;
  rana.ay += fuerzaY * peso;
}

// ---------- buscar en el lugar ----------
export function insectoMasCercano(mundo, rana) {
  let masCercano = null, distanciaMinima = 1e9;
  for (const insecto of mundo.insectos) {
    if (insecto.comido) continue;
    const aCuanto = distancia(insecto, rana);
    if (aCuanto < distanciaMinima) {
      distanciaMinima = aCuanto;
      masCercano = insecto;
    }
  }
  return masCercano;
}

// La cosa de ese tipo ('agua', 'rocas', 'plantas') cuyo borde le queda más cerca.
export function masCercana(mundo, animal, tipo) {
  let masCercana = null, distanciaMinima = 1e9;
  for (const cosa of mundo.cosas) {
    if (cosa.tipo !== tipo) continue;
    const alBorde = distancia(cosa, animal) - cosa.r;
    if (alBorde < distanciaMinima) {
      distanciaMinima = alBorde;
      masCercana = cosa;
    }
  }
  return masCercana;
}

// Cuántos adultos caben en el lugar: uno por cada `radioPorAdulto` de radio de cada charca.
export function adultosQueCaben(mundo, ficha) {
  let caben = 0;
  for (const cosa of mundo.cosas) if (cosa.tipo === 'agua') caben += Math.round(cosa.r / ficha.radioPorAdulto);
  return caben;
}

// ---------- nacer ----------
// Cada rana tiene un sitio preferido en la orilla: un punto alrededor del centro de la charca.
export function nuevoSitio(mundo, rana) {
  const ficha = rana.especie.numeros;
  const angulo = mundo.azar() * UNA_VUELTA;
  const aCuantosRadios = ficha.sitioMin + mundo.azar() * (ficha.sitioMax - ficha.sitioMin);
  rana.sitio = [Math.cos(angulo) * aCuantosRadios, Math.sin(angulo) * aCuantosRadios];
}

export const edad = (mundo, rana) => (mundo.t - rana.nacio) / (365 * MIN_DIA);

// Crea una rana y la mete en el mundo. El azar se consulta en este orden: hacia dónde mira,
// en qué momento de su ciclo de salto está, su temperamento y su sitio preferido.
export function nuevaRana(mundo, especie, nombre, sexo, x, y, edadAnios) {
  const ficha = especie.numeros;
  const haciaDondeMira = mundo.azar() * UNA_VUELTA;
  const rana = {
    id: mundo.sig++, especie, nombre, sexo,
    // dónde está, a qué velocidad va y qué fuerzas lleva sumadas este minuto
    x, y, vx: 0, vy: 0, ax: 0, ay: 0, ang: haciaDondeMira, rumbo: haciaDondeMira,
    nacio: mundo.t - edadAnios * 365 * MIN_DIA,
    // su cuerpo
    perdida: 0, perdidaMax: 0, energia: edadAnios > 0 ? ficha.energiaInicial : ficha.energiaAlNacer, comidas: 0,
    estado: 'activa', enAgua: false, cobijo: null, letargos: 0,
    // lo que quiere y lo que teme
    pesos: { agua: 0, refugio: 0, irse: 0, comer: 0, pasear: 0, huir: 0 }, peligro: null, escondidaHasta: 0, tira: [], hace: '',
    // lo que la hace distinta de las demás
    fase: (mundo.azar() * ficha.saltoCiclo) | 0, sitio: [0, 0],
    arraigo: ficha.arraigoMin + mundo.azar() * (ficha.arraigoMax - ficha.arraigoMin),
    ultimaPuesta: -1, madura: edadAnios >= ficha.madurez, emigra: false, fuera: false, muertaEn: 0,
  };
  nuevoSitio(mundo, rana);
  mundo.ranas.push(rana);
  return rana;
}
