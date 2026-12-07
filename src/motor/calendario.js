// El tiempo del modelo. Un paso (tic) = 1 minuto simulado.
import { L, ESCENARIO } from './lugar.js';

export const MIN_DIA = 1440;                       // minutos que tiene un día
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];      // el año tiene 365 días: no hay bisiestos
const DIAS_DEL_ANIO = 365;

// El reloj del mundo (mundo.t) cuenta minutos desde que empieza. INICIO son los minutos que van
// del 1 de enero a ese momento: sumándolos, las cuentas del calendario salen solas.
const diasHastaElMes = mes => DIAS_MES.slice(0, mes).reduce((suma, dias) => suma + dias, 0);
export const INICIO = (diasHastaElMes(ESCENARIO.empieza.mes) + ESCENARIO.empieza.dia - 1) * MIN_DIA + ESCENARIO.empieza.hora * 60;

// Convierte «minutos desde que empezó el mundo» en una fecha con año, mes, día y hora.
// diaAbs: días enteros desde el 1 de enero del año 1 (sirve para restar fechas).
export function fecha(minutosDesdeElInicio) {
  const minutosDesdeEnero = INICIO + minutosDesdeElInicio;
  const diaAbs = Math.floor(minutosDesdeEnero / MIN_DIA);
  let diaDelMes = diaAbs % DIAS_DEL_ANIO;          // por ahora, día del año: se le van restando los meses enteros
  let mes = 0;
  while (diaDelMes >= DIAS_MES[mes]) {
    diaDelMes -= DIAS_MES[mes];
    mes++;
  }
  const hora = Math.floor((minutosDesdeEnero % MIN_DIA) / 60);
  return { anio: Math.floor(diaAbs / DIAS_DEL_ANIO) + 1, mes, dia: diaDelMes + 1, hora, diaAbs };
}

export const diasDelMes = mes => DIAS_MES[mes];

export const esDeDia = fechaYHora => fechaYHora.hora >= L.amanece && fechaYHora.hora < L.anochece;

const esVerano = hoy => hoy.mes >= L.veranoDesde && hoy.mes <= L.veranoHasta;
const esInvierno = hoy => hoy.mes >= L.inviernoDesde || hoy.mes <= L.inviernoHasta;      // de diciembre a febrero: cruza el cambio de año

// Cuánto aprieta el calor según la época. Multiplica lo que se evapora: de las charcas y de las ranas.
export const calor = hoy => (esVerano(hoy) ? L.calorVerano : esInvierno(hoy) ? L.calorInvierno : L.calorResto);

// La estación, en una palabra. Primavera y otoño son los meses que quedan antes y después del verano.
export const estacionDe = hoy => (esVerano(hoy) ? 'verano' : esInvierno(hoy) ? 'invierno' : hoy.mes < L.veranoDesde ? 'primavera' : 'otoño');

export const textoFecha = hoy => hoy.dia + ' de ' + MESES[hoy.mes] + ' · año ' + hoy.anio;
