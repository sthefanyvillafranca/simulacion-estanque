// Ficha de la culebra viperina: el depredador de este estanque.
// Cada fila: nombre, valor, qué es, origen ('estudio' o 'supuesto'), una nota y, si mide algo en el espacio, su unidad.
// Las distancias van en metros y las velocidades en metros por minuto.
import { definirEspecie } from '../motor/especie.js';

export const CULEBRA_VIPERINA = definirEspecie({
  id: 'culebra-viperina',
  conducta: 'culebra',
  nombreComun: 'Culebra viperina',
  nombreCientifico: 'Natrix maura',
  descripcion: 'Culebra de agua, inofensiva para las personas. Come peces y anfibios, y las ranas verdes son su presa preferida.',
  presas: ['rana-comun'],
  grupos: [
    { titulo: 'Cuándo aparece', parametros: [
      ['mesDesde', 3, 'Mes en que empieza a verse (3 = abril)', 'supuesto', 'pasa los meses fríos inactiva'],
      ['mesHasta', 9, 'Mes en que deja de verse (9 = octubre)', 'supuesto', ''],
      ['probLlegada', 0.008, 'Probabilidad diaria de que llegue una, si hay agua y no hay ninguna', 'supuesto', ''],
      ['estancia', 8, 'Días que se queda, como mucho', 'supuesto', ''],
    ] },
    { titulo: 'Cómo caza', parametros: [
      ['vista', 11, 'Distancia a la que ve una rana que no está escondida', 'supuesto', '', 'm'],
      ['alcance', 1.6, 'Distancia a la que puede atacar en un minuto: acercarse y lanzarse', 'supuesto', 'el lanzamiento solo cubre una parte de su cuerpo; el resto es el acercamiento', 'm'],
      ['acierto', 0.15, 'Probabilidad de que un ataque tenga éxito', 'supuesto', ''],
      ['esperaAtaque', 40, 'Minutos que tarda en volver a atacar tras fallar', 'supuesto', ''],
      ['digestion', 8, 'Días que pasa sin cazar después de comer', 'supuesto', 'las culebras comen de tarde en tarde'],
    ] },
    { titulo: 'El movimiento', parametros: [
      ['velocidad', 0.15, 'Velocidad de viaje, contando las pausas', 'supuesto', 'caza al acecho: pasa casi todo el tiempo quieta (estudio); el valor es un supuesto', 'm/min'],
      ['agilidad', 0.007, 'Tope de cada fuerza: no puede girar en seco', 'supuesto', '', 'm/min²'],
    ] },
  ],
});
