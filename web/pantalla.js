// La pantalla: dibuja el mundo y traduce tus gestos en cambios del lugar.
// No contiene ninguna regla del modelo: todas vienen del motor.
let M;
const EP = RANA_COMUN.p;   // los números de la especie que vive en este mundo
// =====================================================================
//  LA PANTALLA
// =====================================================================
const $=id=>document.getElementById(id);
const cv=$('world'),ctx=cv.getContext('2d');
let speed=1,acc=0,last=0,elegida=null,arrastre=null,escala=1,cuadro=0;
// vel: la velocidad a la que corre el tiempo en este instante (baja sola en los momentos importantes)
let vel=1,auto=true,ahora=0,lenta={hasta:0,texto:''},efectos=[];
const IMPORTANTES=new Set(['puesta','eclosion','nacimiento','muerte','ida','letargo','agua','perdida','culebra','fallo','adulto','invierno','llegada','hito','vacio']);
const MARCA={puesta:'○',nacimiento:'●',muerte:'×',agua:'≈',letargo:'z',ida:'→',culebra:'∿',perdida:'·',adulto:'▲',invierno:'✱',llegada:'←'};
const INICIO_MES=[0,31,59,90,120,151,181,212,243,273,304,334];
function oscuridad(){const f=fecha(M.t),h=f.hora+((INICIO+M.t)%60)/60;return h<6||h>=22?1:h<8?(8-h)/2:h>=20?(h-20)/2:0}
function ajustar(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1,w=Math.max(1,Math.round(r.width*d));if(cv.width!==w){cv.width=w;cv.height=Math.round(w*ALTO/ANCHO)}escala=cv.width/ANCHO}
function hr(n){let h=Math.imul(n+11,2654435761)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;return((h^(h>>>13))>>>0)/4294967296}
const GUIA=['Míralas un rato. El hambre las saca del agua a cazar insectos; la sed las devuelve. Fíjate en qué línea amarilla engorda.','Ahora quita el agua con su ×. Antes de hacerlo: ¿qué crees que harán?','Sin agua, mira qué hace cada una. Puedes devolvérsela con «+ agua»… o esperar.','Pon «1 s = 1 día» y deja pasar el año: la puesta, las crías creciendo, el verano secando charcas y el invierno.'];
function lado(){
  const f=fecha(M.t),h=M.hechos,e=h.vuelveAgua||M.puestas.length||M.ranas.length>2?3:h.sinAgua?2:M.t>18*60?1:0;$('g-do').textContent=GUIA[e];
  $('k-fecha').textContent=f.dia+' de '+MESES[f.mes]+' · año '+f.anio;const estacion=calor(f)>1?'verano':calor(f)<0.6?'invierno':f.mes<5?'primavera':'otoño';
  const grados=M.clima?' · '+Math.round(M.temperatura)+' °C'+(M.temperatura<EP.tempActividad?' · hace frío: hibernan':''):'';
  if(speed>=24)$('k-hora').textContent=estacion+grados+' · los días pasan deprisa';else $('k-hora').textContent=String(f.hora).padStart(2,'0')+':00 · '+(llueve(M)?'llueve · no pierden agua':esDeDia(f)?'de día · pierden más agua':'de noche · pierden menos agua')+' · '+(calor(f)>1?'verano':calor(f)<0.6?'invierno':f.mes<5?'primavera':'otoño')+grados;
  const lista=M.ranas.slice(0,4);
  $('frogs').innerHTML=lista.map(r=>{const p=Math.round(r.perdida*100),ed=edad(M,r),tx=ed<1?Math.max(1,Math.round(ed*12))+' meses':Math.floor(ed)+' años',pe=r.pesos,bar=(n,v)=>'<span>'+n+'</span><div><i style="width:'+Math.min(100,v/3*100).toFixed(0)+'%"></i></div><span>'+v.toFixed(1).replace('.',',')+'</span>';
    return '<button class="f'+(r===elegida?' sel':'')+'" data-id="'+r.id+'"><h3><span>'+r.nombre+' '+(r.sexo==='h'?'♀':'♂')+'</span><small>'+tx+' · '+(r.madura?'adult'+(r.sexo==='h'?'a':'o'):'cría, '+Math.round(Math.min(1,ed/EP.madurez)*100)+' % crecida')+' · '+(r.arraigo>1?'caser':'viajer')+(r.sexo==='h'?'a':'o')+(r.forastera?' · de fuera':'')+'</small></h3>'+
      '<p>'+(r.estado==='muerta'?'Ha muerto.':r.estado==='invernando'?'Hibernando, hasta que vuelva el calor.':r.estado==='aletargada'?'Aletargada, esperando agua.':(r.hace.startsWith('está')?'Está en el agua, tranquil'+(r.sexo==='h'?'a':'o')+'.':r.hace.startsWith('escondida')?'Escondida en el fango, esperando a que pase el peligro.':'Quiere: '+r.hace+'.'))+'</p>'+
      '<div class="sed"><i style="width:'+Math.min(100,p/45*100).toFixed(0)+'%"></i><u style="left:'+(EP.torpe/0.45*100).toFixed(0)+'%"></u><u style="left:'+(EP.letal/0.45*100).toFixed(0)+'%"></u></div>'+
      '<div class="sedtxt"><span>agua perdida: '+p+' %</span><span>'+Math.round(EP.torpe*100)+' % torpe · '+Math.round(EP.letal*100)+' % muere</span></div>'+
      '<div class="sed ene"><i style="width:'+Math.round(r.energia*100)+'%"></i></div>'+
      '<div class="sedtxt"><span>energía: '+Math.round(r.energia*100)+' %</span><span>ha comido '+r.comidas+' insectos</span></div>'+
      (r.estado==='activa'?'<div class="pesos">'+bar('agua',pe.agua)+bar('comer',pe.comer)+bar('refugio',pe.refugio)+bar('irse',pe.irse)+(pe.huir?bar('huir',pe.huir):'')+'</div>':'')+'</button>'}).join('')+(M.ranas.length>4?'<p class="hint">…y '+(M.ranas.length-4)+' más. Toca una en el mapa para verla.</p>':'')+(M.ranas.length?'':'<p class="hint">Ya no queda ninguna rana aquí.</p>');
  // el cartel del momento importante
  const enLenta=ahora<lenta.hasta&&speed>1;$('momento').hidden=!enLenta;if(enLenta)$('momento-txt').textContent=lenta.texto;
  // la tira del año: dónde estamos, qué ha pasado y cuándo ha llovido
  const pos=d=>((d%365)/365*100).toFixed(2)+'%';$('hoy').style.left=pos(f.diaAbs);$('anio-n').textContent='Año '+f.anio;
  $('marcas').innerHTML=M.diasDeLluvia.filter(d=>Math.floor(d/365)+1===f.anio).map(d=>'<s style="left:'+pos(d)+'"></s>').join('')+
    M.diario.filter(d=>MARCA[d.tipo]&&fecha(d.t).anio===f.anio).map(d=>'<b style="left:'+pos(fecha(d.t).diaAbs)+'" title="'+d.cuando+' — '+d.texto.replace(/"/g,'')+'">'+MARCA[d.tipo]+'</b>').join('');
  $('culebra').hidden=!M.depredadores.length;if(M.depredadores.length)$('culebra-txt').textContent='Ahora mismo: '+M.depredadores[0].hace+'.';
  $('diary').innerHTML=M.diario.slice(-6).reverse().map(d=>'<p><small>'+d.cuando+'</small>'+d.texto+'</p>').join('');
}
function montar(){
  const fila=p=>'<tr><td>'+p[2]+'</td><td>'+String(p[1]).replace('.',',')+(p[5]?' '+p[5]:'')+'</td><td><span class="tag'+(p[3]==='estudio'?' est':'')+'">'+p[3]+'</span>'+(p[4]?' '+p[4]:'')+'</td></tr>',titulo=t=>'<tr><th colspan="3" class="grupo">'+t+'</th></tr>';
  $('especie').innerHTML=[RANA_COMUN,CULEBRA_VIPERINA].map(E=>'<b>'+E.nombreComun+'</b> · <i>'+E.nombreCientifico+'</i><br>'+E.descripcion).join('<br><br>');
  $('t-param').innerHTML='<tr><th>Número</th><th>Valor</th><th>Origen</th></tr>'+[RANA_COMUN,CULEBRA_VIPERINA].map(E=>E.grupos.map(g=>titulo(E.nombreComun+' · '+g.titulo)+g.parametros.map(fila).join('')).join('')).join('')+titulo('El lugar · clima, estanque e insectos')+PARAMS_LUGAR.map(fila).join('');
  const lim=fn=>fn.toString().replace(/&/g,'&amp;').replace(/</g,'&lt;');
  $('codigo').innerHTML=[balanceDeAgua,calcularPesos].map(f=>'<div class="codebox"><pre>'+lim(f)+'</pre></div>').join('')+'<div class="codebox" style="grid-column:1/-1"><pre>'+lim(decidir)+'</pre></div>'+[rendimiento,buscar].map(f=>'<div class="codebox"><pre>'+lim(f)+'</pre></div>').join('');
}
function punto(ev){const r=cv.getBoundingClientRect();return[(ev.clientX-r.left)/r.width*ANCHO,(ev.clientY-r.top)/r.height*ALTO]}
function retirar(e){quitar(M,e);M.anotar('Quitaste '+(e.tipo==='agua'||e.tipo==='lecho'?'el agua':e.tipo==='rocas'?'las rocas':'las plantas')+'.','mano');if(e.tipo==='agua'&&!M.cosas.some(x=>x.tipo==='agua'))M.hechos.sinAgua=true}
cv.addEventListener('pointerdown',ev=>{const[x,y]=punto(ev);
  for(let i=M.cosas.length-1;i>=0;i--){const e=M.cosas[i];if(Math.hypot(x-(e.x+e.r*0.71),y-(e.y-e.r*0.71))<15){retirar(e);return}}
  let c=null,d=22;for(const s of M.ranas){const q=Math.hypot(s.x-x,s.y-y);if(q<d){d=q;c=s}}
  if(c){elegida=c;return}
  for(let i=M.cosas.length-1;i>=0;i--){const e=M.cosas[i];if(Math.hypot(x-e.x,y-e.y)<e.r){arrastre={e,dx:e.x-x,dy:e.y-y};cv.setPointerCapture(ev.pointerId);cv.classList.add('drag');return}}
  elegida=null});
cv.addEventListener('pointermove',ev=>{if(!arrastre)return;const[x,y]=punto(ev);arrastre.e.x=x+arrastre.dx;arrastre.e.y=y+arrastre.dy});
function soltar(){if(!arrastre)return;const e=arrastre.e;arrastre=null;cv.classList.remove('drag');if(e.x<0||e.x>ANCHO||e.y<0||e.y>ALTO)retirar(e)}
cv.addEventListener('pointerup',soltar);cv.addEventListener('pointercancel',soltar);
$('frogs').addEventListener('click',ev=>{const b=ev.target.closest('.f');if(b)elegida=M.ranas.find(r=>r.id===Number(b.dataset.id))||null});
for(const b of document.querySelectorAll('[data-add]'))b.addEventListener('click',()=>{if(M.cosas.length>=7)return;const tipo=b.dataset.add,rad=tipo==='agua'?90:60;let mejor=null,md=-1;
  for(let k=0;k<30;k++){const x=rad+20+M.azar()*(ANCHO-2*rad-40),y=rad+20+M.azar()*(ALTO-2*rad-40);let d=1e9;for(const e of M.cosas)d=Math.min(d,Math.hypot(e.x-x,e.y-y)-e.r-rad);if(d>md){md=d;mejor=[x,y]}}
  poner(M,tipo,mejor[0],mejor[1],rad);M.anotar('Pusiste '+(tipo==='agua'?'agua':tipo)+'.','mano');if(tipo==='agua'&&M.hechos.sinAgua)M.hechos.vuelveAgua=true});
$('c-auto').addEventListener('change',e=>{auto=e.target.checked;if(!auto)lenta.hasta=0});
function setSpeed(v){speed=v;acc=0;lenta.hasta=0;for(const b of document.querySelectorAll('[data-speed]'))b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===v))}
for(const b of document.querySelectorAll('[data-speed]'))b.addEventListener('click',()=>setSpeed(Number(b.dataset.speed)));
function frame(now){const dt=Math.min(100,now-last);last=now;ahora=now;
  // en un momento importante el tiempo baja solo a «1 s = 1 hora» unos segundos, y luego sigue como iba
  vel=now<lenta.hasta&&speed>1?1:speed;
  acc+=dt*vel*0.06;let n=acc|0;acc-=n;if(n>400)n=400;
  for(let k=0;k<n;k++){tic(M);if(M.momentos.length){for(const m of M.momentos){const mayor=IMPORTANTES.has(m.tipo);
      if(m.tipo==='bocado'){if(vel<24)efectos.push({tipo:'bocado',x:m.x,y:m.y,hasta:now+800,dura:800})}
      else if(mayor){efectos.push({tipo:m.tipo,x:m.x,y:m.y,hasta:now+4500,dura:4500});if(auto&&speed>1){lenta={hasta:now+4500,texto:m.texto};vel=1;acc=0;M.momentos.length=0;k=n;break}}}
    M.momentos.length=0}}
  if(efectos.length>40)efectos=efectos.slice(-40);
  cuadro++;ajustar();dibujar();if(cuadro%6===0)lado();if(cuadro%30===0)refrescarHistoria();requestAnimationFrame(frame)}
// ---------- guardar y recuperar el mundo ----------
// Si la página que aloja esto ofrece su propio almacén (window.almacenExterno), se usa ese.
// Si no, se guarda en este navegador.
const CLAVE='estanque-mundo';let almacen=null,guardando=false,ultimoGuardado=-1,armado=0;
const cuando=()=>{const f=fecha(M.t);return f.dia+' de '+MESES[f.mes]+', año '+f.anio};
const aviso=t=>{$('g-estado').textContent=t};
const enNavegador={tipo:'navegador',leer:async()=>{try{return localStorage.getItem(CLAVE)}catch(e){return null}},escribir:async json=>{localStorage.setItem(CLAVE,json)}};
async function prepararAlmacen(){
  // un almacén externo es un objeto con tipo, leer() y escribir(json)
  try{const externo=await window.almacenExterno;if(externo&&externo.leer&&externo.escribir){almacen=externo;return}}catch(e){}
  almacen=enNavegador}
async function guardar(aMano){
  if(guardando||!almacen||(!aMano&&M.t===ultimoGuardado))return;
  guardando=true;const json=JSON.stringify(exportarMundo(M)),t=M.t,texto=cuando();
  try{await almacen.escribir(json);ultimoGuardado=t;aviso('Guardado · '+texto+(almacen.tipo==='navegador'?' · solo en este navegador':''))}
  catch(e){try{await enNavegador.escribir(json);ultimoGuardado=t;aviso('Guardado · '+texto+' · solo en este navegador')}catch(e2){aviso('No se ha podido guardar')}}
  guardando=false}
function estrenar(m,texto){M=m;dibujado='';elegida=null;efectos=[];lenta.hasta=0;ultimoGuardado=M.t;aviso(texto)}
async function recuperar(){
  aviso('Buscando tu mundo guardado…');
  const tope=new Promise(r=>setTimeout(()=>r('tarde'),10000));
  if(await Promise.race([prepararAlmacen(),tope])==='tarde'||!almacen)almacen=enNavegador;
  let json=null;try{json=await Promise.race([almacen.leer(),tope])}catch(e){}
  if(json==='tarde'||typeof json!=='string')json=null;
  if(!json&&almacen!==enNavegador)json=await enNavegador.leer();
  let m=null;try{m=json?importarMundo(JSON.parse(json)):null}catch(e){}
  if(m)estrenar(m,'Mundo recuperado · '+(()=>{const f=fecha(m.t);return f.dia+' de '+MESES[f.mes]+', año '+f.anio})());
  else aviso(json?'Tu mundo guardado era de una versión anterior y no se puede abrir. Este es nuevo.':'Mundo nuevo · se guarda solo cada minuto');
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setSpeed(1)}
$('b-guardar').addEventListener('click',()=>guardar(true));
$('b-nuevo').addEventListener('click',()=>{const b=$('b-nuevo');
  if(Date.now()>armado){armado=Date.now()+4000;b.textContent='¿seguro? se borra este';setTimeout(()=>{b.textContent='mundo nuevo'},4000);return}
  armado=0;b.textContent='mundo nuevo';estrenar(crearMundo(((Math.random()*9000)|0)+1000),'Mundo nuevo');guardar(true)});
setInterval(()=>guardar(false),60000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)guardar(false)});

