// El mapa: dibuja el lugar visto desde arriba, con aspecto natural.
// Aquí no hay ninguna regla del modelo. Todo lo que se pinta sale del estado del mundo (M):
// dónde está cada cosa, cuánta agua queda, qué hace cada rana.
// Lo único inventado es el aspecto. Las manchas de una rana o el sitio de cada mata se sortean
// con un número fijo (su id o su semilla), así no cambian de un fotograma al siguiente.

const PINTURA = {
  tierraSeca: '#cbb787', tierraVerde: '#a3ae72', escarcha: '#d5dedf',
  hierba: ['#6f8f3f', '#87a34d', '#5d7d38'], paja: ['#bfa860', '#cdb873', '#a9945a'],
  barroSeco: '#b59c72', barroHumedo: '#6d583c', grieta: '#7f6a48',
  aguaOrilla: '#8ab8ad', aguaHonda: '#3a707c', hielo: '#c3d8df', hojaFlotante: '#5f8f4a',
  roca: '#a8a49a', rocaLuz: '#d2cec2', rocaSombra: '#6c6962', liquen: '#b9b168',
  junco: ['#3f6b33', '#5a8a3e', '#7da34b'], juncoSeco: '#b5a55e', flor: '#f4efd2',
  rana: '#5c8a38', ranaOscura: '#34542a', ranaLinea: '#bcd870', ranaSeca: '#a39468', ranaMuerta: '#8f8b79', ojo: '#c9a23a',
  culebra: '#938a5c', culebraDibujo: '#2f2a1b',
  insecto: '#2a2620', huevo: '#1f2a1f', renacuajo: '#2c3324',
  nochePaisaje: '#5d6ea8', nocheTodo: '#8494c8', hilo: '#ffcf3d',
};
const DOS_PI = Math.PI * 2;
const entre01 = v => Math.max(0, Math.min(1, v));
const aRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// Mezcla dos colores: t = 0 da el primero, t = 1 el segundo.
function mix(a, b, t) {
  const x = aRgb(a), y = aRgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * entre01(t)).toString(16).padStart(2, '0')).join('');
}
// El mismo color, pero transparente.
function velo(hex, alfa) { const [r, g, b] = aRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + alfa + ')'; }

// Cuánto verdea el campo cada mes en el centro de España: verde en primavera y otoño, paja en verano.
const VERDOR = [0.5, 0.55, 0.8, 1, 1, 0.6, 0.25, 0.15, 0.3, 0.55, 0.6, 0.5];
function verdorDe(f) {
  const p = ((f.diaAbs % 365) / 365) * 12 - 0.5, i = Math.floor(p), parte = p - i;
  return VERDOR[(i + 12) % 12] * (1 - parte) + VERDOR[(i + 13) % 12] * parte;
}

// De dónde viene la luz ahora: cuánta noche hay y hacia dónde caen las sombras.
function calcularLuz(f, deprisa) {
  if (deprisa) return { noche: 0, sx: 3, sy: 4 };          // con el tiempo deprisa, luz fija de mediodía: si no, parpadearía
  const hora = f.hora + ((INICIO + M.t) % 60) / 60;
  const avance = entre01((hora - L.amanece) / (L.anochece - L.amanece));      // 0 al amanecer, 1 al anochecer
  const largo = 3 + 8 * Math.abs(Math.cos(avance * Math.PI));   // sombras largas al amanecer y al atardecer
  return { noche: oscuridad(), sx: -Math.cos(avance * Math.PI) * largo, sy: 4 };
}

// ---------- el suelo: se pinta una vez y se guarda, porque no cambia ----------
const suelo = { ancho: 0, tierra: null, verde: null, paja: null };
function prepararSuelo() {
  if (suelo.ancho === cv.width) return;
  suelo.ancho = cv.width;
  const lienzo = () => {
    const c = document.createElement('canvas');
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d');
    g.setTransform(escala, 0, 0, escala, 0, 0);
    return [c, g];
  };
  // manchas de tierra más clara y más oscura, y piedrecillas
  const [tierra, gt] = lienzo();
  for (let k = 0; k < 340; k++) {
    const x = hr(k) * ANCHO, y = hr(k + 500) * ALTO, r = 14 + hr(k + 900) * 40;
    const mancha = gt.createRadialGradient(x, y, 0, x, y, r);
    const tono = hr(k + 1300) < 0.5 ? '#5a4520' : '#fff6d8';
    mancha.addColorStop(0, velo(tono, 0.03 + hr(k + 1700) * 0.035));
    mancha.addColorStop(1, velo(tono, 0));
    gt.fillStyle = mancha; gt.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let k = 0; k < 170; k++) {
    const x = hr(k + 2100) * ANCHO, y = hr(k + 2500) * ALTO, r = 0.8 + hr(k + 2900) * 2;
    gt.fillStyle = 'rgba(60,48,30,0.25)'; gt.beginPath(); gt.ellipse(x + 0.6, y + 0.8, r, r * 0.7, 0, 0, DOS_PI); gt.fill();
    gt.fillStyle = mix('#8d8676', '#c9c2b0', hr(k + 3300)); gt.beginPath(); gt.ellipse(x, y, r, r * 0.7, hr(k) * 3, 0, DOS_PI); gt.fill();
  }
  // la hierba, dos veces en los mismos sitios: verde y agostada. Según la estación se ve más una u otra
  const [verde, gv] = lienzo(), [paja, gp] = lienzo();
  for (const [g, colores] of [[gv, PINTURA.hierba], [gp, PINTURA.paja]]) {
    g.lineCap = 'round'; g.lineWidth = 0.9;
    for (let k = 0; k < 1700; k++) {
      const x = hr(k + 4000) * ANCHO, y = hr(k + 6000) * ALTO, alto = 3 + hr(k + 8000) * 4;
      g.strokeStyle = colores[k % 3];
      g.beginPath();
      for (const lado of [-1, 0, 1]) { g.moveTo(x, y); g.lineTo(x + lado * (1.5 + hr(k + lado + 9000) * 1.5), y - alto * (lado ? 0.8 : 1)); }
      g.stroke();
    }
  }
  suelo.tierra = tierra; suelo.verde = verde; suelo.paja = paja;
}

function pintarSuelo(g, verdor, helado, lloviendo) {
  let base = mix(PINTURA.tierraSeca, PINTURA.tierraVerde, verdor * 0.85);
  if (lloviendo) base = mix(base, '#6f6248', 0.18);        // la tierra mojada se oscurece
  g.fillStyle = base; g.fillRect(0, 0, ANCHO, ALTO);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);                         // las capas guardadas ya están a tamaño de pantalla
  g.drawImage(suelo.tierra, 0, 0);
  g.globalAlpha = verdor * (1 - helado * 0.5); g.drawImage(suelo.verde, 0, 0);
  g.globalAlpha = (1 - verdor) * 0.9; g.drawImage(suelo.paja, 0, 0);
  g.restore();
  if (helado > 0) { g.fillStyle = velo(PINTURA.escarcha, helado * 0.38); g.fillRect(0, 0, ANCHO, ALTO); }   // escarcha
}

// ---------- las cosas del lugar ----------
// La orilla no es un círculo perfecto: ondula un poco.
function contorno(g, e, radio) {
  g.beginPath();
  for (let k = 0; k <= 48; k++) {
    const a = (k / 48) * DOS_PI;
    const rr = radio * (1 + 0.03 * Math.sin(3 * a + e.semilla) + 0.018 * Math.sin(7 * a + e.semilla * 1.7));
    const x = e.x + Math.cos(a) * rr, y = e.y + Math.sin(a) * rr;
    if (k) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath();
}

// Una mata de juncos o de hierba alta: hojas que salen de un mismo pie.
function mata(g, x, y, largo, semilla, colores, animar) {
  g.lineCap = 'round'; g.lineWidth = 1.7;
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * DOS_PI + hr(semilla + k) * 0.8, l = largo * (0.6 + hr(semilla + k + 31) * 0.6);
    const vaiven = animar ? Math.sin(ahora / 800 + semilla + k) * 1.2 : 0;
    g.strokeStyle = colores[k % 3];
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.4 - l * 0.35, x + Math.cos(a) * l + vaiven, y + Math.sin(a) * l * 0.75 - l * 0.3);
    g.stroke();
  }
}

function pintarAgua(g, e, escena) {
  const lleno = e.r0 || e.r;
  // 1. cuando baja el nivel, queda al aire un anillo de barro seco
  if (lleno > e.r + 1.5) { contorno(g, e, lleno + 3); g.fillStyle = PINTURA.barroSeco; g.fill(); }
  // 2. la orilla: barro húmedo
  contorno(g, e, e.r + 3.5); g.fillStyle = PINTURA.barroHumedo; g.fill();
  // 3. el agua: clara y somera en la orilla, oscura y honda en el centro
  const honda = mix(PINTURA.aguaHonda, PINTURA.hielo, escena.helado * 0.6), orilla = mix(PINTURA.aguaOrilla, PINTURA.hielo, escena.helado * 0.7);
  const agua = g.createRadialGradient(e.x, e.y, e.r * 0.1, e.x, e.y, e.r);
  agua.addColorStop(0, honda); agua.addColorStop(0.7, mix(honda, orilla, 0.4)); agua.addColorStop(1, orilla);
  contorno(g, e, e.r); g.fillStyle = agua; g.fill();
  g.save(); g.clip();
  // 4. reflejos del cielo, que se mecen
  g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 1.3; g.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const x = e.x + (hr(e.semilla + k) - 0.5) * e.r * 1.2 + (escena.animar ? Math.sin(ahora / 1700 + k * 1.9) * 4 : 0), y = e.y + (hr(e.semilla + k + 9) - 0.5) * e.r * 1.2;
    g.beginPath(); g.moveTo(x - 11, y); g.quadraticCurveTo(x - 5, y - 3.5, x, y); g.quadraticCurveTo(x + 5, y + 3.5, x + 11, y); g.stroke();
  }
  // 5. gotas de lluvia: ondas que se abren
  if (escena.lloviendo) {
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.8;
    for (let k = 0; k < Math.round(e.r / 5); k++) {
      const fase = (ahora / 700 + hr(e.semilla + k + 60) * 7) % 1, vuelta = Math.floor(ahora / 700 + hr(e.semilla + k + 60) * 7);
      const a = hr(e.semilla + k + vuelta * 13) * DOS_PI, d = Math.sqrt(hr(e.semilla + k + vuelta * 29)) * e.r;
      g.globalAlpha = 1 - fase; g.beginPath(); g.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 1 + fase * 6, 0, DOS_PI); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // 6. hojas flotantes cerca de la orilla
  for (let k = 0; k < Math.round(e.r / 13); k++) {
    const a = hr(e.semilla + k + 40) * DOS_PI, d = e.r * (0.6 + hr(e.semilla + k + 50) * 0.3), x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
    g.fillStyle = mix(PINTURA.hojaFlotante, '#8aa35a', hr(e.semilla + k + 70));
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, 3.4, a + 0.5, a + DOS_PI - 0.2); g.closePath(); g.fill();
  }
  g.restore();
  // 7. juncos en la orilla
  for (let k = 0; k < Math.round(e.r / 9); k++) {
    const a = hr(e.semilla + k + 80) * DOS_PI;
    mata(g, e.x + Math.cos(a) * (e.r + 1), e.y + Math.sin(a) * (e.r + 1), 9, e.semilla + k * 7, escena.juncos, escena.animar);
  }
}

// Una charca seca: barro cuarteado.
function pintarLecho(g, e) {
  const lleno = e.r0 || e.r;
  const barro = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, lleno);
  barro.addColorStop(0, mix(PINTURA.barroSeco, PINTURA.barroHumedo, 0.35)); barro.addColorStop(1, PINTURA.barroSeco);
  contorno(g, e, lleno + 3); g.fillStyle = barro; g.fill();
  g.save(); g.clip();
  g.strokeStyle = velo(PINTURA.grieta, 0.8); g.lineWidth = 0.9; g.lineJoin = 'round';
  for (let k = 0; k < 16; k++) {                             // cada grieta: tres tramos que cambian de rumbo
    let a = hr(e.semilla + k) * DOS_PI, x = e.x + Math.cos(a) * lleno * hr(e.semilla + k + 20) * 0.9, y = e.y + Math.sin(a) * lleno * hr(e.semilla + k + 20) * 0.9;
    g.beginPath(); g.moveTo(x, y);
    for (let t = 0; t < 3; t++) { a += (hr(e.semilla + k * 5 + t) - 0.5) * 2.2; x += Math.cos(a) * lleno * 0.16; y += Math.sin(a) * lleno * 0.16; g.lineTo(x, y); }
    g.stroke();
  }
  g.restore();
}

// Dónde va cada piedra del grupo: una en el centro y tres alrededor.
function piedras(e) {
  const lista = [];
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + hr(e.semilla) * 6, d = k ? e.r * 0.48 : 0, rx = e.r * (0.36 + hr(e.semilla + k) * 0.2);
    lista.push({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, rx, ry: rx * (0.65 + hr(e.semilla + k + 5) * 0.25), giro: hr(e.semilla + k + 2) * 3, k });
  }
  return lista;
}
function pintarRocas(g, e, escena) {
  const lista = piedras(e), luz = escena.luz;
  g.fillStyle = 'rgba(35,28,14,' + (0.3 * (1 - luz.noche)) + ')';         // primero todas las sombras
  for (const p of lista) { g.beginPath(); g.ellipse(p.x + luz.sx * 1.3, p.y + luz.sy * 1.3, p.rx, p.ry, p.giro, 0, DOS_PI); g.fill(); }
  for (const p of lista) {
    // la luz viene del lado contrario a la sombra
    const piedra = g.createLinearGradient(p.x - luz.sx * 2.5, p.y - p.ry, p.x + luz.sx * 2.5, p.y + p.ry);
    piedra.addColorStop(0, PINTURA.rocaLuz); piedra.addColorStop(0.55, PINTURA.roca); piedra.addColorStop(1, PINTURA.rocaSombra);
    g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, p.giro, 0, DOS_PI); g.fillStyle = piedra; g.fill();
    g.save(); g.clip();
    for (let m = 0; m < 16; m++) {                           // el granito tiene motas
      const a = hr(e.semilla + p.k * 50 + m) * DOS_PI, d = Math.sqrt(hr(e.semilla + p.k * 50 + m + 17)) * p.rx;
      g.fillStyle = m % 3 ? 'rgba(50,48,44,0.3)' : 'rgba(255,255,255,0.35)';
      g.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 1.3, 1.3);
    }
    g.fillStyle = velo(PINTURA.liquen, 0.5);                 // y manchas de liquen
    for (let m = 0; m < 2; m++) { g.beginPath(); g.arc(p.x + (hr(e.semilla + p.k + m + 90) - 0.5) * p.rx, p.y + (hr(e.semilla + p.k + m + 95) - 0.5) * p.ry, 2 + hr(e.semilla + m) * 3, 0, DOS_PI); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, p.giro, 0, DOS_PI); g.stroke();
  }
}

function pintarPlantas(g, e, escena) {
  // tierra más húmeda y oscura bajo las matas
  const humedad = g.createRadialGradient(e.x, e.y, e.r * 0.2, e.x, e.y, e.r);
  humedad.addColorStop(0, 'rgba(60,70,35,0.32)'); humedad.addColorStop(1, 'rgba(60,70,35,0)');
  g.fillStyle = humedad; g.beginPath(); g.arc(e.x, e.y, e.r, 0, DOS_PI); g.fill();
  // hierba baja y tupida, a manchas
  for (let k = 0; k < 34; k++) {
    const a = k * 2.399 + 1, d = e.r * 0.8 * Math.sqrt((k + 0.5) / 34);
    g.fillStyle = velo(escena.juncos[k % 3], 0.34);
    g.beginPath(); g.ellipse(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 7 + hr(e.semilla + k + 200) * 6, 4.5 + hr(e.semilla + k + 240) * 4, hr(e.semilla + k) * 3, 0, DOS_PI); g.fill();
  }
  for (let k = 0; k < 26; k++) {
    const a = k * 2.399, d = e.r * 0.85 * Math.sqrt((k + 0.5) / 26), x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
    g.fillStyle = 'rgba(35,30,12,' + (0.22 * (1 - escena.luz.noche)) + ')';
    g.beginPath(); g.ellipse(x + escena.luz.sx * 0.5, y + escena.luz.sy * 0.5, 7, 4.5, 0, 0, DOS_PI); g.fill();
    mata(g, x, y, 12 + hr(e.semilla + k) * 7, e.semilla + k * 11, escena.juncos, escena.animar);
    if (escena.verdor > 0.75 && k % 4 === 0) { g.fillStyle = PINTURA.flor; g.beginPath(); g.arc(x + 4, y - 9, 1.3, 0, DOS_PI); g.fill(); }   // en primavera, alguna flor
  }
}

// ---------- los animales ----------
// Una rana vista desde arriba, mirando hacia la derecha. Quien la llama ya la ha colocado, girado y escalado.
function pintarRana(g, r) {
  const E = r.especie.numeros, muerta = r.estado === 'muerta', dormida = r.estado === 'aletargada' || r.estado === 'invernando';
  const seca = entre01(r.perdida / E.letal);
  // estirada: 0 agachada y quieta, 1 en pleno salto
  const estirada = muerta ? 0.8 : r.estado === 'activa' ? entre01(Math.hypot(r.vx, r.vy) / (E.velocidad * 1.3)) : 0;
  const piel = muerta ? PINTURA.ranaMuerta : mix(PINTURA.rana, PINTURA.ranaSeca, seca);   // la piel seca pierde el verde
  const pata = mix(piel, '#3b4a22', 0.25), oscura = mix(PINTURA.ranaOscura, PINTURA.ranaMuerta, muerta ? 0.6 : seca * 0.5);
  const entreDos = (a, b) => a + (b - a) * estirada;
  g.lineCap = 'round'; g.lineJoin = 'round';

  for (const s of [-1, 1]) {
    // pata de atrás: muslo, pierna y pie. Plegada en Z cuando está quieta, estirada cuando salta
    const rodilla = [entreDos(-2.5, -11.5), s * entreDos(9.3, 5.6)], tobillo = [entreDos(-8.8, -17.5), s * entreDos(8.3, 4.2)], pie = [entreDos(-4.2, -23), s * entreDos(12.2, 4.8)];
    g.strokeStyle = pata;
    g.lineWidth = 3.4; g.beginPath(); g.moveTo(-5, s * 4.3); g.lineTo(rodilla[0], rodilla[1]); g.stroke();
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(rodilla[0], rodilla[1]); g.lineTo(tobillo[0], tobillo[1]); g.stroke();
    g.lineWidth = 0.9;
    const rumbo = Math.atan2(pie[1] - tobillo[1], pie[0] - tobillo[0]), largo = Math.hypot(pie[0] - tobillo[0], pie[1] - tobillo[1]);
    for (const abre of [-0.38, 0, 0.38]) { g.beginPath(); g.moveTo(tobillo[0], tobillo[1]); g.lineTo(tobillo[0] + Math.cos(rumbo + abre) * largo, tobillo[1] + Math.sin(rumbo + abre) * largo); g.stroke(); }
    // pata de delante: brazo, antebrazo y dedos
    g.lineWidth = 1.9; g.beginPath(); g.moveTo(3.4, s * 4.4); g.lineTo(5.2, s * 8); g.lineTo(8, s * 8.6); g.stroke();
    g.lineWidth = 0.7; g.beginPath(); g.moveTo(8, s * 8.6); g.lineTo(10, s * 7.6); g.moveTo(8, s * 8.6); g.lineTo(10.2, s * 9.2); g.moveTo(8, s * 8.6); g.lineTo(9.2, s * 10.4); g.stroke();
  }

  // el cuerpo: ancho atrás, estrecho hacia el hocico
  const cuerpo = () => { g.beginPath(); g.moveTo(10.5, 0); g.bezierCurveTo(10, 4.4, 3, 7.5, -2, 7.1); g.bezierCurveTo(-6.8, 6.7, -9.2, 3.2, -9.2, 0); g.bezierCurveTo(-9.2, -3.2, -6.8, -6.7, -2, -7.1); g.bezierCurveTo(3, -7.5, 10, -4.4, 10.5, 0); g.closePath(); };
  const lomo = g.createRadialGradient(0.5, -1, 1, 0, 0, 10.5);
  lomo.addColorStop(0, mix(piel, '#ffffff', 0.16)); lomo.addColorStop(0.6, piel); lomo.addColorStop(1, mix(piel, '#1f2b12', 0.35));
  cuerpo(); g.fillStyle = lomo; g.fill();
  g.save(); g.clip();
  g.fillStyle = velo(oscura, 0.6);                           // manchas oscuras, distintas en cada rana
  for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(-7.5 + hr(r.id * 13 + k) * 13, (hr(r.id * 17 + k + 5) - 0.5) * 11, 0.9 + hr(r.id + k + 9) * 1.1, 0.7 + hr(r.id + k + 3) * 0.8, hr(r.id + k) * 3, 0, DOS_PI); g.fill(); }
  g.restore();
  g.strokeStyle = velo(mix(PINTURA.ranaLinea, PINTURA.ranaMuerta, muerta ? 0.7 : seca * 0.6), 0.75);   // la línea clara del lomo, típica de esta especie
  g.lineWidth = 0.8; g.beginPath(); g.moveTo(9.5, 0); g.lineTo(-8.6, 0); g.stroke();
  cuerpo(); g.strokeStyle = 'rgba(25,35,15,0.5)'; g.lineWidth = 0.6; g.stroke();
  if (!muerta && seca < 0.35) {                              // hidratada, la piel brilla
    g.strokeStyle = 'rgba(255,255,255,' + (0.4 * (1 - seca / 0.35)) + ')'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-5, -3.6); g.quadraticCurveTo(0, -5.2, 5, -3.2); g.stroke();
  }
  for (const s of [-1, 1]) pintarOjo(g, s, mix(piel, '#1f2b12', 0.3), muerta, dormida);
}
// Un ojo de rana: un bulto con el iris dorado. Cerrado si duerme, apagado si ha muerto.
function pintarOjo(g, s, parpado, muerta, dormida) {
  g.fillStyle = 'rgba(60,45,25,0.35)'; g.beginPath(); g.arc(3.2, s * 5, 1.1, 0, DOS_PI); g.fill();      // el tímpano
  g.fillStyle = parpado; g.beginPath(); g.arc(6.3, s * 3.5, 2.2, 0, DOS_PI); g.fill();
  g.strokeStyle = 'rgba(20,30,12,0.6)'; g.lineWidth = 0.5; g.stroke();
  if (muerta || dormida) { g.strokeStyle = 'rgba(20,25,12,0.8)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(5, s * 3.5); g.lineTo(7.6, s * 3.5); g.stroke(); return; }
  g.fillStyle = PINTURA.ojo; g.beginPath(); g.arc(6.5, s * 3.6, 1.35, 0, DOS_PI); g.fill();
  g.fillStyle = '#14140f'; g.beginPath(); g.ellipse(6.6, s * 3.6, 0.95, 0.55, 0, 0, DOS_PI); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(7.1, s * 3.6 - 0.5, 0.35, 0, DOS_PI); g.fill();
}

// Cuánto se dibuja de grande una rana: las crías van creciendo, y las hembras adultas son algo mayores.
const tamanoDeRana = r => (r.madura ? 1.4 : 0.5 + 0.9 * Math.min(1, edad(M, r) / r.especie.numeros.madurez)) * (r.sexo === 'h' && r.madura ? 1.08 : 1);
// Enterrada en el fango o hibernando bajo el agua: solo asoman los ojos.
const estaSumergida = r => r.estado !== 'muerta' && (M.t < r.escondidaHasta || (r.estado === 'invernando' && r.enAgua));

function pintarRanaEnSuSitio(g, r, escena) {
  const k = tamanoDeRana(r), luz = escena.luz, sumergida = estaSumergida(r);
  if (r.enAgua && r.estado === 'activa' && escena.animar) {  // en el agua, ondas a su alrededor
    g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 0.8;
    for (const desfase of [0, 0.5]) { const fase = (ahora / 1600 + desfase + r.id * 0.37) % 1; g.globalAlpha = 1 - fase; g.beginPath(); g.arc(r.dx, r.dy, k * (9 + fase * 9), 0, DOS_PI); g.stroke(); }
    g.globalAlpha = 1;
  }
  if (!r.enAgua && !sumergida) {                             // en tierra, su sombra
    g.fillStyle = 'rgba(30,24,10,' + (0.28 * (1 - luz.noche)) + ')';
    g.beginPath(); g.ellipse(r.dx + luz.sx * 0.45, r.dy + luz.sy * 0.45, 9.5 * k, 7 * k, r.ang, 0, DOS_PI); g.fill();
  }
  g.save(); g.translate(r.dx, r.dy); g.rotate(r.ang); g.scale(k, k);
  if (r.estado === 'muerta') g.globalAlpha = Math.max(0.15, 1 - (M.t - r.muertaEn) / (L.diasQueSeVeUnCuerpo * MIN_DIA));   // el cuerpo se va deshaciendo
  if (sumergida) {
    g.globalAlpha = 0.28; pintarRana(g, r);
    g.globalAlpha = 1; for (const s of [-1, 1]) pintarOjo(g, s, mix(PINTURA.rana, '#1f2b12', 0.3), false, r.estado === 'invernando');
  } else pintarRana(g, r);
  g.restore();
}

// La culebra viperina: parda, con un dibujo oscuro en zigzag por el lomo.
function pintarCulebra(g, c, escena) {
  const mov = Math.hypot(c.vx, c.vy), tramos = 26, luz = escena.luz;
  const punto = k => [-k * 2.6, Math.sin(k * 0.55 + M.t * 0.25 * Math.min(1, mov * 2)) * 4.5 * (k / tramos + 0.25)];
  const grosor = k => 2 + 4.2 * Math.pow(1 - k / tramos, 0.6);         // gruesa por delante, fina en la cola
  // el cuerpo se pinta por tramos, de la cola a la cabeza, cada uno con su grosor
  const cuerpo = (color, extra) => {
    g.strokeStyle = color;
    for (let k = tramos; k > 0; k--) { const a = punto(k), b = punto(k - 1); g.lineWidth = grosor(k) + extra; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  };
  g.save(); g.translate(c.dx, c.dy); g.rotate(c.ang); g.lineCap = 'round'; g.lineJoin = 'round';
  // la sombra cae siempre hacia el mismo lado del mapa, mire hacia donde mire la culebra
  g.save(); g.rotate(-c.ang); g.translate(luz.sx * 0.4, luz.sy * 0.4); g.rotate(c.ang);
  cuerpo('rgba(30,24,10,' + (0.28 * (1 - luz.noche)) + ')', 0.5);
  g.restore();
  cuerpo(mix(PINTURA.culebra, '#1d1a10', 0.55), 1.3);        // un borde oscuro
  cuerpo(PINTURA.culebra, 0);
  // el zigzag del lomo
  g.strokeStyle = PINTURA.culebraDibujo; g.lineWidth = 1.2; g.beginPath();
  for (let k = 2; k < tramos - 1; k++) { const p = punto(k), lado = grosor(k) * 0.3 * (k % 2 ? 1 : -1); if (k === 2) g.moveTo(p[0], p[1] + lado); else g.lineTo(p[0], p[1] + lado); }
  g.stroke();
  // la cabeza, con su marca en forma de V
  g.fillStyle = mix(PINTURA.culebra, '#1d1a10', 0.55); g.beginPath(); g.ellipse(3, 0, 6.6, 4.3, 0, 0, DOS_PI); g.fill();
  g.fillStyle = mix(PINTURA.culebra, '#2b2718', 0.2); g.beginPath(); g.ellipse(3, 0, 5.8, 3.6, 0, 0, DOS_PI); g.fill();
  g.strokeStyle = PINTURA.culebraDibujo; g.lineWidth = 1; g.beginPath(); g.moveTo(-1.5, -2.7); g.lineTo(1.6, 0); g.lineTo(-1.5, 2.7); g.stroke();
  g.fillStyle = '#12110c'; for (const s of [-1, 1]) { g.beginPath(); g.arc(5.3, s * 2, 0.9, 0, DOS_PI); g.fill(); }
  g.restore();
}

function pintarInsectos(g, escena) {
  g.globalAlpha = escena.rapido ? 0.4 : 1;
  for (const i of M.insectos) {
    const aleteo = escena.animar ? Math.sin(ahora / 40 + i.id) * 0.35 : 0;
    g.fillStyle = 'rgba(30,24,10,' + (0.2 * (1 - escena.luz.noche)) + ')'; g.beginPath(); g.ellipse(i.x + escena.luz.sx * 0.6, i.y + escena.luz.sy * 0.9, 1.6, 1, 0, 0, DOS_PI); g.fill();
    g.save(); g.translate(i.x, i.y); g.rotate(i.rumbo);
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-0.6, s * 2, 2.6, 1.1, s * (0.9 + aleteo), 0, DOS_PI); g.fill(); }
    g.fillStyle = PINTURA.insecto; g.beginPath(); g.ellipse(0, 0, 1.9, 1, 0, 0, DOS_PI); g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

// Las puestas: primero una masa de huevos; después renacuajos que crecen y cada vez son menos.
function pintarPuestas(g, f, escena) {
  for (const p of M.puestas) {
    const e = p.charca;
    if (p.fase === 'huevos') {
      const x0 = e.x - e.r * 0.4, y0 = e.y + e.r * 0.35;
      for (let k = 0; k < 18; k++) { const a = k * 2.399, d = 3 + Math.sqrt(k) * 4.2, x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d;
        g.fillStyle = 'rgba(235,245,235,0.4)'; g.beginPath(); g.arc(x, y, 2.9, 0, DOS_PI); g.fill();
        g.fillStyle = PINTURA.huevo; g.beginPath(); g.arc(x, y, 1, 0, DOS_PI); g.fill(); }
      continue;
    }
    const E = p.especie.numeros, crecido = entre01((f.diaAbs - p.dia - E.eclosion) / E.larva), cuantos = Math.round(16 - 11 * crecido), gordo = 1.6 + 2 * crecido;
    g.fillStyle = PINTURA.renacuajo; g.strokeStyle = PINTURA.renacuajo; g.lineCap = 'round';
    for (let k = 0; k < cuantos; k++) {
      const a = k * 0.52 + M.t * 0.0025 * (k % 2 ? 1 : -1) + hr(k) * 6, d = e.r * (0.25 + hr(k + 3) * 0.55), x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
      const cx = Math.cos(a + 1.6), cy = Math.sin(a + 1.6), coleo = escena.animar ? Math.sin(ahora / 120 + k) * 2 : 0, cola = 6 + 4 * crecido;
      g.lineWidth = gordo * 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - cx * cola * 0.5 - cy * coleo, y - cy * cola * 0.5 + cx * coleo, x - cx * cola, y - cy * cola); g.stroke();
      g.beginPath(); g.ellipse(x, y, gordo * 1.25, gordo, a + 1.6, 0, DOS_PI); g.fill();
      if (crecido > 0.66) { g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - cy * gordo, y + cx * gordo); g.lineTo(x - cy * (gordo + 4) - cx * 3, y + cx * (gordo + 4) - cy * 3); g.moveTo(x + cy * gordo, y - cx * gordo); g.lineTo(x + cy * (gordo + 4) - cx * 3, y - cx * (gordo + 4) - cy * 3); g.stroke(); }   // al final les salen patas
    }
  }
}

// ---------- lo que no es paisaje: rótulos, botones y avisos ----------
const LETRA = '"Instrument Sans", system-ui, sans-serif';
// Texto con un borde oscuro alrededor, para que se lea sobre cualquier fondo.
function texto(g, t, x, y, tamano, peso) {
  g.font = (peso || 500) + ' ' + tamano + 'px ' + LETRA;
  g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(22,24,18,0.6)'; g.strokeText(t, x, y);
  g.fillStyle = '#fbf9ee'; g.fillText(t, x, y);
}
// El nombre de un animal, en una pastilla oscura.
// Si pisa a otra que ya está puesta, baja un renglón.
let etiquetasPuestas = [];
function etiqueta(g, x, y, t) {
  g.font = '600 11px ' + LETRA;
  const w = g.measureText(t).width + 12;
  x = Math.max(4, Math.min(ANCHO - w - 4, x - w / 2)); y = Math.max(4, Math.min(ALTO - 22, y));
  for (let intento = 0; intento < 6 && etiquetasPuestas.some(o => x < o.x + o.w && o.x < x + w && Math.abs(o.y - y) < 18); intento++) y += 18;
  etiquetasPuestas.push({ x, y, w });
  g.fillStyle = 'rgba(22,24,18,0.72)'; g.beginPath(); g.roundRect(x, y, w, 17, 8.5); g.fill();
  g.fillStyle = '#fbf9ee'; g.fillText(t, x + 6, y + 12.5);
}
function rotuloDeCosa(g, e) {
  const t = e.tipo === 'rocas' ? 'Rocas · refugio' : e.tipo === 'plantas' ? 'Plantas · sombra e insectos'
    : e.tipo === 'lecho' ? (e.fondo < 1 ? 'Charca seca' : 'Estanque seco')
    : M.clima ? (e.fondo < 1 ? 'Charca temporal · ' : 'Estanque · ') + Math.round(e.nivel * 100) + ' %' : 'Agua';
  g.font = '500 11px ' + LETRA;
  const ancho = g.measureText(t).width, tx = e.x - ancho / 2, ty = e.y + Math.max(e.r, e.tipo === 'lecho' ? (e.r0 || e.r) : 0) + 17;
  texto(g, t, tx, ty, 11);
  etiquetasPuestas.push({ x: tx - 3, y: ty - 13, w: ancho + 6 });      // para que el nombre de un animal no lo tape
  // el botón de quitar, arriba a la derecha
  const x = e.x + e.r * 0.71, y = e.y - e.r * 0.71;
  g.fillStyle = 'rgba(22,24,18,0.6)'; g.beginPath(); g.arc(x, y, 10, 0, DOS_PI); g.fill();
  g.strokeStyle = '#fbf9ee'; g.lineWidth = 1.5; g.lineCap = 'round'; g.setLineDash([]);
  g.beginPath(); g.moveTo(x - 3.5, y - 3.5); g.lineTo(x + 3.5, y + 3.5); g.moveTo(x + 3.5, y - 3.5); g.lineTo(x - 3.5, y + 3.5); g.stroke();
}
// Una línea amarilla que se ve sobre claro y sobre oscuro: lleva debajo otra más ancha y oscura.
function trazoAmarillo(g, ancho, trazar) {
  g.lineCap = 'butt';
  g.strokeStyle = 'rgba(40,30,0,0.3)'; g.lineWidth = ancho + 1.4; trazar(); g.stroke();
  g.strokeStyle = PINTURA.hilo; g.lineWidth = ancho; trazar(); g.stroke();
}

// Oscurece y tiñe todo lo que ya está pintado: cada color se multiplica por el que se le pasa.
function oscurecer(g, color) {
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color; g.fillRect(0, 0, ANCHO, ALTO);
  g.globalCompositeOperation = 'source-over';
}

// ---------- todo junto, en orden: del fondo hacia delante ----------
const temaOscuro = matchMedia('(prefers-color-scheme: dark)');
function dibujar() {
  const g = ctx, f = fecha(M.t);
  const rapido = vel >= 24;        // ahora mismo el tiempo corre: se dibuja menos detalle
  const deprisa = speed >= 24;     // la velocidad que tú elegiste (manda ella, no la cámara lenta: así la luz no cambia de golpe)
  const verdor = M.clima ? verdorDe(f) : 0.8;
  const escena = {
    luz: calcularLuz(f, deprisa), rapido, animar: !rapido, verdor,
    helado: M.clima ? entre01((12 - M.temperatura) / 6) : 0,
    lloviendo: !deprisa && llueve(M),
    juncos: PINTURA.junco.map(c => mix(c, PINTURA.juncoSeco, (1 - verdor) * 0.75)),
  };
  prepararSuelo();
  g.setTransform(escala, 0, 0, escala, 0, 0);
  g.setLineDash([]); g.globalAlpha = 1;

  // 1. el paisaje
  pintarSuelo(g, verdor, escena.helado, escena.lloviendo);
  for (const e of M.cosas) if (e.tipo === 'agua') pintarAgua(g, e, escena); else if (e.tipo === 'lecho') pintarLecho(g, e);
  for (const e of M.cosas) if (e.tipo === 'plantas') pintarPlantas(g, e, escena);
  for (const e of M.cosas) if (e.tipo === 'rocas') pintarRocas(g, e, escena);

  // de noche, el paisaje se oscurece y azulea antes de pintar los animales: así ellos destacan, como a la luz de la luna
  if (escena.luz.noche > 0) oscurecer(g, mix('#ffffff', PINTURA.nochePaisaje, escena.luz.noche));

  // 2. los animales
  pintarPuestas(g, f, escena);
  pintarInsectos(g, escena);
  // posición dibujada: con el tiempo deprisa se suaviza, para que se deslicen en vez de dar tirones
  for (const a of [...M.ranas, ...M.depredadores]) { if (a.dx == null) { a.dx = a.x; a.dy = a.y; } const s = rapido ? 0.16 : 1; a.dx += (a.x - a.dx) * s; a.dy += (a.y - a.dy) * s; }
  for (const r of M.ranas) pintarRanaEnSuSitio(g, r, escena);
  for (const c of M.depredadores) pintarCulebra(g, c, escena);

  // 3. el tiempo que hace y la hora
  if (escena.lloviendo) {
    g.strokeStyle = 'rgba(235,240,245,0.35)'; g.lineWidth = 1; g.beginPath();
    for (let k = 0; k < 110; k++) { const x = (hr(k) * ANCHO + M.t * 3 + cuadro * 2) % ANCHO, y = (hr(k + 300) * ALTO + cuadro * 9 + k * 7) % ALTO; g.moveTo(x, y); g.lineTo(x - 3, y + 9); }
    g.stroke();
  }
  if (escena.luz.noche > 0) oscurecer(g, mix('#ffffff', PINTURA.nocheTodo, escena.luz.noche));   // y otro poco, ya con los animales
  if (temaOscuro.matches) oscurecer(g, '#dcdcd8');           // con la página en oscuro, un poco menos de brillo

  // 4. lo que te ayuda a leerlo
  // hilos: una línea por cada cosa que tira de la rana, más gruesa cuanto más peso
  if (!rapido) for (const r of M.ranas) if (r.estado === 'activa') for (const h of r.tira) {
    g.setLineDash([2, 6]); trazoAmarillo(g, Math.max(0.6, Math.min(5, h[2] * 1.6)), () => { g.beginPath(); g.moveTo(r.dx, r.dy); g.lineTo(h[0], h[1]); });
  }
  g.setLineDash([]);
  for (const r of M.ranas) {
    if (r.estado === 'aletargada' || r.estado === 'invernando' || M.t < r.escondidaHasta) { g.strokeStyle = 'rgba(251,249,238,0.85)'; g.setLineDash([3, 4]); g.lineWidth = 1; g.beginPath(); g.arc(r.dx, r.dy, 18, 0, DOS_PI); g.stroke(); g.setLineDash([]); }
    if (r === elegida) trazoAmarillo(g, 2, () => { g.beginPath(); g.arc(r.dx, r.dy, 24, 0, DOS_PI); });
  }
  // lo que acaba de pasar se queda marcado un rato en tiempo real, vaya el mundo a la velocidad que vaya
  efectos = efectos.filter(e => e.hasta > ahora);
  for (const e of efectos) {
    const q = 1 - (e.hasta - ahora) / e.dura;
    if (e.tipo === 'bocado') { g.globalAlpha = 1 - q; trazoAmarillo(g, 1.6, () => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047, r1 = 14 + q * 10; g.moveTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1); g.lineTo(e.x + Math.cos(a) * (r1 + 6), e.y + Math.sin(a) * (r1 + 6)); } }); }
    else if (e.x != null) { g.globalAlpha = Math.min(1, (1 - q) * 2); const late = Math.sin(ahora / 180) * 6; trazoAmarillo(g, 2.5, () => { g.beginPath(); g.arc(e.x, e.y, 34 + late, 0, DOS_PI); }); trazoAmarillo(g, 1, () => { g.beginPath(); g.arc(e.x, e.y, 48 + late, 0, DOS_PI); }); }
    g.globalAlpha = 1;
  }
  etiquetasPuestas = [];
  for (const e of M.cosas) rotuloDeCosa(g, e);
  if (!M.cosas.some(e => e.tipo === 'agua')) texto(g, 'No hay agua en este lugar.', 20, 30, 15);
  for (const r of M.ranas) if (M.ranas.length <= 8 || r === elegida) {
    const estado = r.estado === 'aletargada' ? ' · zzz' : r.estado === 'invernando' ? ' · hiberna' : r.estado === 'muerta' ? ' · †' : M.t < r.escondidaHasta ? ' · escondida' : !r.madura ? ' · cría' : '';
    etiqueta(g, r.dx, r.dy + 6 + 11 * tamanoDeRana(r), r.nombre + estado);
  }
  for (const c of M.depredadores) {
    if (c.objetivo && !rapido) { g.strokeStyle = 'rgba(251,249,238,0.8)'; g.lineWidth = 1.3; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(c.dx, c.dy); g.lineTo(c.objetivo.dx ?? c.objetivo.x, c.objetivo.dy ?? c.objetivo.y); g.stroke(); g.setLineDash([]); }
    etiqueta(g, c.dx, c.dy + 12, 'Culebra · ' + c.hace);
  }
  // la regla del mapa: cuánto son 10 metros
  {
    const largo = aUnidades(10), x = ANCHO - 18 - largo, y = ALTO - 14;
    for (const [color, ancho] of [['rgba(22,24,18,0.6)', 3.4], ['#fbf9ee', 1.4]]) { g.strokeStyle = color; g.lineWidth = ancho; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y); g.lineTo(x + largo, y); g.lineTo(x + largo, y - 4); g.stroke(); }
    texto(g, '10 m', x + largo / 2 - 11, y - 6, 10.5);
  }
  if (deprisa) return;
  // el sol o la luna cruzan por arriba: así se ve pasar el día
  const hora = f.hora + ((INICIO + M.t) % 60) / 60, esDia = hora >= L.amanece && hora < L.anochece;
  const horasDeDia = L.anochece - L.amanece;
  const paso = esDia ? (hora - L.amanece) / horasDeDia : ((hora - L.anochece + 24) % 24) / (24 - horasDeDia), ax = 50 + paso * (ANCHO - 100), ay = 58 - Math.sin(paso * Math.PI) * 30;
  if (esDia) {
    const sol = g.createRadialGradient(ax, ay, 0, ax, ay, 26);
    sol.addColorStop(0, 'rgba(255,244,200,0.95)'); sol.addColorStop(0.32, 'rgba(255,214,92,0.9)'); sol.addColorStop(0.42, 'rgba(255,214,92,0.3)'); sol.addColorStop(1, 'rgba(255,214,92,0)');
    g.fillStyle = sol; g.beginPath(); g.arc(ax, ay, 26, 0, DOS_PI); g.fill();
  } else {
    const halo = g.createRadialGradient(ax, ay, 8, ax, ay, 30);
    halo.addColorStop(0, 'rgba(230,236,255,0.28)'); halo.addColorStop(1, 'rgba(230,236,255,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(ax, ay, 30, 0, DOS_PI); g.fill();
    g.fillStyle = '#f1efe2'; g.beginPath(); g.arc(ax, ay, 11, 0.6, 0.6 + Math.PI * 1.25); g.arc(ax + 5, ay - 3, 9, 0.6 + Math.PI * 1.1, 0.75, true); g.closePath(); g.fill();
  }
}
