// Qué fue de cada animal que ya no está: lo usan el mundo y los depredadores.
export function registrarDestino(m, r, que) {
  m.destinos.push({ nombre: r.nombre, sexo: r.sexo, que, t: m.t, arraigo: r.arraigo, perdidaMax: r.perdidaMax, letargos: r.letargos, comidas: r.comidas });
}

export function morir(m, r, causa, texto) {
  r.estado = 'muerta'; r.muertaEn = m.t; r.vx = r.vy = 0;
  registrarDestino(m, r, 'murió: ' + causa);
  m.anotar(texto, 'muerte', r.x, r.y);
}
