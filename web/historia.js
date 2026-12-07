// La historia del mundo: las gráficas del censo diario que lleva el motor (src/motor/historia.js).
// Aquí no hay ninguna regla del modelo: solo se dibuja lo que el motor ha ido apuntando.

const SVG_NS = 'http://www.w3.org/2000/svg';

// Las tres series de la gráfica de ranas, de abajo arriba. Cada serie tiene siempre el mismo color.
const SERIES_RANAS = [
  { clave: 'hembras', una: 'hembra adulta', varias: 'hembras adultas', color: 'var(--s1)' },
  { clave: 'machos', una: 'macho adulto', varias: 'machos adultos', color: 'var(--s2)' },
  { clave: 'crias', una: 'cría', varias: 'crías', color: 'var(--s3)' },
];
const GRAFICAS = [
  { id: 'g-ranas', alto: 190, apilada: SERIES_RANAS },
  { id: 'g-agua', alto: 110, serie: 'agua' },
  { id: 'g-insectos', alto: 110, serie: 'insectos', conFechas: true },
];
const MARGEN = { izq: 40, der: 12, arriba: 8, abajo: 6, fechas: 20 };
const DIAS_MINIMOS = 90;      // un mundo recién nacido se dibuja sobre tres meses, para que la línea no ocupe todo el ancho
const DESTINOS = {
  'murió: vejez': 'Murieron de viejas',
  'murió: cazada por una culebra': 'Cazadas por una culebra',
  'murió: hambre': 'Murieron de hambre',
  'murió: deshidratación': 'Murieron de sed',
  'se fue: sin agua': 'Se fueron: no había agua',
  'se fue: sin comida': 'Se fueron: no había comida',
  'se fue: no cabía': 'Se fueron: no cabían',
};

let vista = 'lugar';          // qué se está mirando: 'lugar' o 'historia'
let diaSenalado = null;       // posición del día que señala el cursor, o null
let dibujado = '';            // qué historia está pintada ahora, para no repintar si no ha cambiado
let escalaX = null;           // cómo pasar de día a píxel en la última vez que se pintó

function nodo(nombre, atributos, padre) {
  const n = document.createElementNS(SVG_NS, nombre);
  for (const k in atributos) n.setAttribute(k, atributos[k]);
  if (padre) padre.appendChild(n);
  return n;
}
function html(nombre, clase, texto, padre) {
  const n = document.createElement(nombre);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  if (padre) padre.appendChild(n);
  return n;
}

// "3 meses", "1 año", "7 años y 5 meses"
function textoEdad(anios) {
  const meses = Math.floor(anios * 12 + 1e-9), a = Math.floor(meses / 12), m = meses % 12;
  const tA = a + (a === 1 ? ' año' : ' años'), tM = m + (m === 1 ? ' mes' : ' meses');
  return a === 0 ? (meses === 0 ? 'menos de un mes' : tM) : m === 0 ? tA : tA + ' y ' + tM;
}
// La fecha de un día del censo (a mediodía, para caer dentro del día).
const fechaDelDia = dia => fecha(dia * MIN_DIA - INICIO + 720);
const textoDia = dia => { const f = fechaDelDia(dia); return f.dia + ' de ' + MESES[f.mes] + ' · año ' + f.anio; };
const contar = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);

// Marcas limpias para el eje vertical: 0, 2, 4… o 0, 100, 200…
function marcasLimpias(maximo) {
  let paso = 1;
  for (const p of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]) { paso = p; if (maximo / p <= 4) break; }
  const marcas = [];
  for (let v = 0; v <= maximo + paso * 0.999; v += paso) marcas.push(v);
  return marcas;
}

// ---------- cambiar de vista ----------
function ver(cual) {
  vista = cual;
  $('vista-lugar').hidden = cual !== 'lugar';
  $('vista-historia').hidden = cual !== 'historia';
  $('v-lugar').setAttribute('aria-pressed', String(cual === 'lugar'));
  $('v-historia').setAttribute('aria-pressed', String(cual === 'historia'));
  dibujado = '';
  refrescarHistoria();
}
$('v-lugar').addEventListener('click', () => ver('lugar'));
$('v-historia').addEventListener('click', () => ver('historia'));

// ---------- lo que se pinta ----------
// La llama la pantalla un par de veces por segundo.
function refrescarHistoria() {
  const r = resumenDelMundo(M);
  $('v-aviso').textContent = r.sinRanasDesde !== null && vista === 'lugar' ? 'No queda ninguna rana: mira la historia de este mundo' : '';
  if (vista !== 'historia') return;
  pintarEstado(r);
  pintarCifras(r);
  pintarDestinos(r);
  const h = M.historia, ancho = $('h-graficas').clientWidth;
  const firma = [M.semilla, h.dia0, h.hembras.length, ancho].join(':');
  if (firma !== dibujado && ancho > 0) {
    dibujado = firma;
    pintarGraficas(h, ancho);
    pintarLeyenda(r);
    if ($('h-datos').open) pintarTabla(h);
  }
}

function pintarEstado(r) {
  const generacion = aniosDeUnaGeneracion(M.especie), frases = [];
  if (r.sinRanasDesde !== null) {
    frases.push('No queda ninguna rana desde el ' + textoDia(diaDe(r.sinRanasDesde)) + '.' + (M.inmigracion ? ' Puede llegar alguna de otro estanque.' : ''));
  } else if (r.sinHembras || r.sinMachos) {
    frases.push('Quedan ranas, pero ' + (r.sinHembras ? 'ninguna hembra' : 'ningún macho') + ': no habrá más crías' + (M.inmigracion ? ' si no llega ' + (r.sinHembras ? 'una' : 'uno') + ' de otro estanque.' : '.'));
  }
  frases.push(r.anios < generacion
    ? 'Este mundo tiene ' + textoEdad(r.anios) + '. Es pronto para sacar conclusiones: una rana tarda ' + M.especie.numeros.madurez + ' años en ser adulta, así que hasta los ' + generacion + ' años no se ve si las nacidas aquí llegan a criar.'
    : 'Este mundo tiene ' + textoEdad(r.anios) + ': ya ha pasado al menos una generación.');
  if (M.historia.dia0 > diaDe(0)) frases.push('El censo empieza el ' + textoDia(M.historia.dia0) + ': lo de antes no quedó apuntado.');
  frases.push('Es la historia de un solo mundo. Otro con las mismas reglas tendría otra distinta.');
  $('h-estado').textContent = frases.join(' ');
}

function pintarCifras(r) {
  const cifras = [
    ['Edad del mundo', textoEdad(r.anios), ''],
    ['Ranas vivas', String(r.totalVivas), r.totalVivas ? SERIES_RANAS.map(s => contar(r.vivas[s.clave], s.una, s.varias)).join(' · ') : ''],
    ['Nacidas aquí', String(r.nacidas), 'salieron del agua en este lugar'],
    ['Llegadas de fuera', String(r.llegadas), 'vinieron de otros estanques'],
    ['Ya no están', String(r.yaNoEstan), 'murieron o se fueron'],
  ];
  const caja = $('h-cifras');
  caja.replaceChildren();
  for (const [nombre, valor, detalle] of cifras) {
    const c = html('div', 'cifra', undefined, caja);
    html('span', 'lab', nombre, c);
    html('b', '', valor, c);
    if (detalle) html('small', '', detalle, c);
  }
}

function pintarLeyenda(r) {
  const caja = $('h-leyenda');
  caja.replaceChildren();
  for (const s of SERIES_RANAS) {
    const item = html('span', 'clave', undefined, caja);
    html('i', '', undefined, item).style.background = s.color;
    html('span', '', s.varias, item);
  }
}

// Qué fue de las que ya no están: una barra por causa, de la más frecuente a la menos.
function pintarDestinos(r) {
  const caja = $('h-destinos');
  caja.replaceChildren();
  if (!r.destinos.length) { html('p', 'hint', 'Todavía no falta ninguna.', caja); return; }
  const mayor = r.destinos[0][1];
  for (const [que, cuantas] of r.destinos) {
    const fila = html('div', 'destino', undefined, caja);
    fila.title = Math.round(cuantas / r.yaNoEstan * 100) + ' % de las que ya no están';
    html('span', '', DESTINOS[que] || que, fila);
    const pista = html('div', '', undefined, fila);
    html('i', '', undefined, pista).style.width = (cuantas / mayor * 100) + '%';
    html('b', '', String(cuantas), pista);
  }
}

// ---------- las gráficas ----------
function pintarGraficas(h, ancho) {
  const n = h.hembras.length, dias = Math.max(n, DIAS_MINIMOS);
  const plot = ancho - MARGEN.izq - MARGEN.der;
  const x = i => MARGEN.izq + (i / dias) * plot;            // el día i ocupa desde x(i) hasta x(i + 1)
  escalaX = { n, dias, plot };
  // con más días que píxeles, se pinta un día por píxel
  const muestras = n <= plot ? Array.from({ length: n }, (_, i) => i) : Array.from({ length: Math.floor(plot) }, (_, c) => Math.floor(c * n / plot));
  const frio = diasDeFrio();

  for (const g of GRAFICAS) {
    const alto = g.alto + (g.conFechas ? MARGEN.fechas : 0), base = g.alto - MARGEN.abajo;
    const svg = $(g.id);
    svg.replaceChildren();
    svg.setAttribute('viewBox', '0 0 ' + ancho + ' ' + alto);
    svg.setAttribute('height', alto);

    // el máximo de la gráfica y su eje
    let maximo = 0;
    for (const i of muestras) maximo = Math.max(maximo, g.apilada ? g.apilada.reduce((s, serie) => s + h[serie.clave][i], 0) : h[g.serie][i]);
    const marcas = marcasLimpias(Math.max(maximo, g.apilada ? 4 : 1));
    const tope = marcas[marcas.length - 1];
    const y = v => base - (v / tope) * (base - MARGEN.arriba);

    // el frío, detrás de todo: franjas grises
    if (M.clima) {
      let desde = null;
      for (let i = 0; i <= dias; i++) {
        const hace = i < dias && frio[(h.dia0 + i) % 365];
        if (hace && desde === null) desde = i;
        if (!hace && desde !== null) { nodo('rect', { x: x(desde), y: MARGEN.arriba, width: x(i) - x(desde), height: base - MARGEN.arriba, class: 'frio' }, svg); desde = null; }
      }
    }
    // líneas horizontales y sus números
    for (const v of marcas) {
      nodo('line', { x1: MARGEN.izq, x2: ancho - MARGEN.der, y1: y(v), y2: y(v), class: v === 0 ? 'base' : 'rejilla' }, svg);
      nodo('text', { x: MARGEN.izq - 6, y: y(v) + 3.5, class: 'eje', 'text-anchor': 'end' }, svg).textContent = v.toLocaleString('es-ES');
    }
    // cada 1 de enero, una línea vertical; debajo de la última gráfica, las fechas
    let ultimaEtiqueta = -1e9;
    const etiqueta = (i, texto, fuerte) => {
      if (!g.conFechas || x(i) - ultimaEtiqueta < (fuerte ? 44 : 34) || x(i) > ancho - MARGEN.der - 24) return;
      nodo('text', { x: x(i) + 3, y: g.alto + 12, class: 'eje' + (fuerte ? ' fuerte' : '') }, svg).textContent = texto;
      ultimaEtiqueta = x(i);
    };
    etiqueta(0, 'año ' + fechaDelDia(h.dia0).anio, true);
    for (let i = 1; i < dias; i++) {
      const f = fechaDelDia(h.dia0 + i);
      if (f.dia !== 1) continue;
      if (f.mes === 0) { nodo('line', { x1: x(i), x2: x(i), y1: MARGEN.arriba, y2: base, class: 'rejilla' }, svg); etiqueta(i, 'año ' + f.anio, true); }
      else if (dias <= 800) etiqueta(i, MESES[f.mes].slice(0, 3), false);
    }

    if (g.apilada) pintarApilada(svg, g.apilada, h, muestras, n, x, y);
    else pintarLinea(svg, h[g.serie], muestras, n, x, y, base);

    nodo('line', { y1: MARGEN.arriba, y2: base, class: 'cruz', visibility: 'hidden' }, svg);
  }
  if (diaSenalado !== null) senalar(Math.min(diaSenalado, n - 1));
}

// ¿Qué días del año hace demasiado frío para estar activa? (los mismos todos los años)
function diasDeFrio() {
  const frio = [];
  for (let d = 0; d < 365; d++) frio.push(temperaturaDe(fechaDelDia(d)) < M.especie.numeros.tempActividad);
  return frio;
}

// Ranas: bandas apiladas en escalones (son cuentas: 1, 2, 3…), separadas por una rendija del color del fondo.
function pintarApilada(svg, series, h, muestras, n, x, y) {
  if (!muestras.length) return;
  const debajo = muestras.map(() => 0);
  const fin = k => x(k + 1 < muestras.length ? muestras[k + 1] : n);        // dónde acaba el escalón k
  for (const serie of series) {
    const encima = muestras.map((i, k) => debajo[k] + h[serie.clave][i]);
    let d = 'M' + x(muestras[0]) + ',' + y(encima[0]);
    for (let k = 0; k < muestras.length; k++) d += 'L' + x(muestras[k]) + ',' + y(encima[k]) + 'L' + fin(k) + ',' + y(encima[k]);
    for (let k = muestras.length - 1; k >= 0; k--) d += 'L' + fin(k) + ',' + y(debajo[k]) + 'L' + x(muestras[k]) + ',' + y(debajo[k]);
    nodo('path', { d: d + 'Z', class: 'banda', fill: serie.color }, svg);
    for (let k = 0; k < muestras.length; k++) debajo[k] = encima[k];
  }
}

// Agua e insectos: una línea fina con un velo debajo.
function pintarLinea(svg, valores, muestras, n, x, y, base) {
  if (!muestras.length) return;
  const centro = i => (x(i) + x(i + 1)) / 2;
  let d = '';
  for (const i of muestras) d += (d ? 'L' : 'M') + centro(i) + ',' + y(valores[i]);
  const primero = centro(muestras[0]), ultimo = centro(muestras[muestras.length - 1]);
  nodo('path', { d: d + 'L' + ultimo + ',' + base + 'L' + primero + ',' + base + 'Z', class: 'velo' }, svg);
  nodo('path', { d, class: 'linea' }, svg);
  if (muestras.length === 1) nodo('circle', { cx: primero, cy: y(valores[muestras[0]]), r: 4, class: 'punto' }, svg);
}

// ---------- señalar un día: una línea vertical y sus números ----------
function senalar(i, px, py) {
  const h = M.historia, e = escalaX;
  if (!e || !e.n) return;
  diaSenalado = Math.max(0, Math.min(e.n - 1, i));
  const xDia = MARGEN.izq + ((diaSenalado + 0.5) / e.dias) * e.plot;
  for (const g of GRAFICAS) {
    const cruz = $(g.id).querySelector('.cruz');
    if (cruz) { cruz.setAttribute('x1', xDia); cruz.setAttribute('x2', xDia); cruz.setAttribute('visibility', 'visible'); }
  }
  const tip = $('h-tip');
  tip.replaceChildren();
  html('b', 'cuando', textoDia(h.dia0 + diaSenalado), tip);
  for (const s of SERIES_RANAS) {
    const fila = html('span', 'dato', undefined, tip);
    html('i', '', undefined, fila).style.background = s.color;
    html('b', '', String(h[s.clave][diaSenalado]), fila);
    html('span', '', h[s.clave][diaSenalado] === 1 ? s.una : s.varias, fila);
  }
  for (const [serie, nombre] of [['agua', 'm² de agua'], ['insectos', 'insectos']]) {
    const fila = html('span', 'dato', undefined, tip);
    html('i', 'tinta', undefined, fila);
    html('b', '', h[serie][diaSenalado].toLocaleString('es-ES'), fila);
    html('span', '', nombre, fila);
  }
  tip.hidden = false;
  const caja = $('h-graficas');
  const izquierda = px === undefined ? xDia : px;
  tip.style.left = Math.max(4, Math.min(caja.clientWidth - tip.offsetWidth - 4, izquierda + 14)) + 'px';
  tip.style.top = Math.max(4, Math.min(caja.clientHeight - tip.offsetHeight - 4, py === undefined ? 30 : py + 14)) + 'px';
}
function dejarDeSenalar() {
  diaSenalado = null;
  $('h-tip').hidden = true;
  for (const g of GRAFICAS) { const cruz = $(g.id).querySelector('.cruz'); if (cruz) cruz.setAttribute('visibility', 'hidden'); }
}
$('h-graficas').addEventListener('pointermove', ev => {
  if (!escalaX) return;
  const r = $('h-graficas').getBoundingClientRect(), px = ev.clientX - r.left;
  if (px < MARGEN.izq || px > r.width - MARGEN.der) { dejarDeSenalar(); return; }
  senalar(Math.floor((px - MARGEN.izq) / escalaX.plot * escalaX.dias), px, ev.clientY - r.top);
});
$('h-graficas').addEventListener('pointerleave', dejarDeSenalar);
// con el teclado: las flechas mueven el día señalado
$('h-graficas').addEventListener('keydown', ev => {
  if (!escalaX || !escalaX.n) return;
  const paso = Math.max(1, Math.round(escalaX.n / 120)) * (ev.shiftKey ? 10 : 1);
  if (ev.key === 'ArrowLeft') senalar((diaSenalado ?? escalaX.n - 1) - paso);
  else if (ev.key === 'ArrowRight') senalar((diaSenalado ?? escalaX.n - 1) + paso);
  else if (ev.key === 'Escape') dejarDeSenalar();
  else return;
  ev.preventDefault();
});
$('h-graficas').addEventListener('blur', dejarDeSenalar);

// ---------- los mismos datos, en una tabla: el primer día de cada mes ----------
function pintarTabla(h) {
  const tabla = $('h-tabla'), n = h.hembras.length;
  tabla.replaceChildren();
  const cabecera = html('tr', '', undefined, tabla);
  for (const t of ['Día', 'Hembras adultas', 'Machos adultos', 'Crías', 'Agua (m²)', 'Insectos']) html('th', '', t, cabecera);
  for (let i = 0; i < n; i++) {
    if (i !== 0 && i !== n - 1 && fechaDelDia(h.dia0 + i).dia !== 1) continue;
    const fila = html('tr', '', undefined, tabla);
    html('td', '', textoDia(h.dia0 + i), fila);
    for (const serie of SERIES_HISTORIA) html('td', 'num', h[serie][i].toLocaleString('es-ES'), fila);
  }
}
$('h-datos').addEventListener('toggle', () => { if ($('h-datos').open) pintarTabla(M.historia); });
