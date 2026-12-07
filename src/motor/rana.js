// Un animal, un minuto: balance de agua → energía → pesos → fuerzas.
// Todos los números salen de la ficha de su especie (r.especie.p).
import { MIN_DIA, esDeDia, calor } from './calendario.js';
import { llueve } from './clima.js';

// El mapa, en unidades del motor. Con la escala de lugar.js (1 unidad = 10 cm) son 96 × 56 m.
export const ANCHO = 960;
export const ALTO = 560;

export function balanceDeAgua(m, r, f) {
  const E = r.especie.p;
  // ¿está dentro de algún estanque?
  r.enAgua = m.cosas.some(e => e.tipo === 'agua' && Math.hypot(e.x - r.x, e.y - r.y) < e.r);
  if (r.enAgua) { r.perdida = Math.max(0, r.perdida - E.bebe); return; }
  // bajo la lluvia no pierde agua: la recupera despacio por la piel
  if (llueve(m)) { r.perdida = Math.max(0, r.perdida - E.bebeLluvia); return; }
  // fuera del agua pierde por la piel: menos de noche, a cubierto o aletargada
  let ritmo = E.evapora * calor(f) * (esDeDia(f) ? 1 : E.noche);
  r.cobijo = null;
  for (const e of m.cosas) {
    if (Math.hypot(e.x - r.x, e.y - r.y) >= e.r) continue;
    if (e.tipo === 'rocas') r.cobijo = 'rocas';
    else if (e.tipo === 'plantas' && !r.cobijo) r.cobijo = 'plantas';
  }
  if (r.cobijo === 'rocas') ritmo *= E.bajoRoca;
  if (r.cobijo === 'plantas') ritmo *= E.entrePlantas;
  if (r.estado === 'aletargada' || r.estado === 'invernando') ritmo *= E.letargo;
  r.perdida += ritmo;
  if (r.perdida > r.perdidaMax) r.perdidaMax = r.perdida;
}

// Vivir gasta energía: la rana la repone comiendo insectos.
export function gastarEnergia(m, r) {
  const E = r.especie.p;
  const ritmo = 1 / (E.ayuno * MIN_DIA);            // reservas llenas ÷ días de ayuno
  r.energia -= ritmo * (r.estado === 'aletargada' ? E.letargoEnergia : r.estado === 'invernando' ? E.inviernoEnergia : 1);
}

// ¿Hay cerca un depredador despierto que coma animales como este?
export function peligroCerca(m, r) {
  let peor = null, d = r.especie.p.distanciaHuida;
  for (const c of m.depredadores) {
    if (!c.acecha || !c.especie.presas.includes(r.especie.id)) continue;
    const q = Math.hypot(c.x - r.x, c.y - r.y);
    if (q < d) { d = q; peor = c; }
  }
  return peor;
}

// A salvo de un depredador: aletargada, enterrada en el fango o metida entre las rocas.
export function aSalvo(m, r) {
  if (r.estado !== 'activa' || m.t < r.escondidaHasta) return true;
  return m.cosas.some(e => e.tipo === 'rocas' && Math.hypot(e.x - r.x, e.y - r.y) < e.r);
}

export function calcularPesos(m, r, f) {
  const E = r.especie.p;
  r.peligro = peligroCerca(m, r);
  // la sed va de 0 (hidratada) a 1 (en el umbral en que empieza a moverse peor)
  const sed = Math.min(1.5, r.perdida / E.torpe);
  const hayAgua = m.cosas.some(e => e.tipo === 'agua');
  const hayRefugio = m.cosas.some(e => e.tipo === 'rocas' || e.tipo === 'plantas');
  const diasSinAgua = hayAgua ? 0 : (m.t - m.sinAguaDesde) / MIN_DIA;
  // el hambre va de 0 (reservas llenas) a 1 (vacías)
  const hambre = 1 - r.energia;
  const hayComida = m.insectos.length > 0;
  const diasSinComida = hayComida ? 0 : (m.t - m.sinComidaDesde) / MIN_DIA;
  // de noche o lloviendo es cuando menos agua se pierde: buen momento para viajar
  const buenMomento = !esDeDia(f) || llueve(m);
  r.pesos = {
    // el agua siempre le tira un poco; con sed, mucho
    agua: hayAgua ? E.pesoAguaBase + sed * E.pesoAguaSed : 0,
    // el refugio tira cuando hay sed y más de día; casi nada si hay agua
    refugio: hayRefugio ? sed * (esDeDia(f) ? E.pesoRefugioDia : E.pesoRefugioNoche) * (hayAgua ? E.refugioSiHayAgua : 1) : 0,
    // irse a buscar otra charca: solo de noche, y más cuantos más días sin agua
    // (las ranas caseras tardan más en decidirse que las viajeras)
    irse: Math.max(
      !hayAgua && buenMomento ? Math.min(E.pesoIrseTope, (diasSinAgua * E.irsePorDiaSinAgua) / r.arraigo) : 0,
      // también se va si lleva días sin nada que comer y ya tiene hambre
      !hayComida && buenMomento && hambre > E.hambreParaIrse ? Math.min(E.pesoIrseTope, (diasSinComida * E.irsePorDiaSinComida) / r.arraigo) : 0,
    ),
    // comer: poco con las reservas llenas, mucho cuando se vacían.
    // La sed le quita las ganas: primero beber, luego cazar
    comer: hayComida ? hambre * hambre * E.pesoComer * Math.max(0, 1 - sed) : 0,
    // con lluvia se anima a moverse más
    pasear: llueve(m) ? E.pesoPasearLluvia : E.pesoPasear,
    // huir: nada si no hay peligro, y más que cualquier otra cosa si lo hay
    huir: r.peligro ? E.pesoHuir : 0,
  };
}

export function decidir(m, r, f) {
  const E = r.especie.p;
  calcularPesos(m, r, f);
  const hayAgua = m.cosas.some(e => e.tipo === 'agua');
  r.tira = [];

  // invierno: por debajo de su temperatura de actividad, hiberna
  const frio = m.temperatura < E.tempActividad;
  if (r.estado === 'invernando') {
    if (frio) { r.hace = 'hibernando'; return; }
    r.estado = 'activa';
    if (m.inviernoAnunciado !== 'fin' + f.anio) { m.inviernoAnunciado = 'fin' + f.anio; m.anotar('Vuelve el calor: las ranas despiertan de la hibernación.', 'invierno', r.x, r.y); }
  }
  if (frio && r.estado === 'activa') {
    // busca dónde pasarlo: el fondo del agua o, si no hay, un refugio
    const sitio = masCercana(m, r, 'agua') || masCercana(m, r, 'rocas') || masCercana(m, r, 'plantas');
    if (sitio) {
      r.hace = 'buscar dónde pasar el invierno';
      buscar(r, sitio.x, sitio.y, 3); r.tira.push([sitio.x, sitio.y, 3]);
      if (Math.hypot(sitio.x - r.x, sitio.y - r.y) < sitio.r * 0.5) {
        r.estado = 'invernando'; r.vx = r.vy = 0;
        if (m.inviernoAnunciado !== 'ini' + f.anio) { m.inviernoAnunciado = 'ini' + f.anio; m.anotar('Llega el frío: las ranas se entierran para pasar el invierno.', 'invierno', r.x, r.y); }
      }
      return;
    }
  }

  // aletargada: no se mueve. Despierta cuando vuelve a haber agua
  if (r.estado === 'aletargada') {
    if (hayAgua) { r.estado = 'activa'; m.anotar(r.nombre + ' despertó: vuelve a haber agua.', 'letargo', r.x, r.y); }
    else { r.hace = 'aletargada, esperando agua'; return; }
  }
  // sin agua, con sed y ya a cubierto: se aletarga
  if (!hayAgua && r.cobijo && r.perdida > E.umbralLetargo) {
    r.estado = 'aletargada'; r.vx = r.vy = 0; r.letargos++;
    m.anotar(r.nombre + ' se aletargó bajo ' + (r.cobijo === 'rocas' ? 'las rocas' : 'las plantas') + ' para gastar menos agua.', 'letargo', r.x, r.y);
    return;
  }

  // enterrada en el fango: no se mueve hasta que se le pasa el susto
  if (m.t < r.escondidaHasta) { r.hace = 'escondida en el fango'; r.vx *= 0.5; r.vy *= 0.5; return; }
  // con un depredador cerca solo huye: al agua si la hay, y si no, lejos de él
  if (r.pesos.huir > 0) {
    const charca = masCercana(m, r, 'agua');
    r.hace = 'huir de la culebra';
    if (charca) {
      buscar(r, charca.x, charca.y, r.pesos.huir); r.tira.push([charca.x, charca.y, r.pesos.huir]);
      if (Math.hypot(charca.x - r.x, charca.y - r.y) < charca.r * 0.5) {
        r.escondidaHasta = m.t + E.minutosEscondida;       // llegó al fondo: se entierra
        m.avisar('escondite', r.x, r.y);
      }
    } else {
      const x = r.x + (r.x - r.peligro.x), y = r.y + (r.y - r.peligro.y);
      buscar(r, x, y, r.pesos.huir); r.tira.push([x, y, r.pesos.huir]);
    }
    return;
  }

  // cada peso se convierte en una fuerza hacia su destino
  const agua = masCercana(m, r, 'agua');
  if (agua && r.pesos.agua > 0) {
    // sin sed se queda en su sitio de la orilla; con sed se mete dentro
    const k = r.perdida > E.sedParaEntrar ? 0.4 : 1;
    const x = agua.x + r.sitio[0] * agua.r * k, y = agua.y + r.sitio[1] * agua.r * k;
    buscar(r, x, y, r.pesos.agua); r.tira.push([x, y, r.pesos.agua]);
  }
  const refugio = masCercana(m, r, 'rocas') || masCercana(m, r, 'plantas');
  if (refugio && r.pesos.refugio > 0.05) {
    buscar(r, refugio.x, refugio.y, r.pesos.refugio); r.tira.push([refugio.x, refugio.y, r.pesos.refugio]);
  }
  // con hambre va a por el insecto más cercano; si lo tiene a tiro de lengua, se lo come
  const presa = insectoMasCercano(m, r);
  if (presa && r.pesos.comer > 0.05) {
    buscar(r, presa.x, presa.y, r.pesos.comer); r.tira.push([presa.x, presa.y, r.pesos.comer]);
    if (Math.hypot(presa.x - r.x, presa.y - r.y) < E.lengua) {
      presa.comido = true;
      m.avisar('bocado', r.x, r.y);
      r.energia = Math.min(1, r.energia + E.bocado);
      r.comidas++;
    }
  }
  if (r.pesos.irse > 0) {
    const bx = r.x < ANCHO / 2 ? -60 : ANCHO + 60;
    buscar(r, bx, r.y, r.pesos.irse); r.tira.push([bx, r.y, r.pesos.irse]);
  }
  deambular(m, r, r.pesos.pasear);

  // lo que más pesa es lo que "quiere" ahora
  const mayor = Object.keys(r.pesos).reduce((a, b) => (r.pesos[b] > r.pesos[a] ? b : a));
  r.hace = mayor === 'agua' ? (r.enAgua ? 'está en el agua' : 'volver al agua')
    : mayor === 'refugio' ? (refugio ? 'ponerse a cubierto' : 'busca sombra y no hay')
    : mayor === 'irse' ? 'irse a buscar otra charca'
    : mayor === 'comer' ? 'cazar un insecto' : 'pasear';
}

// Las fuerzas son las de The Nature of Code: lo que quiero − lo que llevo.
export function rendimiento(r) {
  // hasta el umbral se mueve normal; después cae deprisa
  const E = r.especie.p;
  return r.perdida < E.torpe ? 1 : Math.max(0.15, 1 - ((r.perdida - E.torpe) / (E.letal - E.torpe)) * 0.85);
}

export const velocidadMaxima = r => r.especie.p.velocidad * rendimiento(r);

export function buscar(r, x, y, peso) {
  const tope = velocidadMaxima(r);
  const dx = x - r.x, dy = y - r.y, d = Math.hypot(dx, dy) || 1;
  const rapidez = d < 50 ? (tope * d) / 50 : tope;
  empujar(r, (dx / d) * rapidez - r.vx, (dy / d) * rapidez - r.vy, peso);
}

export function deambular(m, r, peso) {
  r.rumbo += (m.azar() - 0.5) * 0.7;
  const tope = velocidadMaxima(r);
  empujar(r, Math.cos(r.rumbo) * tope - r.vx, Math.sin(r.rumbo) * tope - r.vy, peso);
}

function empujar(r, fx, fy, peso) {
  const f = Math.hypot(fx, fy), tope = r.especie.p.agilidad;
  if (f > tope) { fx *= tope / f; fy *= tope / f; }
  r.ax += fx * peso; r.ay += fy * peso;
}

export function insectoMasCercano(m, r) {
  let mejor = null, d = 1e9;
  for (const i of m.insectos) {
    if (i.comido) continue;
    const q = Math.hypot(i.x - r.x, i.y - r.y);
    if (q < d) { d = q; mejor = i; }
  }
  return mejor;
}

export function masCercana(m, r, tipo) {
  let mejor = null, d = 1e9;
  for (const e of m.cosas) {
    if (e.tipo !== tipo) continue;
    const q = Math.hypot(e.x - r.x, e.y - r.y) - e.r;
    if (q < d) { d = q; mejor = e; }
  }
  return mejor;
}

export function nuevoSitio(m, r) {
  const a = m.azar() * 6.283, rad = 0.5 + m.azar() * 1.1;
  r.sitio = [Math.cos(a) * rad, Math.sin(a) * rad];
}

export const edad = (m, r) => (m.t - r.nacio) / (365 * MIN_DIA);

export function nuevaRana(m, especie, nombre, sexo, x, y, edadAnios) {
  const E = especie.p;
  const a = m.azar() * 6.283;
  const r = {
    id: m.sig++, especie, nombre, sexo, x, y, vx: 0, vy: 0, ax: 0, ay: 0, ang: a, rumbo: a,
    nacio: m.t - edadAnios * 365 * MIN_DIA,
    perdida: 0, perdidaMax: 0, energia: edadAnios > 0 ? 0.7 : 0.5, comidas: 0, estado: 'activa', enAgua: false, cobijo: null, letargos: 0,
    pesos: { agua: 0, refugio: 0, irse: 0, comer: 0, pasear: 0, huir: 0 }, peligro: null, escondidaHasta: 0, tira: [], hace: '',
    fase: (m.azar() * E.saltoCiclo) | 0, sitio: [0, 0],
    arraigo: E.arraigoMin + m.azar() * (E.arraigoMax - E.arraigoMin),
    ultimaPuesta: -1, madura: edadAnios >= E.madurez, emigra: false, fuera: false, muertaEn: 0,
  };
  nuevoSitio(m, r);
  m.ranas.push(r);
  return r;
}
