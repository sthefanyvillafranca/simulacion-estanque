// Azar reproducible: la misma semilla produce siempre la misma secuencia.
// Sin esto, un mundo no se podría repetir ni guardar.
export function crearAzar(semilla) {
  let a = semilla;
  function azar() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // Para guardar una partida hay que poder apuntar por dónde iba la secuencia, y retomarla ahí.
  azar.estado = () => a;
  azar.restaurar = valor => { a = valor; };
  return azar;
}
