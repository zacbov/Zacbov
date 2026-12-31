// =====================================================================
//  VOLANT DU TÉLÉPHONE (même code dans la manette et dans le jeu mobile)
// =====================================================================
const VOLANT={
  // Angle (degrés) à partir duquel on braque à fond, pour chaque sensibilité. Plus petit = plus vif
  angles:{douce:44, normale:32, vive:22},
  // Zone neutre autour du centre (degrés). 0 = tout droit difficile à tenir, 2 = conseillé, 5 = mou au centre
  neutre:2,
  // Progressivité. 1 = proportionnel, 1.25 = conseillé (précis au centre), 2 = très doux au centre
  courbe:1.25,
  // Lissage du capteur quand la main ne bouge presque pas (0.1 à 1). Petit = plus stable, grand = plus nerveux
  lissage:.35,
  // Vitesse de braquage des flèches tactiles, sans capteur. 4 = doux, 7 = conseillé, 12 = sec
  fleches:7
};
const Volant={angle:0,brut:0,centre:0,val:0,capteur:false,fl:0,sens:"normale",flip:null};
try{ Volant.sens=localStorage.getItem("pk_sens")||"normale"; }catch(e){} if(!VOLANT.angles[Volant.sens]) Volant.sens="normale";
// Inclinaison du côté droit de l'écran sous l'horizontale. Calculée avec la pesanteur : valable quelle que soit la façon de tenir le téléphone
function capterVolant(e,quart=0){ if(e.beta==null||e.gamma==null) return; const R=Math.PI/180,b=e.beta*R,g=e.gamma*R; const hx=-Math.cos(b)*Math.sin(g), hy=Math.sin(b);      // direction du haut, vue par le téléphone
  const t=((screen.orientation&&screen.orientation.angle!=null?screen.orientation.angle:(window.orientation||0))+quart)*R; const dr=hx*Math.cos(t)-hy*Math.sin(t);
  Volant.brut=-Math.asin(Math.max(-1,Math.min(1,dr)))/R; Volant.capteur=true; Volant.t=performance.now();
  if(quart&&Volant.flip&&Math.abs(hx)>.55&&(hx>0?90:-90)!==quart) Volant.flip(hx>0?90:-90); }                                    // téléphone retourné : l'image suit
function recentrerVolant(){ Volant.centre=Volant.brut; }
// à appeler à chaque image : renvoie le braquage entre -1 (gauche) et 1 (droite)
function lireVolant(dt,flechesSeules){
  if(!Volant.capteur||flechesSeules){ const v=VOLANT.fleches*(Volant.fl?1:1.6)*dt; Volant.val+=Math.max(-v,Math.min(v,Volant.fl-Volant.val)); Volant.angle=Volant.val*40; return Volant.val; }
  const a=Volant.brut-Volant.centre, d=a-Volant.angle, k=Math.min(1,VOLANT.lissage+Math.abs(d)*.09); Volant.angle+=d*(1-Math.pow(1-k,dt*60));
  const m=Math.abs(Volant.angle), n=Math.min(1,Math.max(0,m-VOLANT.neutre)/(VOLANT.angles[Volant.sens]-VOLANT.neutre)); return Volant.val=Math.sign(Volant.angle)*Math.pow(n,VOLANT.courbe); }
// iPhone et iPad demandent une autorisation, donnée seulement pendant un appui sur un bouton. Renvoie true si le capteur répond
async function ouvrirCapteurs(quart){ try{ if(typeof DeviceOrientationEvent==="undefined") return false; if(DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); }catch(e){}      // refusé : aucun événement n'arrivera, on passera aux flèches
  if(!Volant.ouvert){ Volant.ouvert=true; addEventListener("deviceorientation",e=>capterVolant(e,quart())); }
  for(let i=0;i<12&&!Volant.capteur;i++) await new Promise(r=>setTimeout(r,100)); return Volant.capteur; }
// plein écran, paysage et écran allumé quand le téléphone le permet (l'iPhone ne propose pas le plein écran d'une page)
let _veille=null; async function garderEcran(){ try{ _veille=await navigator.wakeLock.request("screen"); }catch(e){} }
document.addEventListener("visibilitychange",()=>{ if(_veille&&!document.hidden) garderEcran(); });
async function pleinEcran(){ try{ const d=document.documentElement; if(!document.fullscreenElement) await (d.requestFullscreen||d.webkitRequestFullscreen).call(d); await screen.orientation.lock("landscape"); }catch(e){} garderEcran(); }
// zone tactile maintenue : reste active tant que le doigt est posé, même s'il glisse un peu
function tenir(el,f){ const p=new Set(), maj=()=>{ const v=p.size?1:0; el.classList.toggle("on",!!v); f(v); }; el.addEventListener("pointerdown",e=>{ e.preventDefault(); try{el.setPointerCapture(e.pointerId);}catch(x){} p.add(e.pointerId); maj(); }); for(const t of ["pointerup","pointercancel","lostpointercapture"]) el.addEventListener(t,e=>{ if(p.delete(e.pointerId)) maj(); }); el.addEventListener("contextmenu",e=>e.preventDefault()); addEventListener("blur",()=>{ if(p.size){p.clear();maj();} }); }
const MOTIFS={boost:[30,20,60],hit:[120],shield:[20,30,20],drop:[40],fire:[25,15,25],pickup:[35],wall:[18],damage:[90,40,90]};
let _vib=0; function vibrer(k){ const n=performance.now(); if(n-_vib<180) return; _vib=n; try{ navigator.vibrate&&navigator.vibrate(MOTIFS[k]||[30]); }catch(e){} }
// clé de ce téléphone pour la durée de l'onglet : permet au relais (version du 24 décembre) de rendre sa place à un joueur dont la connexion a coupé
let _cleTel=""; function clePerso(){ if(!_cleTel){ try{ _cleTel=sessionStorage.getItem("pk_cleTel")||""; }catch(e){} if(!_cleTel){ _cleTel=Math.random().toString(36).slice(2,12); try{ sessionStorage.setItem("pk_cleTel",_cleTel); }catch(e){} } } return _cleTel; }
