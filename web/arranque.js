// El arranque: va al final, cuando todo lo demás ya está definido.
// Crea un mundo, monta las tablas, busca si había uno guardado y pone el reloj en marcha.
M=crearMundo(((Math.random()*9000)|0)+1000);montar();
setSpeed(0);recuperar();
window.__M=()=>M;window.__tic=n=>{for(let k=0;k<n;k++)tic(M)};
last=performance.now();requestAnimationFrame(frame);
