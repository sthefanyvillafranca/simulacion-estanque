// El mundo: las cosas del lugar, las ranas, las puestas y el paso del tiempo.
import { L } from './lugar.js';
import { RANA_COMUN } from '../especies/rana-comun.js';
import { CULEBRA_VIPERINA } from '../especies/culebra-viperina.js';
import { registrarDestino, morir } from './destino.js';
import { llegadaDeDepredadores, pasoCulebra } from './depredador.js';
import { llegadaDeForasteros } from './inmigracion.js';
import { nuevaHistoria, apuntarCenso, aniosDeUnaGeneracion } from './historia.js';
import { crearAzar } from './azar.js';
import { MIN_DIA, INICIO, fecha, textoFecha } from './calendario.js';
import { climaDelDia, caerLluvia, radioSegunNivel, temperaturaDe } from './clima.js';
import { ANCHO, ALTO, balanceDeAgua, gastarEnergia, decidir, buscar, velocidadMaxima, nuevaRana, nuevoSitio, edad } from './rana.js';

const NOMBRES = {
  m: ['Caín', 'Abel', 'Set', 'Noé', 'Isaac', 'Jacob', 'Leví', 'Jonás'],
  h: ['Ada', 'Sila', 'Noa', 'Sara', 'Lea', 'Raquel', 'Rut', 'Dina'],
};

// Le pone al mundo sus dos formas de contar lo que pasa. Se usa al crearlo y al recuperarlo de un guardado.
export function conectar(m) {
  // anotar: escribe en el diario y avisa a quien esté mirando de que ha pasado algo, y dónde
  m.anotar = (texto, tipo = 'nota', x = null, y = null) => {
    m.diario.push({ t: m.t, texto, tipo, cuando: textoFecha(fecha(m.t)) });
    if (m.diario.length > 300) m.diario.shift();
    m.avisar(tipo, x, y, texto);
  };
  m.avisar = (tipo, x, y, texto = '') => {
    m.momentos.push({ t: m.t, tipo, x, y, texto });
    if (m.momentos.length > 60) m.momentos.shift();
  };
  return m;
}

// Crea el escenario de partida: un estanque, una pareja adulta y, si se pide, refugios.
// inmigracion: si llegan ranas de otros estanques. Sin ella, el lugar es una isla.
export function crearMundo(semilla, { refugio = true, clima = true, depredadores = true, inmigracion = true, especie = RANA_COMUN } = {}) {
  const m = {
    semilla, especie, azar: crearAzar(semilla), t: 0, sig: 1,
    cosas: [], ranas: [], puestas: [], insectos: [],
    depredadores: [],  // los que están ahora mismo en el lugar
    especiesDepredadoras: depredadores ? [CULEBRA_VIPERINA] : [],
    diario: [],        // lo que ha ido pasando, con su fecha
    momentos: [],      // avisos recientes para la pantalla: qué pasó y dónde
    diasDeLluvia: [],  // qué días ha llovido
    destinos: [],      // qué fue de cada rana que ya no está: murió o se fue
    clima,             // con clima: llueve, hay estaciones y el estanque sube y baja
    inmigracion,       // si llegan ranas de otros estanques
    lluviaDesde: -1, lluviaHasta: -1, lluviaTotal: 0,
    lluviaPorCaer: 0, lluviaPorMinuto: 0,   // el agua de la lluvia de hoy que aún no ha caído, y a qué ritmo cae
    temperatura: 20,   // sin clima, siempre templado
    inviernoAnunciado: '',
    hechos: {}, sinAguaDesde: 0, sinComidaDesde: 0, nombres: { m: 0, h: 0, f: 0 },
    sinRanasDesde: null,   // desde cuándo no queda ninguna rana viva (null: quedan)
  };
  m.historia = nuevaHistoria(m);   // el censo diario
  conectar(m);
  // posiciones y radios en unidades del mapa (1 unidad = 10 cm): el estanque mide 19 m de ancho
  const estanque = poner(m, 'agua', 330, 300, 96);
  if (clima) {
    m.temperatura = temperaturaDe(fecha(0));
    // dos charcas temporales de 10 y 9 m de ancho, a 27 y 53 m del estanque:
    // poco fondo, se llenan con las lluvias y se secan en verano
    poner(m, 'agua', 140, 110, 50, { fondo: L.fondoTemporal, nivel: 0.7 });
    poner(m, 'agua', 850, 400, 44, { fondo: L.fondoTemporal, nivel: 0.5 });
  }
  if (refugio) { poner(m, 'rocas', 720, 170, 58); poner(m, 'plantas', 545, 415, 60); }
  nuevaRana(m, especie, 'Adán', 'm', estanque.x - 30, estanque.y + 10, 3);
  nuevaRana(m, especie, 'Eva', 'h', estanque.x + 35, estanque.y - 20, 3);
  // el lugar empieza con sus insectos ya instalados
  for (const e of m.cosas) for (let k = cupoInsectos(e); k > 0; k--) nuevoInsecto(m, e);
  m.anotar('Adán y Eva viven en el estanque. Es primavera.');
  apuntarCenso(m);
  return m;
}

export function poner(m, tipo, x, y, radio, { fondo = 1, nivel = 1 } = {}) {
  const e = { id: m.sig++, tipo, x, y, r: radio, semilla: (m.azar() * 1000) | 0 };
  if (tipo === 'agua') { e.r0 = radio; e.nivel = nivel; e.fondo = fondo; e.r = radioSegunNivel(e); }
  m.cosas.push(e);
  return e;
}

export function quitar(m, cosa) {
  m.cosas = m.cosas.filter(e => e !== cosa);
  m.insectos = m.insectos.filter(i => i.casa !== cosa);   // sus insectos se van con ella
}

// Los insectos viven alrededor de las plantas, y unos pocos sobre el agua.
const cupoInsectos = e => Math.round(e.r * (e.tipo === 'plantas' ? L.insectosPorPlanta : e.tipo === 'agua' ? L.insectosPorAgua : 0));

function nuevoInsecto(m, casa) {
  const a = m.azar() * 6.283, d = Math.sqrt(m.azar()) * casa.r;
  m.insectos.push({ id: m.sig++, casa, x: casa.x + Math.cos(a) * d, y: casa.y + Math.sin(a) * d, rumbo: a, comido: false });
}

function moverInsectos(m) {
  for (const e of m.cosas) {
    const cupo = cupoInsectos(e);
    if (!cupo) continue;
    const suyos = m.insectos.filter(i => i.casa === e).length;
    // llegan más despacio sobre el agua que a las plantas
    const espera = L.llegaInsecto * (e.tipo === 'agua' ? 2 : 1);
    if (suyos < cupo && m.temperatura >= L.tempInsectos && m.azar() < 1 / espera) nuevoInsecto(m, e);
  }
  for (const i of m.insectos) {
    // revolotean sin alejarse de su mata o de su estanque
    i.rumbo += (m.azar() - 0.5) * 1.2;
    i.x += Math.cos(i.rumbo) * 0.9; i.y += Math.sin(i.rumbo) * 0.9;
    const dx = i.x - i.casa.x, dy = i.y - i.casa.y, d = Math.hypot(dx, dy);
    if (d > i.casa.r) { i.rumbo = Math.atan2(-dy, -dx); i.x = i.casa.x + (dx / d) * i.casa.r; i.y = i.casa.y + (dy / d) * i.casa.r; }
  }
  m.insectos = m.insectos.filter(i => !i.comido);
  if (m.insectos.length) m.sinComidaDesde = m.t;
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
const estaJuntoA = (animal, charca) => Math.hypot(charca.x - animal.x, charca.y - animal.y) < charca.r * animal.especie.p.orillaParaCriar;

// ¿Puede esta rana hacer una puesta hoy? Tiene que ser época, y ella una hembra adulta,
// activa, que no haya criado este año, hidratada y con reservas.
function puedeCriarHoy(rana, hoy) {
  const ficha = rana.especie.p;
  const esEpoca = hoy.mes >= ficha.puestaDesde && hoy.mes <= ficha.puestaHasta;
  const esHembraAdulta = rana.sexo === 'h' && rana.madura;
  const yaCrioEsteAnio = rana.ultimaPuesta === hoy.anio;
  const hidratada = rana.perdida <= ficha.perdidaMaxPuesta;
  const conReservas = rana.energia >= ficha.energiaPuesta;
  return esEpoca && esHembraAdulta && rana.estado === 'activa' && !yaCrioEsteAnio && hidratada && conReservas;
}

// ¿Sirve este macho de pareja? Adulto, activo, hidratado, de su especie y junto a la misma charca.
function esParejaPosible(macho, hembra, charca) {
  const ficha = hembra.especie.p;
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
    const ficha = hembra.especie.p;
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
    const ficha = puesta.especie.p;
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
  const ficha = puesta.especie.p, charca = puesta.charca;
  const adultosQueCaben = Math.round(charca.r / ficha.radioPorAdulto);
  const sitioLibre = adultosQueCaben * 2 - vivas.length;
  const sorteadas = ficha.criasMin + Math.floor(mundo.azar() * (ficha.criasMax - ficha.criasMin + 1));
  const cuantas = Math.max(1, Math.min(sorteadas, sitioLibre));      // al menos una, y no más de las que caben
  const nombres = [];
  for (let cria = 0; cria < cuantas; cria++) {
    const sexo = mundo.azar() < 0.5 ? 'm' : 'h';
    const nombre = NOMBRES[sexo][mundo.nombres[sexo]++] || 'Rana ' + mundo.sig;
    const angulo = mundo.azar() * 6.283;                               // sale por un punto cualquiera de la orilla
    nuevaRana(mundo, puesta.especie, nombre, sexo, charca.x + Math.cos(angulo) * charca.r * 0.8, charca.y + Math.sin(angulo) * charca.r * 0.8, 0);
    nombres.push(nombre);
  }
  const cuantasSalieron = cuantas === 1 ? 'solo una ranita salió del agua: ' : cuantas + ' ranitas salieron del agua: ';
  mundo.anotar('De miles de renacuajos, ' + cuantasSalieron + nombres.join(', ') + '.', 'nacimiento', charca.x, charca.y);
}

// Cada rana viva: ¿se hace adulta hoy? ¿muere de vieja?
function cumplirAnios(mundo, vivas) {
  for (const rana of vivas) {
    const ficha = rana.especie.p, terminacion = rana.sexo === 'h' ? 'a' : 'o';
    const aniosCumplidos = edad(mundo, rana);
    if (!rana.madura && aniosCumplidos >= ficha.madurez) {
      rana.madura = true;
      const adultas = vivas.filter(otra => otra.madura).length;
      const adultosQueCaben = mundo.cosas.filter(cosa => cosa.tipo === 'agua').reduce((suma, charca) => suma + Math.round(charca.r / ficha.radioPorAdulto), 0);
      const noCabe = adultas > adultosQueCaben && adultosQueCaben > 0;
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
  const ficha = rana.especie.p;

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
  empujarDesdeLosBordes(rana);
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
  buscar(rana, destinoX, rana.y, rana.especie.p.pesoIrseSinSitio);
}

// Los bordes del mapa la devuelven al lugar, salvo que haya decidido irse.
function empujarDesdeLosBordes(rana) {
  const pesos = rana.pesos;
  const quiereIrse = rana.emigra || pesos.irse > Math.max(pesos.agua, pesos.refugio, pesos.comer, pesos.pasear);
  if (quiereIrse) return;
  if (rana.x < L.margenDelBorde) rana.ax += L.empujeDelBorde;
  if (rana.x > ANCHO - L.margenDelBorde) rana.ax -= L.empujeDelBorde;
  if (rana.y < L.margenDelBorde) rana.ay += L.empujeDelBorde;
  if (rana.y > ALTO - L.margenDelBorde) rana.ay -= L.empujeDelBorde;
}

// Las ranas se mueven a saltos: un rato quietas, un rato deprisa.
// Devuelve la velocidad máxima que puede llevar en este minuto.
function saltarODescansar(mundo, rana) {
  const ficha = rana.especie.p;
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
  const ficha = rana.especie.p;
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

// Huella del estado: sirve para comprobar que dos ejecuciones son idénticas.
export function huella(m) {
  let h = 2166136261 >>> 0;
  const mezclar = v => { h ^= v | 0; h = Math.imul(h, 16777619) >>> 0; };
  mezclar(m.t);
  for (const r of m.ranas) { mezclar(r.id); mezclar(Math.round(r.x * 100)); mezclar(Math.round(r.y * 100)); mezclar(Math.round(r.perdida * 1e6)); }
  return h.toString(16).padStart(8, '0');
}
