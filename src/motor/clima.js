// El tiempo atmosférico: la temperatura y la humedad de Madrid, la lluvia, y cómo suben y bajan las charcas.
import { L } from './lugar.js';
import { diasDelMes } from './calendario.js';

// ---------- los datos: Madrid (Retiro), medias de 1981–2010 según AEMET. De enero a diciembre ----------
// Comprobado de enero a octubre. Noviembre y diciembre de la temperatura y la humedad quedan sin comprobar.
export const LLUVIA_MM = [33, 35, 25, 45, 51, 21, 12, 10, 22, 60, 58, 51];                              // lluvia del mes, en mm
export const TEMPERATURA = [6.3, 7.9, 11.2, 12.9, 16.7, 22.2, 25.6, 25.1, 20.9, 15.1, 9.9, 6.9];       // temperatura media, en °C
export const TEMP_MAXIMA = [9.8, 12.0, 16.3, 18.2, 22.2, 28.2, 32.1, 31.3, 26.4, 19.4, 13.5, 10.0];    // media de las máximas de cada día
export const TEMP_MINIMA = [2.7, 3.7, 6.2, 7.7, 11.3, 16.1, 19.0, 18.8, 15.4, 10.7, 6.3, 3.6];         // media de las mínimas de cada día
export const HUMEDAD = [71, 65, 55, 56, 53, 44, 38, 41, 50, 64, 71, 74];                               // humedad relativa media, en %

// El valor de un día cualquiera a partir de una tabla de medias mensuales. La media de un mes se toma
// como la de su día central; para los demás días se traza una línea recta entre el centro de un mes y el del siguiente.
function valorDelDia(tabla, hoy) {
  const mitadDelMes = diasDelMes(hoy.mes) / 2;
  const diasPasadosDelMes = hoy.dia - 1;
  let mesDeAntes, mesDeDespues, parteRecorrida;      // parteRecorrida: 0 en el centro de un mes, 1 en el del siguiente
  if (diasPasadosDelMes < mitadDelMes) {
    // primera mitad del mes: entre el centro del mes anterior y el de este
    mesDeAntes = (hoy.mes + 11) % 12;
    mesDeDespues = hoy.mes;
    parteRecorrida = (diasPasadosDelMes + diasDelMes(mesDeAntes) / 2) / (diasDelMes(mesDeAntes) / 2 + mitadDelMes);
  } else {
    // segunda mitad: entre el centro de este mes y el del siguiente
    mesDeAntes = hoy.mes;
    mesDeDespues = (hoy.mes + 1) % 12;
    parteRecorrida = (diasPasadosDelMes - mitadDelMes) / (mitadDelMes + diasDelMes(mesDeDespues) / 2);
  }
  return tabla[mesDeAntes] + (tabla[mesDeDespues] - tabla[mesDeAntes]) * parteRecorrida;
}

// Temperatura media de un día, en °C.
export const temperaturaDe = hoy => valorDelDia(TEMPERATURA, hoy);

// ---------- lo seco que está el aire ----------
// Cuánta agua cabe en el aire a una temperatura, en kPa (presión de vapor de saturación, fórmula de Tetens).
// Cuanto más caliente está el aire, más agua admite.
export const presionDeSaturacion = grados => 0.6108 * Math.exp((17.27 * grados) / (grados + 237.3));

// Lo que le falta al aire para estar lleno de agua, en kPa (déficit de presión de vapor).
// De eso depende cuánto se evapora: de una charca y de la piel de una rana.
// El vapor que hay en el aire sale de la humedad y la temperatura medias del día, y se supone el mismo a todas horas.
// De día se toma una temperatura a medio camino entre la media y la máxima; de noche, entre la media y la mínima.
export function sequedadDelAire(hoy, deDia) {
  const media = valorDelDia(TEMPERATURA, hoy);
  const vaporQueHay = (valorDelDia(HUMEDAD, hoy) / 100) * presionDeSaturacion(media);
  const extremo = valorDelDia(deDia ? TEMP_MAXIMA : TEMP_MINIMA, hoy);
  const temperaturaAEsaHora = (media + extremo) / 2;
  return Math.max(0, presionDeSaturacion(temperaturaAEsaHora) - vaporQueHay);
}

// La sequedad del aire de un día entero, de media.
export const sequedadMediaDelDia = hoy => presionDeSaturacion(valorDelDia(TEMPERATURA, hoy)) * (1 - valorDelDia(HUMEDAD, hoy) / 100);

// La media de todo el año. Se calcula una vez: sirve para repartir la evaporación de las charcas entre los días.
let sequedadMediaDelAnio = null;
function sequedadDeUnDiaMedio() {
  if (sequedadMediaDelAnio === null) {
    let suma = 0;
    for (let mes = 0; mes < 12; mes++) for (let dia = 1; dia <= diasDelMes(mes); dia++) suma += sequedadMediaDelDia({ mes, dia });
    sequedadMediaDelAnio = suma / 365;
  }
  return sequedadMediaDelAnio;
}

// Deja apuntado en el mundo cómo está el aire hoy: lo seco que está de día y de noche.
// En un mundo con clima se llama cada medianoche. En uno sin clima, una vez: el aire es siempre el del día en que empieza.
export function ponerElAire(mundo, hoy) {
  mundo.aire = { dia: sequedadDelAire(hoy, true), noche: sequedadDelAire(hoy, false), media: sequedadMediaDelDia(hoy) };
}

// Cuántos días de lluvia se guardan para dibujar las rayitas del año. No es un número del modelo: solo ocupa memoria.
const DIAS_DE_LLUVIA_QUE_SE_RECUERDAN = 400;

// ¿Está lloviendo en este minuto?
export const llueve = mundo => mundo.t >= mundo.lluviaDesde && mundo.t < mundo.lluviaHasta;

// Radio con el que se ve una charca según lo llena que está (nivel: 0 vacía, 1 llena).
// Casi vacía se ve con `radioCasiVacio` de su radio; el resto lo gana según se llena.
export const radioSegunNivel = charca => charca.r0 * (L.radioCasiVacio + (1 - L.radioCasiVacio) * Math.sqrt(Math.max(0, charca.nivel)));

const tieneNivel = cosa => cosa.tipo === 'agua' || cosa.tipo === 'lecho';

// Una vez al día, a medianoche: se decide si hoy llueve, y cada charca pierde lo que se evapora.
// El agua de la lluvia no entra aquí: va entrando minuto a minuto mientras llueve (caerLluvia).
export function climaDelDia(mundo, hoy) {
  ponerElAire(mundo, hoy);
  sortearLluviaDeHoy(mundo, hoy);
  for (const cosa of mundo.cosas) if (tieneNivel(cosa)) evaporar(mundo, cosa, hoy);
}

// ¿Llueve hoy? Si llueve, deja apuntado cuánta agua va a caer, a qué hora empieza y cuánto dura.
function sortearLluviaDeHoy(mundo, hoy) {
  // días lluviosos esperados este mes = lluvia media del mes ÷ lluvia media de un día lluvioso
  const diasLluviososDelMes = LLUVIA_MM[hoy.mes] / L.mmPorDiaDeLluvia;
  const probabilidadDeLluvia = diasLluviososDelMes / diasDelMes(hoy.mes);
  const llueveHoy = mundo.azar() < probabilidadDeLluvia;
  if (!llueveHoy) return;

  const milimetros = -Math.log(1 - mundo.azar()) * L.mmPorDiaDeLluvia;      // unos días llueve poco y otros mucho
  const minutoEnQueEmpieza = Math.floor(mundo.azar() * L.lluviaEmpiezaAntesDe * 60);
  const minutosQueDura = Math.floor((L.lluviaDuracionMinima + mundo.azar()) * L.lluviaHoras * 60);
  // si la lluvia de ayer seguía cayendo pasada la medianoche, lo que le quedaba cae ahora de golpe: no se pierde agua
  if (mundo.lluviaPorCaer > 0) repartirEntreLasCharcas(mundo, mundo.lluviaPorCaer);
  mundo.lluviaDesde = mundo.t + minutoEnQueEmpieza;
  mundo.lluviaHasta = mundo.lluviaDesde + minutosQueDura;
  mundo.lluviaPorCaer = milimetros;
  mundo.lluviaPorMinuto = milimetros / minutosQueDura;
  mundo.lluviaTotal += milimetros;
  mundo.diasDeLluvia.push(hoy.diaAbs);
  if (mundo.diasDeLluvia.length > DIAS_DE_LLUVIA_QUE_SE_RECUERDAN) mundo.diasDeLluvia.shift();
}

// Cada minuto: si está lloviendo, cae la parte de este minuto y las charcas suben.
export function caerLluvia(mundo) {
  if (!(mundo.lluviaPorCaer > 0)) return;                  // hoy no llueve, o ya ha caído todo
  const haTerminado = mundo.t >= mundo.lluviaHasta;
  if (!haTerminado && !llueve(mundo)) return;              // todavía no ha empezado
  // al terminar cae lo poco que quede, para que el total sea exactamente el sorteado
  const milimetros = haTerminado ? mundo.lluviaPorCaer : Math.min(mundo.lluviaPorMinuto, mundo.lluviaPorCaer);
  mundo.lluviaPorCaer -= milimetros;
  repartirEntreLasCharcas(mundo, milimetros);
}

// Estos milímetros de lluvia suben el nivel de cada charca. Un lecho seco vuelve a ser agua si se llena lo bastante.
function repartirEntreLasCharcas(mundo, milimetros) {
  for (const charca of mundo.cosas) {
    if (!tieneNivel(charca)) continue;
    // se divide entre el fondo: una charca de poco fondo se llena mucho más deprisa
    const sube = (milimetros * L.llenaPorMm) / charca.fondo;
    charca.nivel = Math.min(1, charca.nivel + sube);
    if (charca.tipo === 'lecho' && charca.nivel > L.nivelVuelve) {
      const esTemporal = charca.fondo < 1;
      charca.tipo = 'agua';
      mundo.anotar(esTemporal ? 'La lluvia llenó una charca temporal.' : 'La lluvia volvió a llenar el estanque.', esTemporal ? 'charca' : 'agua', charca.x, charca.y);
    }
    charca.r = radioSegunNivel(charca);
  }
}

// Lo que pierde hoy una charca por evaporación: más cuanto más seco esté el aire.
// `secaPorDia` es lo que baja un día medio del año. Si baja demasiado se seca y queda el lecho.
function evaporar(mundo, charca, hoy) {
  const cuantoMasSecoQueLaMedia = mundo.aire.media / sequedadDeUnDiaMedio();
  // se divide entre el fondo: una charca de poco fondo se vacía mucho más deprisa
  const baja = (L.secaPorDia * cuantoMasSecoQueLaMedia) / charca.fondo;
  charca.nivel = Math.max(0, charca.nivel - baja);
  if (charca.tipo === 'agua' && charca.nivel <= L.nivelSeco) {
    const esTemporal = charca.fondo < 1;
    charca.tipo = 'lecho';
    charca.nivel = 0;
    mundo.insectos = mundo.insectos.filter(insecto => insecto.casa !== charca);      // sus insectos se van
    mundo.anotar(esTemporal ? 'Una charca temporal se secó.' : 'El estanque se secó: lleva demasiado tiempo sin llover lo suficiente.', esTemporal ? 'charca' : 'agua', charca.x, charca.y);
  }
  charca.r = radioSegunNivel(charca);
}
