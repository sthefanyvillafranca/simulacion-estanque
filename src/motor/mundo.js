// El mundo: cómo empieza, qué hay en él y cómo pasa el tiempo.
// De arriba abajo: contar lo que pasa · el primer día · poner y quitar cosas · los insectos ·
// lo que ocurre una vez al día · lo que ocurre cada minuto · la huella.
import { L, ESCENARIO, aUnidades } from './lugar.js';
import { RANA_COMUN } from '../especies/rana-comun.js';
import { CULEBRA_VIPERINA } from '../especies/culebra-viperina.js';
import { registrarDestino, morir } from './destino.js';
import { llegadaDeDepredadores, pasoCulebra } from './depredador.js';
import { llegadaDeForasteros } from './inmigracion.js';
import { nuevaHistoria, apuntarCenso, aniosDeUnaGeneracion } from './historia.js';
import { crearAzar, UNA_VUELTA } from './azar.js';
import { MIN_DIA, INICIO, fecha, textoFecha } from './calendario.js';
import { climaDelDia, caerLluvia, radioSegunNivel, temperaturaDe, ponerElAire } from './clima.js';
import { ANCHO, ALTO, balanceDeAgua, gastarEnergia, decidir, buscar, velocidadMaxima, nuevaRana, nuevoSitio, edad, adultosQueCaben, empujar } from './rana.js';

// Los nombres de las crías, por orden de nacimiento. Cuando se acaban, se llaman «Rana» y un número.
const NOMBRES = {
  m: ['Caín', 'Abel', 'Set', 'Noé', 'Isaac', 'Jacob', 'Leví', 'Jonás'],
  h: ['Ada', 'Sila', 'Noa', 'Sara', 'Lea', 'Raquel', 'Rut', 'Dina'],
};

// Cuánto se guarda de lo que va pasando. No son números del modelo: solo ocupan memoria.
const APUNTES_QUE_GUARDA_EL_DIARIO = 300;
const AVISOS_QUE_ESPERAN_A_LA_PANTALLA = 60;

// ---------- contar lo que pasa ----------
// Le pone al mundo sus dos formas de contar lo que pasa. Se usa al crearlo y al recuperarlo de un guardado.
export function conectar(mundo) {
  // anotar: lo escribe en el diario, con su fecha, y además avisa a quien esté mirando
  mundo.anotar = (texto, tipo = 'nota', x = null, y = null) => {
    mundo.diario.push({ t: mundo.t, texto, tipo, cuando: textoFecha(fecha(mundo.t)) });
    if (mundo.diario.length > APUNTES_QUE_GUARDA_EL_DIARIO) mundo.diario.shift();
    mundo.avisar(tipo, x, y, texto);
  };
  // avisar: deja dicho qué ha pasado y dónde, para que la pantalla lo señale. No queda en el diario
  mundo.avisar = (tipo, x, y, texto = '') => {
    mundo.momentos.push({ t: mundo.t, tipo, x, y, texto });
    if (mundo.momentos.length > AVISOS_QUE_ESPERAN_A_LA_PANTALLA) mundo.momentos.shift();
  };
  return mundo;
}

// ---------- el mundo el primer día ----------
// Crea el mundo de partida: el lugar, la pareja y sus insectos. Lo que se le pide:
//   refugio       si hay rocas y plantas
//   clima         si llueve, hay estaciones y las charcas suben y bajan. Sin clima: siempre el mismo día de abril
//   depredadores  si puede llegar la culebra
//   inmigracion   si llegan ranas de otros estanques. Sin ella, el lugar es una isla
//   especie       la ficha con la que nacen las ranas
export function crearMundo(semilla, { refugio = true, clima = true, depredadores = true, inmigracion = true, especie = RANA_COMUN } = {}) {
  const mundo = {
    semilla, especie, clima, inmigracion,
    azar: crearAzar(semilla),
    t: 0,                    // el reloj: minutos desde que empezó el mundo
    sig: 1,                  // el próximo número de identidad que se va a repartir
    // lo que hay
    cosas: [],               // agua, lechos secos, rocas y plantas
    ranas: [], puestas: [], insectos: [],
    depredadores: [],        // los que están ahora mismo en el lugar
    especiesDepredadoras: depredadores ? [CULEBRA_VIPERINA] : [],
    // el tiempo que hace
    temperatura: 0, aire: null,   // se ponen justo debajo: la temperatura media de hoy y lo seco que está el aire
    lluviaDesde: -1, lluviaHasta: -1, lluviaTotal: 0,
    lluviaPorCaer: 0, lluviaPorMinuto: 0,   // el agua de la lluvia de hoy que aún no ha caído, y a qué ritmo cae
    // lo que se va apuntando
    diario: [],              // lo que ha ido pasando, con su fecha
    momentos: [],            // avisos recientes para la pantalla: qué pasó y dónde
    diasDeLluvia: [],        // qué días ha llovido
    destinos: [],            // qué fue de cada rana que ya no está: murió o se fue
    nombres: { m: 0, h: 0, f: 0 },      // cuántos nombres se han repartido: machos, hembras y forasteras
    inviernoAnunciado: '',
    hechos: {},              // cosas que has hecho tú y que la pantalla recuerda
    sinAguaDesde: 0, sinComidaDesde: 0,
    sinRanasDesde: null,     // desde cuándo no queda ninguna rana viva (null: quedan)
  };
  mundo.historia = nuevaHistoria(mundo);   // el censo diario
  conectar(mundo);
  // el tiempo del primer día. En un mundo sin clima se queda así para siempre: es siempre el mismo día de abril
  mundo.temperatura = temperaturaDe(fecha(0));
  ponerElAire(mundo, fecha(0));

  // el lugar. El orden importa: cada cosa que se pone consulta el azar
  const lugar = ESCENARIO;
  const estanque = poner(mundo, 'agua', aUnidades(lugar.estanque.x), aUnidades(lugar.estanque.y), aUnidades(lugar.estanque.radio));
  if (clima) {
    // charcas temporales: de poco fondo, se llenan con las lluvias y se secan en verano
    for (const charca of lugar.charcasTemporales) {
      poner(mundo, 'agua', aUnidades(charca.x), aUnidades(charca.y), aUnidades(charca.radio), { fondo: L.fondoTemporal, nivel: charca.nivel });
    }
  }
  if (refugio) {
    poner(mundo, 'rocas', aUnidades(lugar.rocas.x), aUnidades(lugar.rocas.y), aUnidades(lugar.rocas.radio));
    poner(mundo, 'plantas', aUnidades(lugar.plantas.x), aUnidades(lugar.plantas.y), aUnidades(lugar.plantas.radio));
  }
  // la pareja, junto al estanque
  for (const rana of lugar.pareja) {
    nuevaRana(mundo, especie, rana.nombre, rana.sexo, estanque.x + aUnidades(rana.x), estanque.y + aUnidades(rana.y), rana.anios);
  }
  // el lugar empieza con todos los insectos que le caben
  for (const cosa of mundo.cosas) {
    for (let quedan = cuantosInsectosCaben(cosa); quedan > 0; quedan--) nuevoInsecto(mundo, cosa);
  }
  mundo.anotar('Adán y Eva viven en el estanque. Es primavera.');
  apuntarCenso(mundo);
  return mundo;
}

// ---------- poner y quitar cosas del lugar ----------
// Pone agua, rocas o plantas. El agua además tiene nivel (0 vacía, 1 llena) y fondo (1 = el del estanque).
export function poner(mundo, tipo, x, y, radio, { fondo = 1, nivel = 1 } = {}) {
  const cosa = {
    id: mundo.sig++, tipo, x, y, r: radio,
    semilla: (mundo.azar() * 1000) | 0,              // un número fijo para dibujarla siempre igual
  };
  if (tipo === 'agua') {
    cosa.r0 = radio;                                 // su radio cuando está llena
    cosa.nivel = nivel;
    cosa.fondo = fondo;
    cosa.r = radioSegunNivel(cosa);                  // el radio con que se ve ahora
  }
  mundo.cosas.push(cosa);
  return cosa;
}

export function quitar(mundo, cosa) {
  mundo.cosas = mundo.cosas.filter(otra => otra !== cosa);
  mundo.insectos = mundo.insectos.filter(insecto => insecto.casa !== cosa);      // sus insectos se van con ella
}

// ---------- los insectos ----------
// Viven alrededor de las plantas, y unos pocos sobre el agua. Cada uno tiene su casa y no se aleja de ella.
function cuantosInsectosCaben(cosa) {
  const porMetroDeRadio = cosa.tipo === 'plantas' ? L.insectosPorPlanta : cosa.tipo === 'agua' ? L.insectosPorAgua : 0;
  return Math.round(cosa.r * porMetroDeRadio);
}

// Aparece un insecto en un punto cualquiera de su casa.
function nuevoInsecto(mundo, casa) {
  const angulo = mundo.azar() * UNA_VUELTA;
  const aCuanto = Math.sqrt(mundo.azar()) * casa.r;      // con la raíz salen repartidos por igual, no amontonados en el centro
  mundo.insectos.push({ id: mundo.sig++, casa, x: casa.x + Math.cos(angulo) * aCuanto, y: casa.y + Math.sin(angulo) * aCuanto, rumbo: angulo, comido: false });
}

// Cada minuto: llegan insectos nuevos donde faltan, y los que hay revolotean.
function moverInsectos(mundo) {
  const haceFrio = mundo.temperatura < L.tempInsectos;
  for (const cosa of mundo.cosas) {
    const caben = cuantosInsectosCaben(cosa);
    if (!caben) continue;
    const hay = mundo.insectos.filter(insecto => insecto.casa === cosa).length;
    // llegan más despacio sobre el agua que a las plantas
    const minutosDeEspera = L.llegaInsecto * (cosa.tipo === 'agua' ? L.esperaInsectoEnAgua : 1);
    if (hay < caben && !haceFrio && mundo.azar() < 1 / minutosDeEspera) nuevoInsecto(mundo, cosa);
  }
  for (const insecto of mundo.insectos) {
    insecto.rumbo += (mundo.azar() - 0.5) * L.giroDelInsecto;
    insecto.x += Math.cos(insecto.rumbo) * L.velocidadInsecto;
    insecto.y += Math.sin(insecto.rumbo) * L.velocidadInsecto;
    // si se sale de su casa, vuelve al borde y se da la vuelta hacia el centro
    const casa = insecto.casa;
    const desdeElCentroX = insecto.x - casa.x, desdeElCentroY = insecto.y - casa.y, lejos = Math.hypot(desdeElCentroX, desdeElCentroY);
    if (lejos > casa.r) {
      insecto.rumbo = Math.atan2(-desdeElCentroY, -desdeElCentroX);
      insecto.x = casa.x + (desdeElCentroX / lejos) * casa.r;
      insecto.y = casa.y + (desdeElCentroY / lejos) * casa.r;
    }
  }
  mundo.insectos = mundo.insectos.filter(insecto => !insecto.comido);      // los que se han comido las ranas desaparecen
  if (mundo.insectos.length) mundo.sinComidaDesde = mundo.t;              // se recuerda el último minuto en que hubo comida
}

// ---------- una vez al día, a medianoche ----------
// El orden importa: el azar se consulta en este orden, y cambiarlo cambiaría el mundo.
function cadaDia(mundo, hoy) {
  if (mundo.clima) elTiempoDeHoy(mundo, hoy);
  llegadaDeDepredadores(mundo, hoy);
  llegadaDeForasteros(mundo, hoy);
  // las que están vivas ahora. Las que nazcan hoy no entran en esta lista: no crían ni cumplen años hoy
  const vivas = mundo.ranas.filter(rana => rana.estado !== 'muerta');
  hacerPuestas(mundo, hoy, vivas);
  avanzarPuestas(mundo, hoy, vivas);
  cumplirAnios(mundo, vivas);
  anotarSiCumpleUnaGeneracion(mundo);
  apuntarCenso(mundo);
}

// La lluvia, el nivel de las charcas y la temperatura de hoy.
function elTiempoDeHoy(mundo, hoy) {
  climaDelDia(mundo, hoy);
  mundo.temperatura = temperaturaDe(hoy);
  const haceFrioParaLosInsectos = mundo.temperatura < L.tempInsectos;
  if (haceFrioParaLosInsectos) mundo.insectos = [];
}

// «Junto a una charca»: a menos de `orillaParaCriar` radios de su centro.
const estaJuntoA = (animal, charca) => Math.hypot(charca.x - animal.x, charca.y - animal.y) < charca.r * animal.especie.numeros.orillaParaCriar;

// ¿Puede esta rana hacer una puesta hoy? Tiene que ser época, y ella una hembra adulta,
// activa, que no haya criado este año, hidratada y con reservas.
function puedeCriarHoy(rana, hoy) {
  const ficha = rana.especie.numeros;
  const esEpoca = hoy.mes >= ficha.puestaDesde && hoy.mes <= ficha.puestaHasta;
  const esHembraAdulta = rana.sexo === 'h' && rana.madura;
  const yaCrioEsteAnio = rana.ultimaPuesta === hoy.anio;
  const hidratada = rana.perdida <= ficha.perdidaMaxPuesta;
  const conReservas = rana.energia >= ficha.energiaPuesta;
  return esEpoca && esHembraAdulta && rana.estado === 'activa' && !yaCrioEsteAnio && hidratada && conReservas;
}

// ¿Sirve este macho de pareja? Adulto, activo, hidratado, de su especie y junto a la misma charca.
function esParejaPosible(macho, hembra, charca) {
  const ficha = hembra.especie.numeros;
  return macho.especie === hembra.especie && macho.sexo === 'm' && macho.madura && macho.estado === 'activa'
    && macho.perdida < ficha.perdidaMaxPuesta && estaJuntoA(macho, charca);
}

// Las puestas de hoy: cada hembra que puede, con un macho junto a su charca y algo de suerte.
function hacerPuestas(mundo, hoy, vivas) {
  for (const hembra of vivas) {
    if (!puedeCriarHoy(hembra, hoy)) continue;
    const charca = mundo.cosas.find(cosa => cosa.tipo === 'agua' && estaJuntoA(hembra, cosa));
    if (!charca) continue;
    const macho = vivas.find(rana => esParejaPosible(rana, hembra, charca));
    if (!macho) continue;
    const ficha = hembra.especie.numeros;
    const hayPuesta = mundo.azar() < ficha.probPuesta;
    if (!hayPuesta) continue;

    hembra.ultimaPuesta = hoy.anio;
    hembra.energia -= ficha.costePuesta;
    mundo.puestas.push({ charca, especie: hembra.especie, dia: hoy.diaAbs, fase: 'huevos', madre: hembra.nombre, padre: macho.nombre });
    mundo.anotar(hembra.nombre + ' y ' + macho.nombre + ' hicieron una puesta: unos ' + ficha.huevos.toLocaleString('es-ES') + ' huevos en el agua.', 'puesta', charca.x, charca.y);
  }
}

// Cada puesta avanza con los días: se pierde si se queda sin agua, eclosiona, y al final salen las crías.
function avanzarPuestas(mundo, hoy, vivas) {
  for (const puesta of mundo.puestas) {
    const ficha = puesta.especie.numeros;
    const diasDesdeLaPuesta = hoy.diaAbs - puesta.dia;
    const sigueHabiendoAgua = mundo.cosas.includes(puesta.charca) && puesta.charca.tipo === 'agua';
    if (!sigueHabiendoAgua) {
      puesta.fin = true;
      mundo.anotar('La puesta de ' + puesta.madre + ' se perdió: se quedó sin agua.', 'perdida', puesta.charca.x, puesta.charca.y);
      continue;
    }
    if (puesta.fase === 'huevos' && diasDesdeLaPuesta >= ficha.eclosion) {
      puesta.fase = 'renacuajos';
      mundo.anotar('Los huevos de ' + puesta.madre + ' eclosionaron. Ahora son renacuajos.', 'eclosion', puesta.charca.x, puesta.charca.y);
    }
    if (puesta.fase === 'renacuajos' && diasDesdeLaPuesta >= ficha.eclosion + ficha.larva) {
      puesta.fin = true;
      salirDelAgua(mundo, puesta, vivas);
    }
  }
  mundo.puestas = mundo.puestas.filter(puesta => !puesta.fin);
}

// De miles de renacuajos salen del agua unas pocas ranitas: se sortea cuántas, y el sexo de cada una.
function salirDelAgua(mundo, puesta, vivas) {
  const ficha = puesta.especie.numeros, charca = puesta.charca;
  const adultosEnEstaCharca = Math.round(charca.r / ficha.radioPorAdulto);
  const sitioLibre = adultosEnEstaCharca * ficha.ranasPorAdultoQueCabe - vivas.length;
  const sorteadas = ficha.criasMin + Math.floor(mundo.azar() * (ficha.criasMax - ficha.criasMin + 1));
  const cuantas = Math.max(1, Math.min(sorteadas, sitioLibre));      // al menos una, y no más de las que caben
  const nombres = [];
  for (let cria = 0; cria < cuantas; cria++) {
    const sexo = mundo.azar() < ficha.probMachoAlNacer ? 'm' : 'h';
    const nombre = NOMBRES[sexo][mundo.nombres[sexo]++] || 'Rana ' + mundo.sig;
    const angulo = mundo.azar() * UNA_VUELTA;                          // sale por un punto cualquiera de la orilla
    const aCuanto = charca.r * ficha.orillaAlSalir;
    nuevaRana(mundo, puesta.especie, nombre, sexo, charca.x + Math.cos(angulo) * aCuanto, charca.y + Math.sin(angulo) * aCuanto, 0);
    nombres.push(nombre);
  }
  const cuantasSalieron = cuantas === 1 ? 'solo una ranita salió del agua: ' : cuantas + ' ranitas salieron del agua: ';
  mundo.anotar('De miles de renacuajos, ' + cuantasSalieron + nombres.join(', ') + '.', 'nacimiento', charca.x, charca.y);
}

// Cada rana viva: ¿se hace adulta hoy? ¿muere de vieja?
function cumplirAnios(mundo, vivas) {
  for (const rana of vivas) {
    const ficha = rana.especie.numeros, terminacion = rana.sexo === 'h' ? 'a' : 'o';
    const aniosCumplidos = edad(mundo, rana);
    if (!rana.madura && aniosCumplidos >= ficha.madurez) {
      rana.madura = true;
      const adultas = vivas.filter(otra => otra.madura).length;
      const caben = adultosQueCaben(mundo, ficha);
      const noCabe = adultas > caben && caben > 0;
      if (noCabe) {
        rana.emigra = true;
        mundo.anotar(rana.nombre + ' ya es adult' + terminacion + ' y no cabe aquí: se va a buscar su propia charca.', 'adulto', rana.x, rana.y);
      } else {
        mundo.anotar(rana.nombre + ' ya es adult' + terminacion + '.', 'adulto', rana.x, rana.y);
      }
    }
    const esVieja = aniosCumplidos > ficha.vejez;
    if (esVieja && mundo.azar() < ficha.probMorirDeVieja) {
      morir(mundo, rana, 'vejez', rana.nombre + ' murió de viej' + terminacion + ', a los ' + Math.floor(aniosCumplidos) + ' años.');
    }
  }
}

// El día en que el mundo cumple una generación: nacer, hacerse adulta y criar.
function anotarSiCumpleUnaGeneracion(mundo) {
  const aniosDeGeneracion = aniosDeUnaGeneracion(mundo.especie);
  const minutosDesdeQueLosCumplio = mundo.t - aniosDeGeneracion * 365 * MIN_DIA;
  const losCumpleHoy = minutosDesdeQueLosCumplio >= 0 && minutosDesdeQueLosCumplio < MIN_DIA;
  if (losCumpleHoy) mundo.anotar('El mundo cumple ' + aniosDeGeneracion + ' años: ya ha pasado una generación entera.', 'hito');
}

// ---------- cada minuto ----------
// Un paso del mundo = 1 minuto simulado.
export function tic(mundo) {
  mundo.t++;
  const fechaYHora = fecha(mundo.t);
  const esMedianoche = (INICIO + mundo.t) % MIN_DIA === 0;
  if (esMedianoche) cadaDia(mundo, fechaYHora);
  caerLluvia(mundo);                                // si está lloviendo, las charcas van subiendo
  const hayAgua = mundo.cosas.some(cosa => cosa.tipo === 'agua');
  if (hayAgua) mundo.sinAguaDesde = mundo.t;
  moverInsectos(mundo);

  for (const rana of mundo.ranas) minutoDeUnaRana(mundo, rana, fechaYHora);
  mundo.ranas = mundo.ranas.filter(rana => !rana.fuera);

  for (const culebra of mundo.depredadores) pasoCulebra(mundo, culebra, fechaYHora);
  mundo.depredadores = mundo.depredadores.filter(culebra => !culebra.fuera);

  anotarSiSeQuedaVacio(mundo);
}

// Una rana, un minuto: agua → energía → decide → se mueve.
function minutoDeUnaRana(mundo, rana, fechaYHora) {
  if (rana.estado === 'muerta') {
    const minutosMuerta = mundo.t - rana.muertaEn;
    if (minutosMuerta > L.diasQueSeVeUnCuerpo * MIN_DIA) rana.fuera = true;
    return;
  }
  const ficha = rana.especie.numeros;

  // 1. agua: pierde o recupera. Si llega al límite, muere
  balanceDeAgua(mundo, rana, fechaYHora);
  if (rana.perdida >= ficha.letal) {
    morir(mundo, rana, 'deshidratación', rana.nombre + ' murió: perdió demasiada agua y no encontró dónde recuperarla.');
    return;
  }

  // 2. energía: gasta un poco. Si se le acaba, muere
  gastarEnergia(mundo, rana);
  if (rana.energia <= 0) {
    morir(mundo, rana, 'hambre', rana.nombre + ' murió de hambre: no encontró suficiente que comer.');
    return;
  }

  // 3. decide: sus pesos se convierten en fuerzas, que se suman en rana.ax y rana.ay
  rana.ax = 0;
  rana.ay = 0;
  if (rana.emigra) caminarHaciaFuera(rana);
  else decidir(mundo, rana, fechaYHora);
  if (rana.estado !== 'activa') return;              // aletargada, hibernando: no se mueve
  if (mundo.azar() < ficha.probCambiarDeSitio) nuevoSitio(mundo, rana);

  // 4. se mueve
  noSalirseDelMapa(rana);
  const velocidadTope = saltarODescansar(mundo, rana);
  avanzarUnMinuto(rana, velocidadTope);

  // 5. ¿ha salido del mapa?
  anotarSiSeHaIdo(mundo, rana);
}

// La recién adulta que no cabe: camina hacia el borde más cercano, izquierdo o derecho.
function caminarHaciaFuera(rana) {
  rana.hace = 'irse a buscar su propia charca';
  rana.tira = [];
  const destinoX = rana.x < ANCHO / 2 ? -L.destinoAlIrse : ANCHO + L.destinoAlIrse;
  buscar(rana, destinoX, rana.y, rana.especie.numeros.pesoIrseSinSitio);
}

// No salirse del mapa, salvo que haya decidido irse. Es la conducta «stay within walls» de The Nature of Code:
// cerca de un borde quiere ir a su velocidad máxima en dirección contraria a ese borde,
// conservando lo que lleve en la otra dirección. La fuerza sale de la fórmula de siempre.
function noSalirseDelMapa(rana) {
  const pesos = rana.pesos;
  const quiereIrse = rana.emigra || pesos.irse > Math.max(pesos.agua, pesos.refugio, pesos.comer, pesos.pasear);
  if (quiereIrse) return;
  const tope = velocidadMaxima(rana);
  let quieroX = rana.vx, quieroY = rana.vy, cercaDeUnBorde = false;
  if (rana.x < L.margenDelBorde) { quieroX = tope; cercaDeUnBorde = true; }
  else if (rana.x > ANCHO - L.margenDelBorde) { quieroX = -tope; cercaDeUnBorde = true; }
  if (rana.y < L.margenDelBorde) { quieroY = tope; cercaDeUnBorde = true; }
  else if (rana.y > ALTO - L.margenDelBorde) { quieroY = -tope; cercaDeUnBorde = true; }
  if (!cercaDeUnBorde) return;
  const largo = Math.hypot(quieroX, quieroY);        // se ajusta para que la velocidad deseada sea justo la máxima
  empujar(rana, (quieroX / largo) * tope - rana.vx, (quieroY / largo) * tope - rana.vy, L.pesoDelBorde);
}

// Las ranas se mueven a saltos: un rato quietas, un rato deprisa.
// Devuelve la velocidad máxima que puede llevar en este minuto.
function saltarODescansar(mundo, rana) {
  const ficha = rana.especie.numeros;
  const minutoDelCiclo = (mundo.t + rana.fase) % ficha.saltoCiclo;
  const huye = rana.pesos.huir !== 0;                 // una rana que huye no descansa: salta sin parar
  const descansa = !huye && minutoDelCiclo > ficha.saltoActivo;
  if (descansa) {
    rana.vx *= ficha.frenoAlDescansar;
    rana.vy *= ficha.frenoAlDescansar;
    rana.ax = 0;
    rana.ay = 0;
    return velocidadMaxima(rana);
  }
  rana.ax *= ficha.saltoFuerza;
  rana.ay *= ficha.saltoFuerza;
  return velocidadMaxima(rana) * ficha.saltoImpulso;
}

// La aceleración cambia la velocidad, y la velocidad cambia la posición.
function avanzarUnMinuto(rana, velocidadTope) {
  rana.vx += rana.ax;
  rana.vy += rana.ay;
  const velocidad = Math.hypot(rana.vx, rana.vy);
  if (velocidad > velocidadTope) {
    rana.vx *= velocidadTope / velocidad;
    rana.vy *= velocidadTope / velocidad;
  }
  rana.x += rana.vx;
  rana.y += rana.vy;
  // gira poco a poco hacia donde se mueve
  const ficha = rana.especie.numeros;
  if (velocidad > ficha.velocidadParaGirar) {
    let giro = Math.atan2(rana.vy, rana.vx) - rana.ang;
    while (giro > Math.PI) giro -= 2 * Math.PI;
    while (giro < -Math.PI) giro += 2 * Math.PI;
    rana.ang += giro * ficha.giroPorMinuto;
  }
}

// Si ha cruzado el borde izquierdo o el derecho, ya no está: queda apuntado por qué se fue.
function anotarSiSeHaIdo(mundo, rana) {
  const estaFuera = rana.x < -L.fueraDelMapa || rana.x > ANCHO + L.fueraDelMapa;
  if (!estaFuera) return;
  rana.fuera = true;
  const sinAgua = !mundo.cosas.some(cosa => cosa.tipo === 'agua');
  const motivo = rana.emigra ? 'se fue: no cabía' : sinAgua ? 'se fue: sin agua' : 'se fue: sin comida';
  registrarDestino(mundo, rana, motivo);
  if (!rana.emigra) {
    mundo.anotar(rana.nombre + (sinAgua ? ' se fue de noche a buscar otra charca.' : ' se fue de noche: aquí no había qué comer.'), 'ida', rana.x, rana.y);
  }
}

// ¿Queda alguna rana viva? Se anota el momento en que el lugar se queda vacío.
function anotarSiSeQuedaVacio(mundo) {
  const quedanRanas = mundo.ranas.some(rana => rana.estado !== 'muerta');
  if (quedanRanas) {
    mundo.sinRanasDesde = null;
    return;
  }
  if (mundo.sinRanasDesde !== null) return;           // ya estaba anotado
  mundo.sinRanasDesde = mundo.t;
  mundo.anotar('El lugar se ha quedado sin ranas.' + (mundo.inmigracion ? ' Puede que llegue alguna de otro estanque.' : ''), 'vacio');
}

// ---------- comprobar que dos mundos son el mismo ----------
// La huella resume el estado en ocho letras y cifras. Si dos mundos tienen la misma huella,
// han llegado al mismo minuto con las mismas ranas en los mismos sitios y con la misma sed.
export function huella(mundo) {
  let resumen = 2166136261 >>> 0;                    // el método se llama FNV-1a; estos dos números son los suyos
  const mezclar = valor => {
    resumen ^= valor | 0;
    resumen = Math.imul(resumen, 16777619) >>> 0;
  };
  mezclar(mundo.t);
  for (const rana of mundo.ranas) {
    mezclar(rana.id);
    mezclar(Math.round(rana.x * 100));
    mezclar(Math.round(rana.y * 100));
    mezclar(Math.round(rana.perdida * 1e6));
  }
  return resumen.toString(16).padStart(8, '0');
}
