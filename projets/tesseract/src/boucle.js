// BOUCLE — calcul à pas fixe, dessin à la cadence de l'écran, positions interpolées.
let _der = performance.now(),
  _acc = 0,
  _T = 0;
const _pf = { t: 0, n: 0, ms: 0 };
function avance(dt) {
  // dt : temps réel écoulé, en secondes
  _T += dt;
  regard();
  lireEntrees();
  if (G.mode === "jeu") {
    if (CAM.arret > 0) CAM.arret -= dt;
    else {
      _acc += dt;
      let n = 0;
      while (_acc >= REGLAGES.pas && n < REGLAGES.pasMax && G.mode === "jeu") {
        pas(REGLAGES.pas, ENT.x, ENT.y, CAM.cap);
        _acc -= REGLAGES.pas;
        n++;
      }
      if (n === REGLAGES.pasMax) _acc = 0;
    }
  } // arrêt sur impact : quelques millisecondes
  else if (G.mode === "titre") CAM.cap += dt * 0.15;
  reagir();
  if (G.mode === "fin" && $("ecran").hidden) {
    if (document.exitPointerLock) document.exitPointerLock();
    ecran("Fin", "", "Rejouer");
  }
  hud();
  dessiner(G.mode === "jeu" ? _acc / REGLAGES.pas : 1, G.mode === "pause" ? 0 : dt, _T);
  image(_T);
}
function boucle(now) {
  requestAnimationFrame(boucle);
  const dt = Math.min(0.1, (now - _der) / 1000);
  _der = now;
  if (dt <= 0) return;
  const t0 = performance.now();
  avance(dt);
  adapterQualite(now);
  _pf.n++;
  _pf.ms += performance.now() - t0;
  if (now - _pf.t > 500) {
    if (!$("perf").hidden)
      $("perf").textContent =
        `${Math.round((_pf.n * 1000) / (now - _pf.t))} images/s · ${(_pf.ms / _pf.n).toFixed(1)} ms de calcul · qualité ${NIVEAUX[niveau].nom}\n${renderer.info.render.calls} appels · ${(renderer.info.render.triangles / 1e3).toFixed(0)} k triangles · ${ECLATS.n} particules`;
    _pf.t = now;
    _pf.n = _pf.ms = 0;
  }
}
cibles();
if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
dessiner(1, 0, 0); // matières compilées avant la première image
if (location.hash === "#test") window.JEU = { pas, CAM, G, SALLES, nouvellePartie, avance, viser, agir, lancerBotte, carnet };
else requestAnimationFrame(boucle);
