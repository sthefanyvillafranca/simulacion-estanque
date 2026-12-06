// Ficha de la culebra viperina: el depredador de este estanque.
// Cada fila: nombre, valor, qué es, origen ('estudio' o 'supuesto') y una nota.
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
      ['vista', 110, 'Distancia a la que ve una rana que no está escondida', 'supuesto', ''],
      ['alcance', 16, 'Distancia a la que puede atacar', 'supuesto', ''],
      ['acierto', 0.15, 'Probabilidad de que un ataque tenga éxito', 'supuesto', ''],
      ['esperaAtaque', 40, 'Minutos que tarda en volver a atacar tras fallar', 'supuesto', ''],
      ['digestion', 8, 'Días que pasa sin cazar después de comer', 'supuesto', 'las culebras comen de tarde en tarde'],
    ] },
    { titulo: 'El movimiento', parametros: [
      ['velocidad', 1.5, 'Velocidad máxima, en unidades por minuto', 'supuesto', 'la escala en metros no está definida'],
      ['agilidad', 0.07, 'Tope de cada fuerza: no puede girar en seco', 'supuesto', ''],
    ] },
  ],
});
