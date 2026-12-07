// Azar reproducible: la misma semilla produce siempre la misma secuencia.
// Sin esto, un mundo no se podría repetir ni guardar.

// Una vuelta entera, en radianes, para sortear direcciones. Es 2π redondeado;
// se deja así para que los mundos ya creados no cambien.
export const UNA_VUELTA = 6.283;

// Crea un generador de números al azar entre 0 y 1. El método se llama mulberry32:
// guarda un solo número (el estado) y en cada consulta lo avanza y lo revuelve.
// Los números raros de dentro son los del método; no son números del modelo.
export function crearAzar(semilla) {
  let estado = semilla;
  function azar() {
    estado |= 0;
    estado = (estado + 0x6d2b79f5) | 0;
    let revuelto = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    revuelto = (revuelto + Math.imul(revuelto ^ (revuelto >>> 7), 61 | revuelto)) ^ revuelto;
    return ((revuelto ^ (revuelto >>> 14)) >>> 0) / 4294967296;
  }
  // Para guardar un mundo hay que poder apuntar por dónde iba la secuencia, y retomarla ahí.
  azar.estado = () => estado;
  azar.restaurar = valor => { estado = valor; };
  return azar;
}
