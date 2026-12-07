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
import { climaDelDia, radioSegunNivel, temperaturaDe } from './clima.js';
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

// Lo que solo se comprueba una vez al día: puestas, eclosiones, metamorfosis, maduración.
function cadaDia(m, f) {
  if (m.clima) {
    climaDelDia(m, f);
    m.temperatura = temperaturaDe(f);
    if (m.temperatura < L.tempInsectos) m.insectos = [];      // con frío no hay insectos
  }
  llegadaDeDepredadores(m, f);
  llegadaDeForasteros(m, f);
  const vivas = m.ranas.filter(r => r.estado !== 'muerta');

  // puesta: en época, con una hembra y un macho adultos, hidratados y en el mismo estanque
  for (const h of vivas) {
    const E = h.especie.p;
    if (f.mes >= E.puestaDesde && f.mes <= E.puestaHasta) {
      if (h.sexo !== 'h' || !h.madura || h.estado !== 'activa' || h.ultimaPuesta === f.anio || h.perdida > E.perdidaMaxPuesta) continue;
      if (h.energia < E.energiaPuesta) continue;      // sin reservas no hay huevos
      const charca = m.cosas.find(e => e.tipo === 'agua' && Math.hypot(e.x - h.x, e.y - h.y) < e.r * 1.2);
      if (!charca) continue;
      const macho = vivas.find(x => x.especie === h.especie && x.sexo === 'm' && x.madura && x.estado === 'activa' && x.perdida < E.perdidaMaxPuesta && Math.hypot(charca.x - x.x, charca.y - x.y) < charca.r * 1.2);
      if (macho && m.azar() < E.probPuesta) {
        h.ultimaPuesta = f.anio;
        h.energia -= E.costePuesta;
        m.puestas.push({ charca, especie: h.especie, dia: f.diaAbs, fase: 'huevos', madre: h.nombre, padre: macho.nombre });
        m.anotar(h.nombre + ' y ' + macho.nombre + ' hicieron una puesta: unos ' + E.huevos.toLocaleString('es-ES') + ' huevos en el agua.', 'puesta', charca.x, charca.y);
      }
    }
  }

  for (const p of m.puestas) {
    const E = p.especie.p;
    const dias = f.diaAbs - p.dia;
    if (!m.cosas.includes(p.charca) || p.charca.tipo !== 'agua') { p.fin = true; m.anotar('La puesta de ' + p.madre + ' se perdió: se quedó sin agua.', 'perdida', p.charca.x, p.charca.y); continue; }
    if (p.fase === 'huevos' && dias >= E.eclosion) { p.fase = 'renacuajos'; m.anotar('Los huevos de ' + p.madre + ' eclosionaron. Ahora son renacuajos.', 'eclosion', p.charca.x, p.charca.y); }
    if (p.fase === 'renacuajos' && dias >= E.eclosion + E.larva) {
      p.fin = true;
      const cupo = Math.round(p.charca.r / E.radioPorAdulto), sitio = cupo * 2 - vivas.length;
      const n = Math.max(1, Math.min(E.criasMin + Math.floor(m.azar() * (E.criasMax - E.criasMin + 1)), sitio));
      const nombres = [];
      for (let k = 0; k < n; k++) {
        const sexo = m.azar() < 0.5 ? 'm' : 'h';
        const nombre = NOMBRES[sexo][m.nombres[sexo]++] || 'Rana ' + m.sig;
        const a = m.azar() * 6.283;
        nuevaRana(m, p.especie, nombre, sexo, p.charca.x + Math.cos(a) * p.charca.r * 0.8, p.charca.y + Math.sin(a) * p.charca.r * 0.8, 0);
        nombres.push(nombre);
      }
      m.anotar('De miles de renacuajos, ' + (n === 1 ? 'solo una ranita salió del agua: ' : n + ' ranitas salieron del agua: ') + nombres.join(', ') + '.', 'nacimiento', p.charca.x, p.charca.y);
    }
  }
  m.puestas = m.puestas.filter(p => !p.fin);

  for (const r of vivas) {
    const o = r.sexo === 'h' ? 'a' : 'o', E = r.especie.p;
    if (!r.madura && edad(m, r) >= E.madurez) {
      r.madura = true;
      const adultas = vivas.filter(x => x.madura).length;
      const cupo = m.cosas.filter(e => e.tipo === 'agua').reduce((s, e) => s + Math.round(e.r / E.radioPorAdulto), 0);
      if (adultas > cupo && cupo > 0) { r.emigra = true; m.anotar(r.nombre + ' ya es adult' + o + ' y no cabe aquí: se va a buscar su propia charca.', 'adulto', r.x, r.y); }
      else m.anotar(r.nombre + ' ya es adult' + o + '.', 'adulto', r.x, r.y);
    }
    if (edad(m, r) > E.vejez && m.azar() < 0.01) {
      morir(m, r, 'vejez', r.nombre + ' murió de viej' + o + ', a los ' + Math.floor(edad(m, r)) + ' años.');
    }
  }

  // el día en que el mundo cumple una generación: nacer, hacerse adulta y criar
  const generacion = aniosDeUnaGeneracion(m.especie);
  const pasado = m.t - generacion * 365 * MIN_DIA;
  if (pasado >= 0 && pasado < MIN_DIA) m.anotar('El mundo cumple ' + generacion + ' años: ya ha pasado una generación entera.', 'hito');

  apuntarCenso(m);
}

// Un paso del mundo = 1 minuto simulado.
export function tic(m) {
  m.t++;
  const f = fecha(m.t);
  if ((INICIO + m.t) % MIN_DIA === 0) cadaDia(m, f);
  if (m.cosas.some(e => e.tipo === 'agua')) m.sinAguaDesde = m.t;
  moverInsectos(m);

  for (const r of m.ranas) {
    if (r.estado === 'muerta') { if (m.t - r.muertaEn > 4 * MIN_DIA) r.fuera = true; continue; }

    balanceDeAgua(m, r, f);
    if (r.perdida >= r.especie.p.letal) {
      morir(m, r, 'deshidratación', r.nombre + ' murió: perdió demasiada agua y no encontró dónde recuperarla.');
      continue;
    }

    gastarEnergia(m, r);
    if (r.energia <= 0) {
      morir(m, r, 'hambre', r.nombre + ' murió de hambre: no encontró suficiente que comer.');
      continue;
    }

    r.ax = 0; r.ay = 0;
    if (r.emigra) { r.hace = 'irse a buscar su propia charca'; r.tira = []; buscar(r, r.x < ANCHO / 2 ? -60 : ANCHO + 60, r.y, 1.5); }
    else decidir(m, r, f);
    if (r.estado !== 'activa') continue;

    if (m.azar() < 0.0015) nuevoSitio(m, r);

    // los bordes la devuelven al lugar, salvo que haya decidido irse
    const seVa = r.emigra || r.pesos.irse > Math.max(r.pesos.agua, r.pesos.refugio, r.pesos.comer, r.pesos.pasear);
    if (!seVa) {
      if (r.x < 24) r.ax += 0.2;
      if (r.x > ANCHO - 24) r.ax -= 0.2;
      if (r.y < 24) r.ay += 0.2;
      if (r.y > ALTO - 24) r.ay -= 0.2;
    }

    // las ranas se mueven a saltos: un rato quietas, un rato deprisa
    const E = r.especie.p;
    let tope = velocidadMaxima(r);
    // (una rana que huye no descansa: salta sin parar)
    if (r.pesos.huir === 0 && (m.t + r.fase) % E.saltoCiclo > E.saltoActivo) { r.vx *= 0.78; r.vy *= 0.78; r.ax = 0; r.ay = 0; }
    else { tope *= E.saltoImpulso; r.ax *= 3; r.ay *= 3; }

    r.vx += r.ax; r.vy += r.ay;
    const v = Math.hypot(r.vx, r.vy);
    if (v > tope) { r.vx *= tope / v; r.vy *= tope / v; }
    r.x += r.vx; r.y += r.vy;
    if (v > 0.08) {
      let d = Math.atan2(r.vy, r.vx) - r.ang;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      r.ang += d * 0.25;
    }

    if (r.x < -30 || r.x > ANCHO + 30) {
      r.fuera = true;
      const sinAgua = !m.cosas.some(e => e.tipo === 'agua');
      registrarDestino(m, r, r.emigra ? 'se fue: no cabía' : sinAgua ? 'se fue: sin agua' : 'se fue: sin comida');
      if (!r.emigra) m.anotar(r.nombre + (sinAgua ? ' se fue de noche a buscar otra charca.' : ' se fue de noche: aquí no había qué comer.'), 'ida', r.x, r.y);
    }
  }
  m.ranas = m.ranas.filter(r => !r.fuera);

  for (const c of m.depredadores) pasoCulebra(m, c, f);
  m.depredadores = m.depredadores.filter(c => !c.fuera);

  // ¿queda alguna rana viva? Se anota el momento en que el lugar se queda vacío
  const quedan = m.ranas.some(r => r.estado !== 'muerta');
  if (!quedan && m.sinRanasDesde === null) {
    m.sinRanasDesde = m.t;
    m.anotar('El lugar se ha quedado sin ranas.' + (m.inmigracion ? ' Puede que llegue alguna de otro estanque.' : ''), 'vacio');
  } else if (quedan) m.sinRanasDesde = null;
}

// Huella del estado: sirve para comprobar que dos ejecuciones son idénticas.
export function huella(m) {
  let h = 2166136261 >>> 0;
  const mezclar = v => { h ^= v | 0; h = Math.imul(h, 16777619) >>> 0; };
  mezclar(m.t);
  for (const r of m.ranas) { mezclar(r.id); mezclar(Math.round(r.x * 100)); mezclar(Math.round(r.y * 100)); mezclar(Math.round(r.perdida * 1e6)); }
  return h.toString(16).padStart(8, '0');
}
