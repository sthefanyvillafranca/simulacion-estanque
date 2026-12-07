// La pantalla: dibuja el mundo y traduce tus gestos en cambios del lugar.
// No contiene ninguna regla del modelo: todas vienen del motor.
let M;
const EP = RANA_COMUN.p;   // los números de la especie que vive en este mundo
// =====================================================================
//  LA PANTALLA
// =====================================================================
const $=id=>document.getElementById(id);
const cv=$('world'),ctx=cv.getContext('2d');
let col={},speed=1,acc=0,last=0,elegida=null,arrastre=null,escala=1,cuadro=0;
// vel: la velocidad a la que corre el tiempo en este instante (baja sola en los momentos importantes)
let vel=1,auto=true,ahora=0,lenta={hasta:0,texto:''},efectos=[];
const IMPORTANTES=new Set(['puesta','eclosion','nacimiento','muerte','ida','letargo','agua','perdida','culebra','fallo','adulto','invierno','llegada']);
const MARCA={puesta:'○',nacimiento:'●',muerte:'×',agua:'≈',letargo:'z',ida:'→',culebra:'∿',perdida:'·',adulto:'▲',invierno:'✱',llegada:'←'};
const INICIO_MES=[0,31,59,90,120,151,181,212,243,273,304,334];
const colDia={},NOCHE={paper:'#222a3d',ground:'#151b2c','water':'#1c3c58',ink:'#ebe8dc','ink-2':'#9aa3b5',hair:'#2f3850',soft:'#2a334a',glow:'#ffbe2e'};
function colores(){const s=getComputedStyle(document.documentElement);for(const k in NOCHE)colDia[k]=s.getPropertyValue('--'+k).trim()}
function rgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
function aHex(c){if(c[0]==='#')return c;const n=c.match(/\d+/g).map(Number);return '#'+n.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('')}
function mezcla(a,b,t){const x=rgb(a),y=rgb(b);return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(',')+')'}
function oscuridad(){const f=fecha(M.t),h=f.hora+((INICIO+M.t)%60)/60;return h<6||h>=22?1:h<8?(8-h)/2:h>=20?(h-20)/2:0}
function ajustar(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1,w=Math.max(1,Math.round(r.width*d));if(cv.width!==w){cv.width=w;cv.height=Math.round(w*ALTO/ANCHO)}escala=cv.width/ANCHO}
function hr(n){let h=Math.imul(n+11,2654435761)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;return((h^(h>>>13))>>>0)/4294967296}
function dibRana(g,r){const seca=Math.min(1,r.perdida/EP.letal),muerta=r.estado==='muerta';
  g.strokeStyle=muerta?col['ink-2']:col.ink;g.lineWidth=1.300;g.lineJoin='round';g.lineCap='round';
  g.beginPath();g.moveTo(-5,-5);g.lineTo(-11,-9);g.lineTo(-6,-12);g.moveTo(-5,5);g.lineTo(-11,9);g.lineTo(-6,12);g.stroke();
  g.fillStyle=col.ground;g.beginPath();g.ellipse(0,0,8.500,6.800,0,0,7);g.fill();
  if(!muerta){g.save();g.globalAlpha=1-seca;g.fillStyle=col.water;g.beginPath();g.ellipse(0,0,8.500,6.800,0,0,7);g.fill();g.restore()}
  g.beginPath();g.ellipse(0,0,8.500,6.800,0,0,7);g.stroke();
  for(const s of [-1,1]){g.fillStyle=col.ground;g.beginPath();g.arc(5.800,s*3.800,2.700,0,7);g.fill();g.stroke();
    if(muerta||r.estado==='aletargada'){g.beginPath();g.moveTo(4.600,s*3.800-1.200);g.lineTo(7,s*3.800+1.200);if(muerta){g.moveTo(7,s*3.800-1.200);g.lineTo(4.600,s*3.800+1.200)}g.stroke()}
    else{g.fillStyle=col.ink;g.beginPath();g.arc(6.600,s*3.800,1,0,7);g.fill()}}}
function etiqueta(g,x,y,texto,hot){g.font='11px "Martian Mono", ui-monospace, monospace';const w=g.measureText(texto).width+12;x=Math.max(4,Math.min(ANCHO-w-4,x-w/2));y=Math.max(4,Math.min(ALTO-24,y));
  g.fillStyle=hot?col.glow:col.paper;g.strokeStyle=col.ink;g.lineWidth=1;g.setLineDash([]);g.fillRect(x,y,w,20);g.strokeRect(x+.5,y+.5,w-1,19);g.fillStyle=hot?'#1a1a18':col.ink;g.fillText(texto,x+6,y+14)}
function dibCosa(g,e){g.lineWidth=1.500;g.strokeStyle=col.ink;g.setLineDash([]);
  if(e.tipo==='agua'){g.fillStyle=col.water;g.beginPath();g.arc(e.x,e.y,e.r,0,7);g.fill();g.stroke();g.strokeStyle=col['ink-2'];g.lineWidth=1.200;
    for(let k=0;k<4;k++){const x=e.x+(hr(e.semilla+k)-.5)*e.r*1.100,y=e.y+(hr(e.semilla+k+9)-.5)*e.r*1.100;g.beginPath();g.moveTo(x-12,y);g.quadraticCurveTo(x-6,y-5,x,y);g.quadraticCurveTo(x+6,y+5,x+12,y);g.stroke()}}
  else if(e.tipo==='plantas'){g.strokeStyle=col.hair;g.setLineDash([3,6]);g.beginPath();g.arc(e.x,e.y,e.r,0,7);g.stroke();g.setLineDash([]);g.strokeStyle=col.ink;g.lineWidth=1.400;
    for(let k=0;k<9;k++){const a=k*2.399,rr=e.r*0.82*Math.sqrt((k+0.5)/9),x=e.x+Math.cos(a)*rr,y=e.y+Math.sin(a)*rr+8,h=12+hr(e.semilla+k)*8;
      g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h);g.moveTo(x,y-h*0.45);g.quadraticCurveTo(x-8,y-h*0.5,x-8,y-h*0.95);g.quadraticCurveTo(x-1,y-h*0.85,x,y-h*0.45);g.moveTo(x,y-h*0.6);g.quadraticCurveTo(x+8,y-h*0.65,x+8,y-h*1.100);g.quadraticCurveTo(x+1,y-h,x,y-h*0.6);g.stroke()}}
  else if(e.tipo==='lecho'){g.strokeStyle=col['ink-2'];g.setLineDash([5,5]);g.beginPath();g.arc(e.x,e.y,e.r,0,7);g.stroke();g.setLineDash([]);g.lineWidth=1;
    for(let k=0;k<7;k++){const a=hr(e.semilla+k)*6.283,rr=e.r*0.7*hr(e.semilla+k+20),x=e.x+Math.cos(a)*rr,y=e.y+Math.sin(a)*rr;g.beginPath();g.moveTo(x-7,y-3);g.lineTo(x,y+2);g.lineTo(x+6,y-4);g.moveTo(x,y+2);g.lineTo(x+1,y+8);g.stroke()}}
  else{g.fillStyle=col.soft;for(let k=0;k<4;k++){const a=k*1.700+hr(e.semilla)*6,rr=k?e.r*0.48:0,x=e.x+Math.cos(a)*rr,y=e.y+Math.sin(a)*rr,rx=e.r*(0.36+hr(e.semilla+k)*0.2),ry=rx*(0.65+hr(e.semilla+k+5)*0.25);
      g.beginPath();g.ellipse(x,y,rx,ry,hr(e.semilla+k+2)*3,0,7);g.fill();g.stroke()}}
  g.font='10px "Martian Mono", ui-monospace, monospace';g.fillStyle=col['ink-2'];const t=e.tipo==='rocas'?'ROCAS · REFUGIO':e.tipo==='plantas'?'PLANTAS · SOMBRA E INSECTOS':e.tipo==='lecho'?(e.fondo<1?'CHARCA SECA':'ESTANQUE SECO'):M.clima?(e.fondo<1?'CHARCA TEMPORAL · ':'ESTANQUE · ')+Math.round(e.nivel*100)+' %':'AGUA';g.fillText(t,e.x-g.measureText(t).width/2,e.y+e.r+15);
  const hx=e.x+e.r*0.71,hy=e.y-e.r*0.71;g.fillStyle=col.paper;g.strokeStyle=col.ink;g.lineWidth=1.200;g.beginPath();g.arc(hx,hy,11,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(hx-4,hy-4);g.lineTo(hx+4,hy+4);g.moveTo(hx+4,hy-4);g.lineTo(hx-4,hy+4);g.stroke()}
function dibujar(){
  // con el tiempo deprisa no se dibuja el día y la noche: parpadearía
  // (manda la velocidad que tú elegiste, no la cámara lenta: así un momento importante no cambia la luz de golpe)
  const g=ctx,f=fecha(M.t),rapido=vel>=24,deprisa=speed>=24,osc=deprisa?0:oscuridad();for(const k in NOCHE)col[k]=mezcla(colDia[k],NOCHE[k],osc);
  // con frío, el suelo y el agua toman un tono helado
  const helado=M.clima?Math.max(0,Math.min(1,(12-M.temperatura)/6)):0;if(helado>0){col.ground=mezcla(aHex(col.ground),'#9fb8cc',helado*0.3);col.water=mezcla(aHex(col.water),'#b9cfdf',helado*0.5)}
  g.setTransform(escala,0,0,escala,0,0);g.fillStyle=col.ground;g.fillRect(0,0,ANCHO,ALTO);
  // de noche: estrellas
  if(osc>0){g.fillStyle='#f3efdc';for(let k=0;k<70;k++){g.globalAlpha=osc*(0.35+0.65*hr(k+40))*(0.75+0.25*Math.sin(M.t*0.02+k));const s=hr(k+90)<0.2?1.800:1;g.fillRect(hr(k)*ANCHO,hr(k+200)*ALTO,s,s)}g.globalAlpha=1}
  for(const e of M.cosas)dibCosa(g,e);
  if(!M.cosas.some(e=>e.tipo==='agua')){g.font='15px "Instrument Sans", system-ui, sans-serif';g.fillStyle=col['ink-2'];g.fillText('No hay agua en este lugar.',20,30)}
  // insectos: lo que comen las ranas (más tenues cuando el tiempo corre)
  g.strokeStyle=col.ink;g.fillStyle=col.ink;g.lineWidth=0.9;g.globalAlpha=rapido?0.35:1;for(const i of M.insectos){const a=i.rumbo;g.beginPath();g.arc(i.x,i.y,1.800,0,7);g.fill();g.beginPath();g.moveTo(i.x,i.y);g.lineTo(i.x-Math.cos(a-0.9)*5,i.y-Math.sin(a-0.9)*5);g.moveTo(i.x,i.y);g.lineTo(i.x-Math.cos(a+0.9)*5,i.y-Math.sin(a+0.9)*5);g.stroke()}
  g.globalAlpha=1;
  // puestas: huevos o renacuajos dentro de su estanque
  for(const p of M.puestas){const e=p.charca;g.strokeStyle=col.ink;g.fillStyle=col.ink;g.lineWidth=1;
    if(p.fase==='huevos'){for(let k=0;k<16;k++){const a=k*2.399,rr=4+Math.sqrt(k)*5;g.beginPath();g.arc(e.x-e.r*0.4+Math.cos(a)*rr,e.y+e.r*0.35+Math.sin(a)*rr,2.200,0,7);g.stroke()}}
    else{const E=p.especie.p,q=Math.max(0,Math.min(1,(f.diaAbs-p.dia-E.eclosion)/E.larva)),cuantos=Math.round(16-11*q),gordo=1.800+2.200*q;
      // los renacuajos crecen, les salen patas al final, y cada vez quedan menos
      for(let k=0;k<cuantos;k++){const a=k*0.52+M.t*0.0025*(k%2?1:-1)+hr(k)*6,rr=e.r*(0.25+hr(k+3)*0.55),x=e.x+Math.cos(a)*rr,y=e.y+Math.sin(a)*rr,cx=Math.cos(a+1.6),cy=Math.sin(a+1.6);
        g.beginPath();g.arc(x,y,gordo,0,7);g.fill();g.beginPath();g.moveTo(x,y);g.lineTo(x-cx*(6+4*q),y-cy*(6+4*q));g.stroke();
        if(q>0.66){g.beginPath();g.moveTo(x-cy*gordo,y+cx*gordo);g.lineTo(x-cy*(gordo+4)-cx*3,y+cx*(gordo+4)-cy*3);g.moveTo(x+cy*gordo,y-cx*gordo);g.lineTo(x+cy*(gordo+4)-cx*3,y-cx*(gordo+4)-cy*3);g.stroke()}}}}
  // posición dibujada: con el tiempo deprisa se suaviza, para que se deslicen en vez de dar tirones
  for(const r of M.ranas){if(r.dx==null){r.dx=r.x;r.dy=r.y}const s=rapido?0.16:1;r.dx+=(r.x-r.dx)*s;r.dy+=(r.y-r.dy)*s}
  // hilos: una línea por cada cosa que tira de la rana, más gruesa cuanto más peso
  if(!rapido)for(const r of M.ranas)if(r.estado==='activa')for(const h of r.tira){g.strokeStyle=col.glow;g.lineWidth=Math.max(0.6,Math.min(5,h[2]*1.600));g.setLineDash([2,6]);g.beginPath();g.moveTo(r.dx,r.dy);g.lineTo(h[0],h[1]);g.stroke();g.setLineDash([])}
  for(const r of M.ranas){const k=(r.madura?1.450:0.5+0.95*Math.min(1,edad(M,r)/EP.madurez));g.save();g.translate(r.dx,r.dy);g.rotate(r.ang);g.scale(k,k);if(r.estado==='muerta')g.globalAlpha=Math.max(0.15,1-(M.t-r.muertaEn)/(4*MIN_DIA));dibRana(g,r);g.restore();
    if(r.estado==='aletargada'||r.estado==='invernando'||M.t<r.escondidaHasta){g.strokeStyle=col.ink;g.setLineDash([3,4]);g.lineWidth=1;g.beginPath();g.arc(r.dx,r.dy,18,0,7);g.stroke();g.setLineDash([])}
    if(r===elegida){g.strokeStyle=col.glow;g.lineWidth=2;g.beginPath();g.arc(r.dx,r.dy,24,0,7);g.stroke()}
    if(M.ranas.length<=8||r===elegida)etiqueta(g,r.dx,r.dy+(r.madura?16:11),r.nombre+(r.estado==='aletargada'?' · zzz':r.estado==='invernando'?' · hiberna':r.estado==='muerta'?' · †':M.t<r.escondidaHasta?' · escondida':!r.madura?' · cría':''),false)}
  // la culebra: un cuerpo que ondula y una cabeza
  for(const c of M.depredadores){if(c.dx==null){c.dx=c.x;c.dy=c.y}const s=rapido?0.16:1;c.dx+=(c.x-c.dx)*s;c.dy+=(c.y-c.dy)*s;
    const mov=Math.hypot(c.vx,c.vy);g.save();g.translate(c.dx,c.dy);g.rotate(c.ang);g.strokeStyle=col.ink;g.lineCap='round';g.lineJoin='round';g.lineWidth=4.500;g.beginPath();
    for(let k=0;k<=24;k++){const x=-k*2.400,y=Math.sin(k*0.55+M.t*0.25*Math.min(1,mov*2))*4.500*(k/24+0.25);if(k)g.lineTo(x,y);else g.moveTo(x,y)}g.stroke();
    g.fillStyle=col.ink;g.beginPath();g.ellipse(3,0,5.500,3.600,0,0,7);g.fill();g.fillStyle=col.ground;g.beginPath();g.arc(4.500,-1.600,0.9,0,7);g.arc(4.500,1.600,0.9,0,7);g.fill();g.restore();
    if(c.objetivo&&!rapido){g.strokeStyle=col.ink;g.lineWidth=1.500;g.setLineDash([2,4]);g.beginPath();g.moveTo(c.dx,c.dy);g.lineTo(c.objetivo.dx??c.objetivo.x,c.objetivo.dy??c.objetivo.y);g.stroke();g.setLineDash([])}
    etiqueta(g,c.dx,c.dy+12,'Culebra · '+c.hace,false)}
  // lo que acaba de pasar se queda marcado un rato en tiempo real, vaya el mundo a la velocidad que vaya
  efectos=efectos.filter(e=>e.hasta>ahora);
  for(const e of efectos){const q=1-(e.hasta-ahora)/e.dura;g.strokeStyle=col.glow;g.setLineDash([]);
    if(e.tipo==='bocado'){g.lineWidth=1.600;g.globalAlpha=1-q;for(let k=0;k<6;k++){const a=k*1.047,r1=14+q*10,r2=r1+6;g.beginPath();g.moveTo(e.x+Math.cos(a)*r1,e.y+Math.sin(a)*r1);g.lineTo(e.x+Math.cos(a)*r2,e.y+Math.sin(a)*r2);g.stroke()}g.globalAlpha=1}
    else if(e.x!=null){g.lineWidth=2.500;g.globalAlpha=Math.min(1,(1-q)*2);g.beginPath();g.arc(e.x,e.y,34+Math.sin(ahora/180)*6,0,7);g.stroke();g.lineWidth=1;g.beginPath();g.arc(e.x,e.y,48+Math.sin(ahora/180)*6,0,7);g.stroke();g.globalAlpha=1}}
  // lluvia: rayas finas que caen en diagonal
  if(!deprisa&&llueve(M)){g.strokeStyle=col['ink-2'];g.lineWidth=1;g.globalAlpha=0.55;g.beginPath();for(let k=0;k<110;k++){const x=(hr(k)*ANCHO+M.t*3+cuadro*2)%ANCHO,y=(hr(k+300)*ALTO+cuadro*9+k*7)%ALTO;g.moveTo(x,y);g.lineTo(x-4,y+11)}g.stroke();g.globalAlpha=1}
  // la regla del mapa: cuánto son 10 metros
  {const largo=aUnidades(10),x=ANCHO-18-largo,y=ALTO-16;g.strokeStyle=col['ink-2'];g.fillStyle=col['ink-2'];g.lineWidth=1.200;g.setLineDash([]);g.beginPath();g.moveTo(x,y-4);g.lineTo(x,y);g.lineTo(x+largo,y);g.lineTo(x+largo,y-4);g.stroke();g.font='10px "Martian Mono", ui-monospace, monospace';g.fillText('10 m',x+largo/2-12,y-6)}
  if(deprisa)return;
  // el sol o la luna cruzan por arriba: así se ve pasar el día
  const h=f.hora+((INICIO+M.t)%60)/60,dia=h>=7&&h<21,pr=dia?(h-7)/14:((h-21+24)%24)/10,ax=50+pr*(ANCHO-100),ay=58-Math.sin(pr*3.1416)*30;
  if(dia){g.strokeStyle=col.glow;g.fillStyle=col.glow;g.lineWidth=1.600;g.globalAlpha=0.9;g.beginPath();g.arc(ax,ay,9,0,7);g.fill();for(let k=0;k<8;k++){const a=k*0.785;g.beginPath();g.moveTo(ax+Math.cos(a)*13,ay+Math.sin(a)*13);g.lineTo(ax+Math.cos(a)*18,ay+Math.sin(a)*18);g.stroke()}g.globalAlpha=1}
  else{g.fillStyle='#f3efdc';g.beginPath();g.arc(ax,ay,12,0,7);g.fill();g.fillStyle=col.ground;g.beginPath();g.arc(ax+6,ay-3,11,0,7);g.fill()}
}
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
  if(cuadro++%30===0)colores();ajustar();dibujar();if(cuadro%6===0)lado();requestAnimationFrame(frame)}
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
function estrenar(m,texto){M=m;elegida=null;efectos=[];lenta.hasta=0;ultimoGuardado=M.t;aviso(texto)}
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

colores();M=crearMundo(((Math.random()*9000)|0)+1000);montar();
setSpeed(0);recuperar();
window.__M=()=>M;window.__tic=n=>{for(let k=0;k<n;k++)tic(M)};
last=performance.now();requestAnimationFrame(frame);
