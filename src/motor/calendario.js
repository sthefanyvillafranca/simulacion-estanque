// El tiempo del modelo. Un paso (tic) = 1 minuto simulado.
export const MIN_DIA = 1440;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// El mundo empieza el 1 de abril del año 1 a las 08:00.
export const INICIO = (31 + 28 + 31) * MIN_DIA + 8 * 60;

// Convierte "minutos desde el inicio" en una fecha con día, mes, año y hora.
export function fecha(t) {
  const total = INICIO + t;
  const diaAbs = Math.floor(total / MIN_DIA);
  let d = diaAbs % 365;
  let mes = 0;
  while (d >= DIAS_MES[mes]) { d -= DIAS_MES[mes]; mes++; }
  return { anio: Math.floor(diaAbs / 365) + 1, mes, dia: d + 1, hora: Math.floor((total % MIN_DIA) / 60), diaAbs };
}

export const diasDelMes = mes => DIAS_MES[mes];

export const esDeDia = f => f.hora >= 7 && f.hora < 21;

// Cuánto aprieta el calor según la época: verano · invierno · resto.
export const calor = f => (f.mes >= 5 && f.mes <= 8 ? 1.3 : f.mes === 11 || f.mes <= 1 ? 0.5 : 0.8);

export const textoFecha = f => f.dia + ' de ' + MESES[f.mes] + ' · año ' + f.anio;
