/* Entrées : manche tactile flottant, clavier, manette. Le vecteur est tourné
   dans le repère du monde, puisque la caméra regarde en diagonale. */
import {YAW} from './config.js';
export const INPUT={mx:0,my:0,sx:0,sy:0,id:null,ox:0,oy:0,pad:false};
const C=Math.cos(YAW),S=Math.sin(YAW);
function set(x,y){ INPUT.sx=x; INPUT.sy=y; INPUT.mx=x*C+y*S; INPUT.my=-x*S+y*C; }
const KEY={};
export function initInput(H){
  const stage=document.getElementById('stage'), st=document.getElementById('stick'), kn=st.querySelector('.sknob');
  stage.addEventListener('pointerdown',e=>{
    if(!H.active()||INPUT.id!==null) return;
    INPUT.id=e.pointerId; INPUT.ox=e.clientX; INPUT.oy=e.clientY;
    st.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'; st.style.opacity=1; kn.style.transform='';
    try{ stage.setPointerCapture(e.pointerId); }catch(_){} });
  stage.addEventListener('pointermove',e=>{ if(INPUT.id!==e.pointerId) return;
    const dx=e.clientX-INPUT.ox,dy=e.clientY-INPUT.oy,d=Math.hypot(dx,dy),k=d>46?46/d:1;
    kn.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
    const n=Math.min(1,d/38); if(d>4) set(dx/d*n,dy/d*n); else set(0,0); });
  const up=e=>{ if(INPUT.id!==e.pointerId) return; INPUT.id=null; set(0,0); st.style.opacity=0; };
  stage.addEventListener('pointerup',up); stage.addEventListener('pointercancel',up);
  const vec=()=>{ if(INPUT.id!==null) return; let x=0,y=0;
    if(KEY.ArrowLeft||KEY.KeyA)x--; if(KEY.ArrowRight||KEY.KeyD)x++; if(KEY.ArrowUp||KEY.KeyW)y--; if(KEY.ArrowDown||KEY.KeyS)y++;
    const m=Math.hypot(x,y)||1; set(x/m,y/m); };
  /* e.code désigne la position physique : ZQSD en AZERTY et WASD en QWERTY marchent tous deux */
  addEventListener('keydown',e=>{ if(e.target&&e.target.tagName==='INPUT') return;
    const first=!KEY[e.code]; KEY[e.code]=1; vec(); if(!first) return;
    const m=/^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if(m) H.cast(+m[1]-1); else if(e.code==='Space'||e.code==='ShiftLeft'){ e.preventDefault(); H.dodge(); }
    else if(e.code==='KeyI'||e.code==='Tab'){ e.preventDefault(); H.bag(); } else if(e.code==='KeyE') H.down(); else if(e.code==='Escape') H.menu(); });
  addEventListener('keyup',e=>{ KEY[e.code]=0; vec(); });
  addEventListener('blur',()=>{ for(const k in KEY) KEY[k]=0; vec(); });
  INPUT._H=H;
}
/* Une page hôte (aperçu, iframe) peut interdire la manette : getGamepads lève alors une erreur à chaque appel. On renonce une fois pour toutes. */
let padOk=typeof navigator.getGamepads==='function';
function manette(){ if(!padOk) return null; try{ return Array.from(navigator.getGamepads()||[]).find(Boolean)||null; }catch(e){ padOk=false; return null; } }
let prev=[], foc=-1;
export function pollPad(){
  const p=manette(); if(!p) return;
  const H=INPUT._H, b=p.buttons.map(x=>x.pressed), hit=i=>b[i]&&!prev[i];
  let x=p.axes[0]||0,y=p.axes[1]||0; const d=Math.hypot(x,y);
  if(d>.14){ const n=Math.min(1,(d-.14)/.8); set(x/d*n,y/d*n); INPUT.pad=true; } else if(INPUT.pad){ set(0,0); INPUT.pad=false; }
  const menu=[...document.querySelectorAll('#title:not(.off) [data-nav],#over.on [data-nav],#modal.on [data-nav],#modal.on .it,#modal.on .close,#modal.on .btn,#inv.on .hit,#inv.on .close')].filter(e=>e.offsetParent);
  if(menu.length&&!H.active()){ const m=(hit(13)||hit(15)?1:0)-(hit(12)||hit(14)?1:0);
    if(m){ foc=(foc+m+menu.length)%menu.length; menu.forEach((e,i)=>e.classList.toggle('foc',i===foc)); menu[foc].scrollIntoView({block:'nearest'}); }
    if(hit(0)&&menu[foc]) menu[foc].click(); if(hit(1)) H.menu(); }
  else { foc=-1; if(hit(0)||hit(1)) (hit(0)&&H.onStair())?H.down():H.dodge();
    if(hit(2))H.cast(0); if(hit(3))H.cast(1); if(hit(5))H.cast(2); if(hit(7))H.cast(3); if(hit(4))H.cast(4); if(hit(8))H.bag(); if(hit(9))H.menu(); }
  prev=b;
}
