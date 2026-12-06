// El tiempo atmosférico: llueve según el clima real de Madrid, y el estanque sube y baja.
import { L } from './lugar.js';
import { calor, diasDelMes } from './calendario.js';

// Lluvia media de cada mes en Madrid (Retiro, 1981–2010), en mm. De enero a diciembre.
export const LLUVIA_MM = [33, 35, 25, 45, 51, 21, 12, 10, 22, 60, 58, 51];

// Temperatura media de cada mes en Madrid (Retiro, 1981–2010), en °C. De enero a diciembre.
// De enero a mayo está comprobado en AEMET; de junio a diciembre, pendiente de comprobar.
export const TEMPERATURA = [6.3, 7.9, 11.2, 12.9, 16.7, 22.2, 25.6, 25.1, 20.9, 15.1, 9.9, 6.9];

// Temperatura de un día: se interpola entre la mitad de un mes y la del siguiente.
export function temperaturaDe(f) {
  const mitad = diasDelMes(f.mes) / 2;
  let antes, despues, parte;
  if (f.dia - 1 < mitad) {
    antes = (f.mes + 11) % 12; despues = f.mes;
    parte = (f.dia - 1 + diasDelMes(antes) / 2) / (diasDelMes(antes) / 2 + mitad);
  } else {
    antes = f.mes; despues = (f.mes + 1) % 12;
    parte = (f.dia - 1 - mitad) / (mitad + diasDelMes(despues) / 2);
  }
  return TEMPERATURA[antes] + (TEMPERATURA[despues] - TEMPERATURA[antes]) * parte;
}

export const llueve = m => m.t >= m.lluviaDesde && m.t < m.lluviaHasta;

// Radio visible de un estanque según lo lleno que está.
export const radioSegunNivel = e => e.r0 * (0.35 + 0.65 * Math.sqrt(Math.max(0, e.nivel)));

// Una vez al día: el estanque pierde agua por evaporación y se decide si hoy llueve.
export function climaDelDia(m, f) {
  // probabilidad de lluvia: días lluviosos esperados en el mes ÷ días del mes
  const diasLluviosos = LLUVIA_MM[f.mes] / L.mmPorDiaDeLluvia;
  let mm = 0;
  if (m.azar() < diasLluviosos / diasDelMes(f.mes)) {
    mm = -Math.log(1 - m.azar()) * L.mmPorDiaDeLluvia;      // unos días llueve poco y otros mucho
    const empieza = Math.floor(m.azar() * 20 * 60);          // a qué minuto del día empieza
    const dura = Math.floor((0.5 + m.azar()) * L.lluviaHoras * 60);
    m.lluviaDesde = m.t + empieza;
    m.lluviaHasta = m.lluviaDesde + dura;
    m.lluviaTotal += mm;
    m.diasDeLluvia.push(f.diaAbs);
    if (m.diasDeLluvia.length > 400) m.diasDeLluvia.shift();
  }

  for (const e of m.cosas) {
    if (e.tipo !== 'agua' && e.tipo !== 'lecho') continue;
    // una charca poco profunda (fondo pequeño) se llena y se vacía mucho más deprisa
    e.nivel = Math.min(1, e.nivel + (mm * L.llenaPorMm - L.secaPorDia * calor(f)) / e.fondo);
    if (e.tipo === 'agua' && e.nivel <= L.nivelSeco) {
      e.tipo = 'lecho'; e.nivel = 0;
      m.insectos = m.insectos.filter(i => i.casa !== e);
      m.anotar((e.fondo < 1 ? 'Una charca temporal se secó.' : 'El estanque se secó: lleva demasiado tiempo sin llover lo suficiente.'), e.fondo < 1 ? 'charca' : 'agua', e.x, e.y);
    } else if (e.tipo === 'lecho') {
      e.nivel = Math.max(0, e.nivel);
      if (e.nivel > L.nivelVuelve) { e.tipo = 'agua'; m.anotar(e.fondo < 1 ? 'La lluvia llenó una charca temporal.' : 'La lluvia volvió a llenar el estanque.', e.fondo < 1 ? 'charca' : 'agua', e.x, e.y); }
    }
    e.r = radioSegunNivel(e);
  }
}
