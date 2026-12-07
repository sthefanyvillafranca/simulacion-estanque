// Junta el motor y la pantalla en una sola página HTML que se abre sin servidor.
//
// Uso:  node herramientas/empaquetar.mjs   →  index.html
import { readFileSync, writeFileSync } from 'node:fs';

const leer = ruta => readFileSync(new URL('../' + ruta, import.meta.url), 'utf8');
// El orden importa: cada archivo solo usa lo que definen los anteriores.
const MODULOS = ['motor/azar', 'motor/lugar', 'motor/calendario', 'motor/clima', 'motor/especie', 'especies/rana-comun', 'especies/culebra-viperina', 'motor/rana', 'motor/destino', 'motor/depredador', 'motor/inmigracion', 'motor/historia', 'motor/mundo', 'especies/todas', 'motor/guardado'];

const sinModulos = codigo => codigo
  .replace(/^import .*;\n/gm, '')     // en una sola página no hay nada que importar
  .replace(/^export /gm, '');         // ni que exportar

const motor = MODULOS.map(m => '// ---- ' + m + '.js ----\n' + sinModulos(leer('src/' + m + '.js'))).join('\n');
const pagina = leer('web/plantilla.html')
  .replace('/*__MOTOR__*/', () => motor)
  .replace('/*__PANTALLA__*/', () => ['pantalla', 'mapa', 'historia', 'arranque'].map(nombre => leer('web/' + nombre + '.js')).join('\n'));

writeFileSync(new URL('../index.html', import.meta.url), pagina);
console.log('index.html · ' + (pagina.length / 1024).toFixed(0) + ' KB');
