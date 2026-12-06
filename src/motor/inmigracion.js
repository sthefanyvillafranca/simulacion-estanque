// La inmigración: ranas que llegan de otros estanques de los alrededores.
// El lugar no es una isla: fuera del mapa hay más charcas, y de ellas viene gente.
import { L } from './lugar.js';
import { MIN_DIA, fecha } from './calendario.js';
import { temperaturaDe } from './clima.js';
import { ANCHO, ALTO, nuevaRana } from './rana.js';

// Las que llegan de fuera se llaman como los ríos de los alrededores de Madrid.
const NOMBRES_FORASTEROS = ['Jarama', 'Henares', 'Lozoya', 'Tajuña', 'Alberche', 'Guadarrama', 'Manzanares', 'Tiétar', 'Cofio', 'Perales'];

// Cuántos días del año puede moverse una especie: los que no hiberna.
// Las llegadas de un año se reparten entre esos días.
const diasActivos = new Map();
function diasActivosDelAnio(especie, clima) {
  if (!clima) return 365;                       // sin clima siempre es primavera
  if (!diasActivos.has(especie.id)) {
    let n = 0;
    for (let d = 0; d < 365; d++) if (temperaturaDe(fecha(d * MIN_DIA)) >= especie.p.tempActividad) n++;
    diasActivos.set(especie.id, n);
  }
  return diasActivos.get(especie.id);
}

// Una vez al día, a medianoche: ¿llega alguna rana de otro estanque?
export function llegadaDeForasteros(m, f) {
  if (!m.inmigracion) return;
  const especie = m.especie, E = especie.p;
  if (m.temperatura < E.tempActividad) return;                   // con frío nadie viaja: hibernan
  const aguas = m.cosas.filter(e => e.tipo === 'agua');
  if (!aguas.length) return;                                     // sin agua no hay nada que las atraiga
  if (m.azar() >= L.forasterosPorAnio / diasActivosDelAnio(especie, m.clima)) return;

  const sexo = m.azar() < E.probHembraForastera ? 'h' : 'm';
  const anios = E.edadForasteraMin + m.azar() * (E.edadForasteraMax - E.edadForasteraMin);
  const n = m.nombres.f++;
  const nombre = NOMBRES_FORASTEROS[n % NOMBRES_FORASTEROS.length] + (n >= NOMBRES_FORASTEROS.length ? ' ' + (1 + Math.floor(n / NOMBRES_FORASTEROS.length)) : '');
  const porLaIzquierda = m.azar() < 0.5;
  const r = nuevaRana(m, especie, nombre, sexo, porLaIzquierda ? -20 : ANCHO + 20, 40 + m.azar() * (ALTO - 80), anios);
  r.forastera = true;
  r.perdida = E.perdidaAlLlegar;
  r.energia = E.energiaAlLlegar;

  // si el lugar ya está lleno, sigue su camino (el mismo cupo que para las crías)
  const vivas = m.ranas.filter(x => x.estado !== 'muerta' && x !== r).length;
  const cupo = aguas.reduce((s, e) => s + Math.round(e.r / E.radioPorAdulto), 0);
  const o = sexo === 'h' ? 'a' : 'o';
  const a = Math.floor(anios);
  const quien = (sexo === 'h' ? 'una hembra' : 'un macho') + (a < 1 ? ' de menos de un año' : ' de ' + a + (a === 1 ? ' año' : ' años')) + (r.madura ? '' : ', todavía joven');
  if (vivas >= cupo * 2) {
    r.emigra = true;
    m.anotar(nombre + ', ' + quien + ', llegó de otro estanque, pero aquí no cabe nadie más: sigue su camino.', 'llegada', porLaIzquierda ? 20 : ANCHO - 20, r.y);
  } else {
    m.anotar(nombre + ' llegó de otro estanque: ' + quien + '. Es foraster' + o + '.', 'llegada', porLaIzquierda ? 20 : ANCHO - 20, r.y);
  }
}
