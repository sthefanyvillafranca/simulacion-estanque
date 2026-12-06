// El depredador: una culebra que llega al estanque, caza ranas que no estén escondidas y se marcha.
// Sus números salen de la ficha de su especie (c.especie.p).
import { MIN_DIA, esDeDia } from './calendario.js';
import { ANCHO, ALTO, aSalvo, masCercana } from './rana.js';
import { morir } from './destino.js';

// Una vez al día: ¿llega alguna?
export function llegadaDeDepredadores(m, f) {
  for (const especie of m.especiesDepredadoras) {
    const D = especie.p;
    if (f.mes < D.mesDesde || f.mes > D.mesHasta) continue;             // fuera de temporada
    if (!m.cosas.some(e => e.tipo === 'agua')) continue;                // sin agua no viene
    if (m.depredadores.some(c => c.especie === especie)) continue;      // ya hay una
    if (m.azar() >= D.probLlegada) continue;
    const porLaIzquierda = m.azar() < 0.5;
    const c = {
      id: m.sig++, especie, x: porLaIzquierda ? -20 : ANCHO + 20, y: 40 + m.azar() * (ALTO - 80),
      vx: 0, vy: 0, ax: 0, ay: 0, ang: porLaIzquierda ? 0 : Math.PI, ronda: m.azar() * 6.283,
      llego: m.t, digiereHasta: 0, proximoAtaque: 0, comidas: 0, acecha: false, seVa: false, fuera: false, hace: 'llega', objetivo: null,
    };
    m.depredadores.push(c);
    m.anotar('Una culebra viperina llegó al estanque.', 'culebra', Math.max(20, Math.min(ANCHO - 20, c.x)), c.y);
  }
}

function irA(c, x, y, peso) {
  // fuerza = lo que quiero − lo que llevo, como en los demás animales
  const D = c.especie.p;
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy) || 1;
  const rapidez = d < 40 ? (D.velocidad * d) / 40 : D.velocidad;
  let fx = (dx / d) * rapidez - c.vx, fy = (dy / d) * rapidez - c.vy;
  const f = Math.hypot(fx, fy);
  if (f > D.agilidad) { fx *= D.agilidad / f; fy *= D.agilidad / f; }
  c.ax += fx * peso; c.ay += fy * peso;
}

// Una culebra, un minuto.
export function pasoCulebra(m, c, f) {
  const D = c.especie.p;
  const charca = masCercana(m, c, 'agua');
  c.ax = 0; c.ay = 0; c.objetivo = null;

  // se marcha: acabó su estancia, se acabó el agua o se acabó la temporada
  if ((m.t - c.llego) / MIN_DIA > D.estancia || !charca || f.mes > D.mesHasta) c.seVa = true;

  if (c.seVa) {
    c.acecha = false; c.hace = 'se marcha';
    irA(c, c.x < ANCHO / 2 ? -80 : ANCHO + 80, c.y, 1);
  } else if (!esDeDia(f)) {
    c.acecha = false; c.hace = 'descansa: es de noche';
    c.vx *= 0.85; c.vy *= 0.85;
  } else if (m.t < c.digiereHasta) {
    c.acecha = false; c.hace = 'digiere, quieta';
    c.vx *= 0.85; c.vy *= 0.85;
  } else {
    c.acecha = true;
    // busca la rana más cercana que no esté a salvo
    let presa = null, cerca = D.vista;
    for (const r of m.ranas) {
      if (!c.especie.presas.includes(r.especie.id) || aSalvo(m, r)) continue;
      const d = Math.hypot(r.x - c.x, r.y - c.y);
      if (d < cerca) { cerca = d; presa = r; }
    }
    if (presa) {
      c.hace = 'va a por ' + presa.nombre; c.objetivo = presa;
      irA(c, presa.x, presa.y, 1.6);
      if (cerca < D.alcance && m.t >= c.proximoAtaque) {
        if (m.azar() < D.acierto) {
          morir(m, presa, 'cazada por una culebra', 'La culebra viperina cazó a ' + presa.nombre + '.');
          c.comidas++; c.digiereHasta = m.t + D.digestion * MIN_DIA;
        } else {
          c.proximoAtaque = m.t + D.esperaAtaque;
          m.anotar(presa.nombre + ' se le escapó a la culebra por los pelos.', 'fallo', presa.x, presa.y);
        }
      }
    } else {
      // sin presa a la vista, ronda la orilla del estanque
      c.hace = 'ronda el estanque';
      c.ronda += 0.004;
      irA(c, charca.x + Math.cos(c.ronda) * charca.r * 1.05, charca.y + Math.sin(c.ronda) * charca.r * 1.05, 0.8);
    }
  }

  c.vx += c.ax; c.vy += c.ay;
  const v = Math.hypot(c.vx, c.vy);
  if (v > D.velocidad) { c.vx *= D.velocidad / v; c.vy *= D.velocidad / v; }
  c.x += c.vx; c.y += c.vy;
  if (v > 0.05) {
    let d = Math.atan2(c.vy, c.vx) - c.ang;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    c.ang += d * 0.2;
  }
  if (c.seVa && (c.x < -40 || c.x > ANCHO + 40)) {
    c.fuera = true;
    m.anotar('La culebra viperina se marchó' + (c.comidas ? ' tras cazar ' + c.comidas + (c.comidas === 1 ? ' rana.' : ' ranas.') : ' sin cazar nada.'), 'culebra', c.x < 0 ? 20 : ANCHO - 20, c.y);
  }
}
