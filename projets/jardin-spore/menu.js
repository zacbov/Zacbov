import * as THREE from 'three/webgpu';
import { FICHES } from './fiches.js';

// Menu à deux niveaux : 1) les carrés du jardin (et zones), 2) les plantes de ce carré. Un clic sur une plante envoie la
// caméra vers elle (vol de 1,4 s, interrompu dès que tu touches aux commandes) et affiche sa fiche.
export function createMenu({zones,where,camera,controls,onFly}){
  const $=id=>document.getElementById(id),panel=$('menu'),list=$('menu-list'),title=$('menu-title'),back=$('menu-back'),fiche=$('fiche'),toggle=$('menu-toggle');
  let fly=null;
  controls.addEventListener('start',()=>{fly=null});
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function flyTo(target,pos){onFly&&onFly();fly={t:0,fp:camera.position.clone(),ft:controls.target.clone(),tp:pos,tt:target}}
  const btn=(txt,cls,fn,sub)=>{const b=document.createElement('button');b.className=cls;b.innerHTML=txt+(sub?'<small>'+sub+'</small>':'');b.onclick=fn;list.appendChild(b);return b};
  function showZones(){title.textContent='Carrés du jardin';back.hidden=true;list.innerHTML='';fiche.innerHTML='';
    zones.forEach(z=>btn(z.label,'chip',()=>showZone(z),z.plants.length+(z.plants.length>1?' espèces':' espèce')))}
  function showZone(z){title.textContent=z.label;back.hidden=false;list.innerHTML='';fiche.innerHTML='';
    btn('Voir tout le carré','chip all',()=>flyTo(z.center.clone().setY(1.2),z.center.clone().add(new THREE.Vector3(0,Math.max(7,z.size*.7),Math.max(13,z.size*1.1)))));
    z.plants.forEach(id=>{const f=FICHES[id]||{nom:id};btn(f.nom,'chip',()=>focus(id),f.latin||'')})}
  function focus(id){const arr=where[id];if(!arr||!arr.length)return;
    let best=arr[0],bd=1e9;for(const a of arr){const d=a.pos.distanceTo(camera.position);if(d<bd){bd=d;best=a}}
    const h=Math.max(1.2,best.h),dist=Math.min(18,Math.max(6,h*1.7+3));
    flyTo(best.pos.clone().add(new THREE.Vector3(0,h*.5,0)),best.pos.clone().add(new THREE.Vector3(dist*.35,h*.6+2,dist)));
    const f=FICHES[id];if(f)fiche.innerHTML='<b>'+f.nom+'</b><i>'+f.latin+'</i>'+(f.famille?'<span>'+f.famille+(f.molecule?' · '+f.molecule:'')+'</span>':'')+(f.proprietes?'<p>'+f.proprietes+'</p>':'')+(f.usage?'<p>'+f.usage+'</p>':'')}
  back.onclick=showZones;toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-pressed',String(!panel.hidden))};
  showZones();
  return{update(dt){if(!fly)return;fly.t=Math.min(1,fly.t+dt/1.4);const k=ease(fly.t);camera.position.lerpVectors(fly.fp,fly.tp,k);controls.target.lerpVectors(fly.ft,fly.tt,k);if(fly.t>=1)fly=null}};
}
