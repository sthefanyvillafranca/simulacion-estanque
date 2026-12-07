// La inmigración: ranas que llegan de otros estanques de los alrededores.
// El lugar no es una isla: fuera del mapa hay más charcas, y de ellas viene gente.
import { L, puntoDeEntrada } from './lugar.js';
import { MIN_DIA, fecha } from './calendario.js';
import { temperaturaDe } from './clima.js';
import { nuevaRana, adultosQueCaben } from './rana.js';

// Las que llegan de fuera se llaman como los ríos de los alrededores de Madrid.
const NOMBRES_FORASTEROS = ['Jarama', 'Henares', 'Lozoya', 'Tajuña', 'Alberche', 'Guadarrama', 'Manzanares', 'Tiétar', 'Cofio', 'Perales'];

// Cuántos días del año puede moverse una especie: los que no hiberna.
// Las llegadas de un año se reparten entre esos días. Se calcula una vez por especie y se guarda.
const diasActivosGuardados = new Map();
function diasActivosDelAnio(especie, hayClima) {
  if (!hayClima) return 365;                     // sin clima siempre es primavera
  if (!diasActivosGuardados.has(especie.id)) {
    let dias = 0;
    for (let dia = 0; dia < 365; dia++) {
      const temperatura = temperaturaDe(fecha(dia * MIN_DIA));
      if (temperatura >= especie.numeros.tempActividad) dias++;
    }
    diasActivosGuardados.set(especie.id, dias);
  }
  return diasActivosGuardados.get(especie.id);
}

// El nombre de la forastera número tal: Jarama, Henares… y al acabarse la lista, Jarama 2, Henares 2…
function nombreDeForastera(cuantasHanLlegado) {
  const nombre = NOMBRES_FORASTEROS[cuantasHanLlegado % NOMBRES_FORASTEROS.length];
  const vuelta = Math.floor(cuantasHanLlegado / NOMBRES_FORASTEROS.length);
  return vuelta === 0 ? nombre : nombre + ' ' + (1 + vuelta);
}

// Una vez al día, a medianoche: ¿llega alguna rana de otro estanque?
export function llegadaDeForasteros(mundo, hoy) {
  if (!mundo.inmigracion) return;
  const especie = mundo.especie, ficha = especie.numeros;
  const haceFrio = mundo.temperatura < ficha.tempActividad;       // con frío nadie viaja: hibernan
  const hayAgua = mundo.cosas.some(cosa => cosa.tipo === 'agua'); // sin agua no hay nada que las atraiga
  if (haceFrio || !hayAgua) return;
  const probabilidadDeHoy = L.forasterosPorAnio / diasActivosDelAnio(especie, mundo.clima);
  const llegaHoy = mundo.azar() < probabilidadDeHoy;
  if (!llegaHoy) return;

  // quién es: su sexo, su edad y su nombre
  const sexo = mundo.azar() < ficha.probHembraForastera ? 'h' : 'm';
  const anios = ficha.edadForasteraMin + mundo.azar() * (ficha.edadForasteraMax - ficha.edadForasteraMin);
  const nombre = nombreDeForastera(mundo.nombres.f++);
  const entrada = puntoDeEntrada(mundo);
  const rana = nuevaRana(mundo, especie, nombre, sexo, entrada.x, entrada.y, anios);
  rana.forastera = true;
  rana.perdida = ficha.perdidaAlLlegar;            // llega cansada del viaje: con algo de sed
  rana.energia = ficha.energiaAlLlegar;

  // si el lugar ya está lleno, sigue su camino (el mismo cupo que para las crías)
  const lasDemas = mundo.ranas.filter(otra => otra.estado !== 'muerta' && otra !== rana).length;
  const cuantasCaben = adultosQueCaben(mundo, ficha) * ficha.ranasPorAdultoQueCabe;
  const aniosCumplidos = Math.floor(anios);
  const edadEnPalabras = aniosCumplidos < 1 ? ' de menos de un año' : ' de ' + aniosCumplidos + (aniosCumplidos === 1 ? ' año' : ' años');
  const quien = (sexo === 'h' ? 'una hembra' : 'un macho') + edadEnPalabras + (rana.madura ? '' : ', todavía joven');
  if (lasDemas >= cuantasCaben) {
    rana.emigra = true;
    mundo.anotar(nombre + ', ' + quien + ', llegó de otro estanque, pero aquí no cabe nadie más: sigue su camino.', 'llegada', entrada.xDelAviso, rana.y);
  } else {
    mundo.anotar(nombre + ' llegó de otro estanque: ' + quien + '. Es foraster' + (sexo === 'h' ? 'a' : 'o') + '.', 'llegada', entrada.xDelAviso, rana.y);
  }
}
