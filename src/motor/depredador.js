// El depredador: una culebra que llega al lugar, caza ranas que no estén a salvo y se marcha.
// Sus números salen de la ficha de su especie (culebra.especie.numeros).
import { UNA_VUELTA } from './azar.js';
import { puntoDeEntrada, xDelAviso } from './lugar.js';
import { MIN_DIA, esDeDia } from './calendario.js';
import { ANCHO, aSalvo, masCercana } from './rana.js';
import { morir } from './destino.js';

// Una vez al día: ¿llega alguna?
export function llegadaDeDepredadores(mundo, hoy) {
  for (const especie of mundo.especiesDepredadoras) {
    const ficha = especie.numeros;
    const esTemporada = hoy.mes >= ficha.mesDesde && hoy.mes <= ficha.mesHasta;
    const hayAgua = mundo.cosas.some(cosa => cosa.tipo === 'agua');                 // sin agua no viene
    const yaHayUna = mundo.depredadores.some(otra => otra.especie === especie);
    if (!esTemporada || !hayAgua || yaHayUna) continue;
    const llegaHoy = mundo.azar() < ficha.probLlegada;
    if (!llegaHoy) continue;

    const entrada = puntoDeEntrada(mundo);
    const culebra = {
      id: mundo.sig++, especie,
      // dónde está, a qué velocidad va, hacia dónde mira y por qué punto de la orilla va en su ronda
      x: entrada.x, y: entrada.y, vx: 0, vy: 0, ax: 0, ay: 0, ang: entrada.porLaIzquierda ? 0 : Math.PI, ronda: mundo.azar() * UNA_VUELTA,
      // su visita
      llego: mundo.t, digiereHasta: 0, proximoAtaque: 0, comidas: 0,
      acecha: false, seVa: false, fuera: false, hace: 'llega', objetivo: null,
    };
    mundo.depredadores.push(culebra);
    mundo.anotar('Una culebra viperina llegó al estanque.', 'culebra', entrada.xDelAviso, culebra.y);
  }
}

// Una culebra, un minuto. Hace una sola de estas cuatro cosas: marcharse, descansar, digerir o cazar.
export function pasoCulebra(mundo, culebra, fechaYHora) {
  const charca = masCercana(mundo, culebra, 'agua');
  culebra.ax = 0;
  culebra.ay = 0;
  culebra.objetivo = null;

  if (debeMarcharse(mundo, culebra, charca, fechaYHora)) culebra.seVa = true;      // una vez decidido, no vuelve atrás

  const esDeNoche = !esDeDia(fechaYHora);
  const estaDigiriendo = mundo.t < culebra.digiereHasta;
  if (culebra.seVa) marcharse(culebra);
  else if (esDeNoche) quedarseQuieta(culebra, 'descansa: es de noche');
  else if (estaDigiriendo) quedarseQuieta(culebra, 'digiere, quieta');
  else cazar(mundo, culebra, charca);

  moverCulebra(culebra);
  anotarSiSeHaMarchado(mundo, culebra);
}

// Se marcha cuando acaba su estancia, se acaba el agua o se acaba la temporada.
function debeMarcharse(mundo, culebra, charca, fechaYHora) {
  const ficha = culebra.especie.numeros;
  const diasAqui = (mundo.t - culebra.llego) / MIN_DIA;
  return diasAqui > ficha.estancia || !charca || fechaYHora.mes > ficha.mesHasta;
}

function marcharse(culebra) {
  const ficha = culebra.especie.numeros;
  culebra.acecha = false;
  culebra.hace = 'se marcha';
  const destinoX = culebra.x < ANCHO / 2 ? -ficha.salidaDestino : ANCHO + ficha.salidaDestino;      // el borde que le queda más cerca
  tirarDeLaCulebra(culebra, destinoX, culebra.y, ficha.pesoMarcharse);
}

// De noche y mientras digiere no se mueve ni acecha: las ranas no le temen.
function quedarseQuieta(culebra, queHace) {
  const ficha = culebra.especie.numeros;
  culebra.acecha = false;
  culebra.hace = queHace;
  culebra.vx *= ficha.frenoAlDescansar;
  culebra.vy *= ficha.frenoAlDescansar;
}

// Acecha: va a por la rana expuesta más cercana, y si no ve ninguna, ronda la orilla.
function cazar(mundo, culebra, charca) {
  const ficha = culebra.especie.numeros;
  culebra.acecha = true;
  const { presa, aCuanto } = presaALaVista(mundo, culebra);
  if (!presa) {
    culebra.hace = 'ronda el estanque';
    culebra.ronda += ficha.rondaPorMinuto;
    const radioDeRonda = charca.r * ficha.radioDeRonda;
    tirarDeLaCulebra(culebra, charca.x + Math.cos(culebra.ronda) * radioDeRonda, charca.y + Math.sin(culebra.ronda) * radioDeRonda, ficha.pesoRondar);
    return;
  }
  culebra.hace = 'va a por ' + presa.nombre;
  culebra.objetivo = presa;
  tirarDeLaCulebra(culebra, presa.x, presa.y, ficha.pesoPerseguir);
  const laTieneATiro = aCuanto < ficha.alcance;
  const puedeAtacarYa = mundo.t >= culebra.proximoAtaque;
  if (laTieneATiro && puedeAtacarYa) atacar(mundo, culebra, presa);
}

// La rana más cercana que come esta culebra, que esté a la vista y no esté a salvo.
function presaALaVista(mundo, culebra) {
  let presa = null, aCuanto = culebra.especie.numeros.vista;
  for (const rana of mundo.ranas) {
    const laCome = culebra.especie.presas.includes(rana.especie.id);
    if (!laCome || aSalvo(mundo, rana)) continue;
    const distancia = Math.hypot(rana.x - culebra.x, rana.y - culebra.y);
    if (distancia < aCuanto) {
      aCuanto = distancia;
      presa = rana;
    }
  }
  return { presa, aCuanto };
}

// Un ataque: si acierta, la rana muere y la culebra pasa días digiriendo. Si falla, tarda en volver a intentarlo.
function atacar(mundo, culebra, presa) {
  const ficha = culebra.especie.numeros;
  const acierta = mundo.azar() < ficha.acierto;
  if (acierta) {
    morir(mundo, presa, 'cazada por una culebra', 'La culebra viperina cazó a ' + presa.nombre + '.');
    culebra.comidas++;
    culebra.digiereHasta = mundo.t + ficha.digestion * MIN_DIA;
  } else {
    culebra.proximoAtaque = mundo.t + ficha.esperaAtaque;
    mundo.anotar(presa.nombre + ' se le escapó a la culebra por los pelos.', 'fallo', presa.x, presa.y);
  }
}

// Una fuerza hacia un punto: lo que quiere − lo que lleva, como en los demás animales.
function tirarDeLaCulebra(culebra, x, y, peso) {
  const ficha = culebra.especie.numeros;
  const haciaX = x - culebra.x, haciaY = y - culebra.y, lejos = Math.hypot(haciaX, haciaY) || 1;
  const rapidez = lejos < ficha.distanciaDeFrenado ? (ficha.velocidad * lejos) / ficha.distanciaDeFrenado : ficha.velocidad;      // frena al acercarse
  let fuerzaX = (haciaX / lejos) * rapidez - culebra.vx, fuerzaY = (haciaY / lejos) * rapidez - culebra.vy;
  const fuerza = Math.hypot(fuerzaX, fuerzaY);
  if (fuerza > ficha.agilidad) {                     // no puede girar en seco
    fuerzaX *= ficha.agilidad / fuerza;
    fuerzaY *= ficha.agilidad / fuerza;
  }
  culebra.ax += fuerzaX * peso;
  culebra.ay += fuerzaY * peso;
}

// La aceleración cambia la velocidad, y la velocidad cambia la posición. Sin saltos: repta.
function moverCulebra(culebra) {
  const ficha = culebra.especie.numeros;
  culebra.vx += culebra.ax;
  culebra.vy += culebra.ay;
  const velocidad = Math.hypot(culebra.vx, culebra.vy);
  if (velocidad > ficha.velocidad) {
    culebra.vx *= ficha.velocidad / velocidad;
    culebra.vy *= ficha.velocidad / velocidad;
  }
  culebra.x += culebra.vx;
  culebra.y += culebra.vy;
  // gira poco a poco hacia donde se mueve
  if (velocidad > ficha.velocidadParaGirar) {
    let giro = Math.atan2(culebra.vy, culebra.vx) - culebra.ang;
    while (giro > Math.PI) giro -= 2 * Math.PI;
    while (giro < -Math.PI) giro += 2 * Math.PI;
    culebra.ang += giro * ficha.giroPorMinuto;
  }
}

// Cuando ha decidido irse y cruza el borde, ya no está: queda anotado si cazó algo.
function anotarSiSeHaMarchado(mundo, culebra) {
  const ficha = culebra.especie.numeros;
  const estaFuera = culebra.x < -ficha.salidaFuera || culebra.x > ANCHO + ficha.salidaFuera;
  if (!culebra.seVa || !estaFuera) return;
  culebra.fuera = true;
  const queCazo = culebra.comidas ? ' tras cazar ' + culebra.comidas + (culebra.comidas === 1 ? ' rana.' : ' ranas.') : ' sin cazar nada.';
  mundo.anotar('La culebra viperina se marchó' + queCazo, 'culebra', xDelAviso(culebra.x < 0), culebra.y);
}
