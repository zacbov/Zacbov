// BOUCLE — chargement par étapes, puis une image à la fois.
let _der = 0, _T = 0; const _pf = { t: 0, n: 0, ms: 0 };
function avance(dt) {
  _T += dt; majTaches(dt); SON.maj(dt); VILLE.maj(dt, _T, V.heure); majPieces(); majCamera(dt, _T); UI.maj(dt);
  FX.fondu = Math.min(1, FX.fondu + dt * 0.9); if (!(window.JEUX && JEUX.muet)) image(_T);
}
function boucle(now) {
  requestAnimationFrame(boucle); const dt = Math.min(0.1, (now - _der) / 1000); _der = now; if (dt <= 0) return;
  const t0 = performance.now(); avance(dt); adapterQualite(now); _pf.n++; _pf.ms += performance.now() - t0;
  if (now - _pf.t > 500) { if (!$("perf").hidden) $("perf").textContent = `${Math.round((_pf.n * 1000) / (now - _pf.t))} images/s · ${(_pf.ms / _pf.n).toFixed(1)} ms · qualité ${NIVEAUX[niveau].nom}\n${renderer.info.render.calls} appels · ${Math.round(renderer.info.render.triangles / 1e3)} k triangles`; _pf.t = now; _pf.n = _pf.ms = 0; }
}
{
  const barre = document.querySelector(".gel i"), pause = () => new Promise((r) => setTimeout(r, 16)), etape = async (k) => { barre.style.width = k + "%"; await pause(); };
  await etape(20); saison(); await etape(40); heure(0.36); scene.userData.reflets();
  const ids = [...Object.keys(CARTES), ...MONUMENTS.map((m) => m.id)]; for (let i = 0; i < ids.length; i += 8) { photographier(ids.slice(i, i + 8)); await etape(45 + (i / ids.length) * 45); }
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  menu(); Object.assign(CAM, { x: CAM.but.x, z: CAM.but.z, d: CAM.but.d * 1.25, e: CAM.but.e + 0.18, a: CAM.but.a - 0.3 }); avance(0.016); await etape(100);
  $("charge").classList.add("fini"); setTimeout(() => $("charge").remove(), 800);
  if (location.hash === "#test") VILLE.saison = () => Object.keys(SAISONS).find((k) => SAISONS[k] === SAISON), window.JEUX = { P, V, vig: VIGNETTES, JEU, IA, CAM, VILLE, REGLAGES, PREF, TACHES, UI, RESEAU, CARTES, MONUMENTS, SAISONS, FX, renderer, avance, commencer, executer, agir, menu, saison, cadrer, peutAgir, set niveau(v) { niveau = v; REGLAGES.qualite = "x"; }, get niveau() { return niveau; } };
  if (!location.hash.includes("test") || location.search.includes("vif")) requestAnimationFrame((n) => { _der = n; boucle(n); });
}
