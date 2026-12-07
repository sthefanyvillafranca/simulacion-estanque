// Qué fue de cada animal que ya no está. Lo usan el mundo (hambre, sed, vejez, irse) y los depredadores.

// Deja apuntado qué fue de una rana: 'murió: …' o 'se fue: …', cuándo, y cómo le había ido.
export function registrarDestino(mundo, rana, queFueDeElla) {
  mundo.destinos.push({
    nombre: rana.nombre, sexo: rana.sexo, que: queFueDeElla, t: mundo.t,
    // lo que la distinguía y lo que le pasó en vida: sirve para analizar después quién aguanta y quién no
    arraigo: rana.arraigo, perdidaMax: rana.perdidaMax, letargos: rana.letargos, comidas: rana.comidas,
  });
}

// Una rana muere. Su cuerpo sigue unos días en el mapa (rana.estado = 'muerta'), pero ya no cuenta como viva.
export function morir(mundo, rana, causa, textoParaElDiario) {
  rana.estado = 'muerta';
  rana.muertaEn = mundo.t;
  rana.vx = rana.vy = 0;
  registrarDestino(mundo, rana, 'murió: ' + causa);
  mundo.anotar(textoParaElDiario, 'muerte', rana.x, rana.y);
}
