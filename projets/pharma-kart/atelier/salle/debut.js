// ================= MANIÈRE DE JOUER =================
// L'adresse de la page décide du rôle :
//   game.html                 → hôte : cet écran fait la course et la partage
//   game.html?join=ABC123     → invité : le même jeu, avec sa propre vue, dans la salle d'un autre
//   &mobile=1 ou &mobile=0    → force ou interdit la version téléphone (choisie automatiquement sinon)
const EN_LIGNE=!window.__DEMO;
const INVITE=EN_LIGNE&&!!params.get("join");
const MOBILE=params.get("mobile")?params.get("mobile")==="1":(matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<=820);
let MOI=0;                                            // place occupée par le joueur de cet écran (0 à 3)
if(INVITE) ROOM=params.get("join").toUpperCase().replace(/[^A-Z0-9]/g,"");
else if(!ROOM) try{ ROOM=sessionStorage.getItem("pk_salle")||""; }catch(e){}   // la salle survit à « Rejouer » et au changement de circuit
document.documentElement.classList.toggle("mob",MOBILE); document.documentElement.classList.toggle("invite",INVITE);
// Sur téléphone tenu droit (ou rotation verrouillée), toute la page est tournée d'un quart de tour : on joue toujours à l'horizontale
let QUART=0;                                          // 0, 90 ou -90 degrés
function dims(){ return QUART?[innerHeight,innerWidth]:[innerWidth,innerHeight]; }
function tourner(sens){ if(!MOBILE) return; const portrait=innerHeight>innerWidth, q=portrait?(sens||QUART||90):0; QUART=q; const s=document.body.style; if(!q){ s.cssText=""; return; }
  s.position="fixed"; s.left=s.top="0"; s.width=innerHeight+"px"; s.height=innerWidth+"px"; s.transformOrigin="0 0"; s.transform=q>0?`translateX(${innerWidth}px) rotate(90deg)`:`translateY(${innerHeight}px) rotate(-90deg)`; }
if(MOBILE){ tourner(); addEventListener("resize",()=>tourner()); }
