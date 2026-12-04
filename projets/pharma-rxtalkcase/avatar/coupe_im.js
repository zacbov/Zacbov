/* Vaccination intramusculaire — vue en coupe 3D du point d'injection (deltoïde).
   Bloc de tissu à l'échelle (millimètres) : épiderme, derme, hypoderme (graisse), fascia, deltoïde, puis selon le tiers choisi
   la bourse sous-deltoïdienne et le tendon (tiers supérieur), l'humérus (tiers moyen) ou le nerf radial (tiers inférieur).
   L'étudiant choisit l'aiguille, tend (ou pince) la peau, oriente la seringue et l'enfonce en la faisant glisser, injecte en
   maintenant le piston ; le vaccin se répand selon le tissu atteint. Ensuite : réponse immunitaire en accéléré (schéma simplifié).
   Épaisseur de graisse estimée d'après le sexe et l'IMC (moyennes d'une étude au scanner : 9,6 mm chez l'homme, 15,5 mm chez la femme).
   Règles : CDC (IM adulte, ACIP), Agence de la santé publique du Canada (repères, longueur d'aiguille), Johns Hopkins (SIRVA).
   ouvrirCoupeIM(hote, { zone: 'haut'|'milieu'|'bas', femme, poids, taille, cote }) → Promise<{ ok, geste, msg, erreurs, ... } | null> */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fr = (x, d = 1) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- textures dessinées (motif répété à taille constante en mm) ---------- */
function motif(dess, px = 256) { const c = document.createElement('canvas'); c.width = c.height = px; dess(c.getContext('2d'), px); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const alea = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const TEX = {
  graisse: () => motif((g, n) => { const r = alea(7); g.fillStyle = '#f2d27e'; g.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { const x = r() * n, y = r() * n, a = 22 + r() * 18; for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, a * 0.82, r() * 3, 0, 7); g.fillStyle = '#f9e5a6'; g.fill(); g.strokeStyle = '#d9b45a'; g.lineWidth = 3; g.stroke(); } } }),
  muscle: () => motif((g, n) => { const r = alea(3); g.fillStyle = '#a63c35'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 9) { g.strokeStyle = r() > 0.5 ? '#8a2c27' : '#bd5148'; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(0, y + r() * 3); g.bezierCurveTo(n / 3, y + r() * 6 - 3, 2 * n / 3, y + r() * 6 - 3, n, y + r() * 3); g.stroke(); } for (let i = 0; i < 40; i++) { g.fillStyle = '#6e1714'; g.beginPath(); g.arc(r() * n, r() * n, 1.6, 0, 7); g.fill(); } }),
  derme: () => motif((g, n) => { const r = alea(11); g.fillStyle = '#e4a593'; g.fillRect(0, 0, n, n); g.strokeStyle = '#cf8571'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + r() * 20 - 10, x + 40, y + r() * 10 - 5); g.stroke(); } }),
  epiderme: () => motif((g, n) => { g.fillStyle = '#e9c0a1'; g.fillRect(0, 0, n, n); const r = alea(5); for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? '#dcae8c' : '#f1cfb4'; g.fillRect(r() * n, r() * n, 3, 3); } }),
  os: () => motif((g, n) => { const r = alea(13); g.fillStyle = '#ece3cc'; g.fillRect(0, 0, n, n); g.strokeStyle = '#cdbf9c'; g.lineWidth = 3; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(r() * n, r() * n, 6 + r() * 16, 0, 7); g.stroke(); } }),
  tendon: () => motif((g, n) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, n, n); g.strokeStyle = '#d3cdbf'; g.lineWidth = 2; for (let y = 0; y < n; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(n, y + 2); g.stroke(); } }),
};

/* longueur d'aiguille recommandée (Agence de la santé publique du Canada, deltoïde, peau tendue) */
function aiguillesOK(femme, poids) {
  if (poids < 60) return [16, 25];
  if (femme ? poids <= 90 : poids <= 118) return [25];
  return [38];
}
/* graisse sous-cutanée du deltoïde (mm) : moyenne selon le sexe, corrigée par l'IMC (ordre de grandeur pédagogique) */
function graisseMM(femme, poids, taille) { const imc = poids / Math.pow((taille || (femme ? 165 : 176)) / 100, 2); return clamp((femme ? 15.5 : 9.6) + (femme ? 1.0 : 0.8) * (imc - 25), 4, 34); }

export function ouvrirCoupeIM(hote, o = {}) {
  return new Promise((fini) => {
    const femme = !!o.femme, poids = o.poids || 74, zone = o.zone || 'milieu';
    const OKL = aiguillesOK(femme, poids), F0 = graisseMM(femme, poids, o.taille);
    const MUSCLE = { haut: 13, milieu: 22, bas: 11 }[zone];
    /* ---------- interface ---------- */
    const box = document.createElement('div'); box.className = 'cim';
    box.innerHTML = `<style>
      .cim{position:absolute;inset:0;z-index:7;background:#f4f0e7;display:flex;flex-direction:column;font:14px/1.35 system-ui,sans-serif;color:#1d1b18;pointer-events:auto}
      .cim header{display:flex;align-items:center;gap:.6rem;padding:.45rem .7rem;background:#1d1b18;color:#f4f0e7}
      .cim header b{font-family:Georgia,serif;font-size:1.02rem;font-weight:600}.cim header span{opacity:.75;font-size:.8rem}
      .cim header button{margin-left:auto;background:none;border:1px solid #f4f0e766;color:#f4f0e7;border-radius:3px;padding:.2rem .6rem;cursor:pointer}
      .cim .scene{container-type:inline-size;position:relative;flex:1;min-height:200px}.cim canvas{display:block;width:100%;height:100%;touch-action:none}
      .cim .hud{position:absolute;left:.5rem;top:.5rem;background:#1d1b18e0;color:#e8f3ec;font:12px/1.45 ui-monospace,Menlo,monospace;padding:.35rem .55rem;border-radius:4px;pointer-events:none;white-space:pre}
      .cim .leg{position:absolute;right:.5rem;top:.5rem;background:#fffdf7e8;border:1px solid #1d1b1833;font-size:11.5px;padding:.3rem .5rem;border-radius:4px;pointer-events:none}
      @container (max-width:720px){.cim .leg{font-size:10px;padding:.2rem .35rem}.cim .hud{font-size:10.5px}}
      .cim .leg i{display:inline-block;width:.7rem;height:.7rem;border-radius:2px;margin-right:.3rem;vertical-align:-1px}
      .cim .cap{position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);background:#1d1b18e6;color:#fff;padding:.35rem .7rem;border-radius:4px;font-size:13px;max-width:92%;text-align:center;pointer-events:none}
      .cim .bas{padding:.5rem .7rem;background:#fffdf7;border-top:1.5px solid #1d1b18;display:flex;flex-direction:column;gap:.35rem;max-height:46%;overflow:auto}
      .cim .etape{font-weight:600}.cim .etape small{font-weight:400;color:#6b6358;margin-left:.4rem}
      .cim .btns{display:flex;flex-wrap:wrap;gap:.3rem}.cim .btns button{border:1.5px solid #1d1b18;background:#fffaf0;border-radius:3px;padding:.3rem .6rem;cursor:pointer;font:inherit;font-size:13px}
      .cim .btns button.on{background:#1d1b18;color:#fff}.cim .btns button.pr{background:#2f6f5e;color:#fff;border-color:#2f6f5e}.cim .btns button.pi{background:#fbe9e4}
      .cim .btns button:disabled{opacity:.4;cursor:default}
      .cim .msg{font-size:13px;min-height:1.2em}.cim .msg.ko{color:#b03a2e}.cim .msg.ok{color:#2f6f5e}
      .cim ul.bilan{flex-basis:100%;margin:.1rem 0;padding-left:.2rem;list-style:none;font-size:13px}.cim ul.bilan li.ko{color:#b03a2e}.cim ul.bilan li.ok{color:#2f6f5e}
    </style>
    <header><b>Injection intramusculaire — vue en coupe</b><span>${zone === 'milieu' ? 'tiers moyen du deltoïde' : zone === 'haut' ? 'tiers supérieur du deltoïde' : 'tiers inférieur du deltoïde'} · ${femme ? 'patiente' : 'patient'} de ${Math.round(poids)} kg</span><button data-x>Fermer</button></header>
    <div class="scene"><div class="hud"></div><div class="leg"></div><div class="cap" hidden></div></div>
    <div class="bas"><div class="etape"></div><div class="btns"></div><div class="msg"></div></div>`;
    hote.append(box);
    const $ = (s) => box.querySelector(s), sc = $('.scene');
    /* ---------- rendu ---------- */
    const R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio)); R.outputColorSpace = THREE.SRGBColorSpace; sc.prepend(R.domElement);
    const S = new THREE.Scene(); S.background = new THREE.Color(0xf4f0e7);
    const cam = new THREE.PerspectiveCamera(32, 1, 1, 2000);
    const ctl = new OrbitControls(cam, R.domElement); ctl.enableDamping = true; ctl.minDistance = 40; ctl.maxDistance = 260; ctl.enablePan = false;
    S.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.25)); const kl = new THREE.DirectionalLight(0xfff3e2, 1.6); kl.position.set(-60, 120, 140); S.add(kl);
    const taille = () => { const r = sc.getBoundingClientRect(); R.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(taille); ro.observe(sc);

    /* ---------- état ---------- */
    const E = { L: null, peau: null, F: F0, theta: 50, side: -1, d: 0, inj: 0, aspi: false, os: false, etape: 0, injFaite: false, retire: false, essais: 1, journal: [], tissuInj: null };
    const X0 = -24, X1 = 24, Z0 = -26, EX = 2;                                   // bloc de 48 × 26 mm, plan de coupe en z = 0 ; point d'entrée en x = EX
    let couches = [], bloc = new THREE.Group(); S.add(bloc);
    const nomCouche = { ep: 'épiderme', de: 'derme', gr: 'hypoderme (graisse)', fa: 'fascia', mu: 'muscle deltoïde', bu: 'bourse sous-deltoïdienne', te: 'tendon (coiffe des rotateurs)', os: 'os (humérus)', ne: 'tissu conjonctif du nerf radial' };
    const couleur = { ep: '#e9c0a1', de: '#e4a593', gr: '#f2d27e', fa: '#e8e3d6', mu: '#a63c35', bu: '#9ec9e3', te: '#efece4', os: '#ece3cc', ne: '#eadcc0' };
    function construire() {
      S.remove(bloc); bloc.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); bloc = new THREE.Group(); S.add(bloc);
      const F = E.F; let y = 0; couches = [];
      const pile = [['ep', 0.3], ['de', 1.7], ['gr', F], ['fa', 0.5], ['mu', MUSCLE]];
      if (zone === 'haut') pile.push(['bu', 2], ['te', 4], ['os', 9]); else if (zone === 'bas') pile.push(['ne', 5], ['os', 8]); else pile.push(['os', 9]);
      for (const [k, h] of pile) { couches.push({ k, y0: y, y1: y - h }); y -= h; }
      const MAT = { ep: TEX.epiderme(), de: TEX.derme(), gr: TEX.graisse(), mu: TEX.muscle(), os: TEX.os(), te: TEX.tendon() };
      for (const c of couches) {
        const h = c.y0 - c.y1, g = new THREE.BoxGeometry(X1 - X0, h, -Z0); g.translate((X0 + X1) / 2, (c.y0 + c.y1) / 2, Z0 / 2);
        const t = MAT[c.k] ? MAT[c.k].clone() : null; if (t) { t.needsUpdate = true; t.repeat.set((X1 - X0) / 9, Math.max(0.12, h / 9)); }
        const m = new THREE.MeshStandardMaterial({ color: t ? 0xffffff : couleur[c.k], map: t, roughness: 0.75, transparent: c.k === 'bu', opacity: c.k === 'bu' ? 0.85 : 1 });
        const me = new THREE.Mesh(g, m); me.userData.k = c.k; bloc.add(me);
      }
      // poils, papilles (relief de la jonction derme-épiderme), capillaires coupés, nerf radial et artère (tiers inférieur)
      const poil = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.6 });
      for (const [x, z] of [[-17, -6], [-6, -15], [9, -4], [16, -18], [-12, -21]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4, 6), poil); p.position.set(x, 1.2, z); p.rotation.set(0.5, 0, 0.6); bloc.add(p);
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0xc98a6a })); f.position.set(x, -1.4, Math.min(z, -0.4)); bloc.add(f); }
      const cap = new THREE.MeshStandardMaterial({ color: 0xc7302b, roughness: 0.4 }), vei = new THREE.MeshStandardMaterial({ color: 0x4a62b3, roughness: 0.4 });
      const mu = couches.find((c) => c.k === 'mu'), gr = couches.find((c) => c.k === 'gr');
      const r = alea(21);
      for (let i = 0; i < 14; i++) { const yy = mu.y1 + 1 + r() * (mu.y0 - mu.y1 - 2), s = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.4, 10), r() > 0.4 ? cap : vei); s.rotation.x = Math.PI / 2; s.position.set(X0 + 2 + r() * 44, yy, 0.05); bloc.add(s); }
      for (const [yy, m] of [[gr.y1 + 1.2, cap], [gr.y1 + 2.6, vei]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, X1 - X0, 12), m); t.rotation.z = Math.PI / 2; t.position.set(0, yy, -0.2); bloc.add(t); }
      if (zone === 'bas') { const ne = couches.find((c) => c.k === 'ne'); const n = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, -Z0, 24), new THREE.MeshStandardMaterial({ color: 0xf0d34a, roughness: 0.5 })); n.rotation.x = Math.PI / 2; n.position.set(EX - 0.6, (ne.y0 + ne.y1) / 2, Z0 / 2); bloc.add(n);
        const a = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, -Z0, 16), cap); a.rotation.x = Math.PI / 2; a.position.set(EX + 4.5, (ne.y0 + ne.y1) / 2 + 0.5, Z0 / 2); bloc.add(a); }
      // lymphatique (vert, translucide) : chemin des cellules immunitaires
      lymphe = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, X1 - X0, 14), new THREE.MeshStandardMaterial({ color: 0x5fbf72, transparent: true, opacity: 0.75 })); lymphe.rotation.z = Math.PI / 2; lymphe.position.set(0, gr.y1 + 4.2, 0.1); lymphe.visible = false; bloc.add(lymphe);
      rapporteur();
      $('.leg').innerHTML = couches.map((c) => `<div><i style="background:${couleur[c.k]}"></i>${nomCouche[c.k]} · ${fr(c.y0 - c.y1, c.y0 - c.y1 < 1 ? 1 : 0)} mm</div>`).join('');
    }
    let lymphe = null, rap = null;
    function rapporteur() {                                                      // repères d'angle sur la peau (30°, 45°, 60°, 90°)
      if (rap) S.remove(rap); rap = new THREE.Group(); S.add(rap); const m = new THREE.LineBasicMaterial({ color: 0x1d1b18, transparent: true, opacity: 0.35 });
      for (const a of [30, 45, 60, 90]) { const t = a * Math.PI / 180, d = V3(-E.side * Math.cos(t), Math.sin(t), 0); rap.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(EX, 0.05, 0.4), V3(EX, 0.05, 0.4).addScaledVector(d, 30)]), m));
        const sp = etiquette(a + '°', '#1d1b18'); sp.position.copy(V3(EX, 0.05, 0.4).addScaledVector(d, 32)); rap.add(sp); }
      rap.visible = E.d === 0 && !E.injFaite && E.etape === 2;
    }
    function etiquette(txt, col) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.font = '600 34px system-ui'; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 32); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(6, 3, 1); return s; }
    const couche = (y) => couches.find((c) => y <= c.y0 + 1e-6 && y >= c.y1 - 1e-6) || couches[couches.length - 1];
    const fondOs = () => couches.find((c) => c.k === 'os').y0;

    /* ---------- seringue (origine = pointe de l'aiguille, aiguille selon -y local) ---------- */
    const ser = new THREE.Group(); S.add(ser); const acier = new THREE.MeshStandardMaterial({ color: 0xcfd5da, metalness: 0.85, roughness: 0.25 });
    let aig = null, corps = null, liq = null, piston = null;
    function seringue() {
      ser.clear(); const L = E.L || 25;
      aig = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, L - 0.8, 12), acier); aig.position.y = (L - 0.8) / 2 + 0.8; ser.add(aig);
      const biseau = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 12), acier); biseau.rotation.x = Math.PI; biseau.position.y = 0.4; ser.add(biseau);
      const emb = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 7, 16), new THREE.MeshStandardMaterial({ color: 0x3b6fc4, roughness: 0.4 })); emb.position.y = L + 3.5; ser.add(emb);
      corps = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 48, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); corps.position.y = L + 7 + 24; ser.add(corps);
      liq = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 1, 20).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xa9d6f5, transparent: true, opacity: 0.8 })); liq.position.y = L + 7; ser.add(liq);
      piston = new THREE.Group(); const joint = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.5, 20), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); piston.add(joint);
      const tige = new THREE.Mesh(new THREE.BoxGeometry(1.6, 50, 1.6), new THREE.MeshStandardMaterial({ color: 0xf4f4f4 })); tige.position.y = 26; piston.add(tige); ser.add(piston);
      majSeringue();
    }
    const VOL = 0.5, HAUT_LIQ = 14;                                              // 0,5 mL ≈ 14 mm dans une seringue de 1 mL (dessin)
    function majSeringue() {
      const L = E.L || 25, t = E.theta * Math.PI / 180, dir = V3(-E.side * Math.cos(t), -Math.sin(t), 0);
      ser.position.set(EX, 0, 0.35).addScaledVector(dir, E.d); ser.rotation.set(0, 0, Math.atan2(dir.x, -dir.y));
      const reste = 1 - E.inj / VOL; liq.scale.y = Math.max(0.001, HAUT_LIQ * reste); piston.position.y = L + 7 + HAUT_LIQ * reste + 1.25;
      if (rap) rap.visible = E.d === 0 && !E.injFaite && E.etape === 2;
      hud();
    }
    function pointe() { const t = E.theta * Math.PI / 180; return V3(EX - E.side * Math.cos(t) * E.d, -Math.sin(t) * E.d, 0); }
    function hud() {
      const p = pointe(), c = E.d > 0 ? couche(p.y) : null;
      if (E.retire) { $('.hud').textContent = `aiguille   ${E.L} mm, retirée\nangle      ${Math.round(E.theta)}°\nvaccin à   ${fr(E.prof)} mm\ndans       ${nomCouche[E.tissuInj] || '—'}`; return; }
      $('.hud').textContent = `aiguille   ${E.L ? E.L + ' mm' : '—'}\nangle      ${Math.round(E.theta)}° / peau\nenfoncée   ${fr(E.d)} mm\nprofondeur ${fr(-p.y)} mm\npointe     ${c ? nomCouche[c.k] : 'hors de la peau'}${E.inj > 0 ? `\ninjecté    ${fr(E.inj, 2)} mL` : ''}`;
    }

    /* ---------- vaccin (particules sur le plan de coupe) ---------- */
    const NP = 900, pos = new Float32Array(NP * 3), P = []; for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -999;
    const gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const nuage = new THREE.Points(gP, new THREE.PointsMaterial({ color: 0x1f5fd0, size: 0.8, transparent: true, opacity: 0.85, depthTest: false })); nuage.renderOrder = 5; nuage.frustumCulled = false; S.add(nuage);
    function emettre(n) {
      const p0 = pointe(), c = couche(p0.y);
      for (let i = 0; i < n && P.length < NP; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1, s = 2 + Math.random() * 4;
        const k = { mu: [3.2, 0.55, 1], gr: [0.9, 0.9, 1], de: [0.7, 0.35, 1], bu: [3.5, 0.15, 1], te: [2, 0.2, 1], ne: [0.8, 0.8, 1], ep: [0.5, 0.2, 1], fa: [2.5, 0.2, 1], os: [0.3, 0.3, 1] }[c.k] || [1, 1, 1];
        P.push({ p: p0.clone(), v: V3(Math.cos(a) * Math.sqrt(1 - b * b) * s * k[0], b * s * k[1], Math.sin(a) * s * 0.3), y0: c.y0, y1: c.y1, k: c.k, mange: null }); }
    }
    function majParticules(dt) {
      P.forEach((q, i) => {
        if (q.mange) { q.p.lerp(q.mange.position, 0.25); }
        else { q.p.addScaledVector(q.v, dt); const amort = q.k === 'mu' ? 0.985 : q.k === 'bu' ? 0.99 : 0.95; q.v.multiplyScalar(Math.pow(amort, dt * 60));
          if (q.k === 'mu' && ANIM.t > 0) q.p.x += (Math.random() - 0.5) * dt * 3;
          if (q.p.y > q.y0 - 0.1) { q.p.y = q.y0 - 0.1; q.v.y *= -0.4; } if (q.p.y < q.y1 + 0.1) { q.p.y = q.y1 + 0.1; q.v.y *= -0.4; }
          q.p.x = clamp(q.p.x, X0 + 0.5, X1 - 0.5); q.p.z = clamp(q.p.z, -2.5, 0.3); }
        pos[i * 3] = q.p.x; pos[i * 3 + 1] = q.mange && q.mange.userData.parti ? -999 : q.p.y; pos[i * 3 + 2] = q.p.z;
      });
      gP.attributes.position.needsUpdate = true;
    }

    /* ---------- interactions : faire glisser la seringue (orienter, puis enfoncer) ---------- */
    const ray = new THREE.Raycaster(), plan = new THREE.Plane(V3(0, 0, 1), -0.35);
    let prise = null;
    const surPlan = (e) => { const r = R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam); return ray.ray.intersectPlane(plan, V3(0, 0, 0)); };
    R.domElement.addEventListener('pointerdown', (e) => {
      if (E.etape !== 2 || E.retire) return; const p = surPlan(e); if (!p) return;
      const r = R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
      if (!ray.intersectObject(ser, true).length) return;
      const t = E.theta * Math.PI / 180, u = V3(E.side * Math.cos(t), Math.sin(t), 0);
      const s0 = p.clone().sub(V3(EX, 0, 0.35)).dot(u);
      prise = { s0, d0: E.d, rmax: s0, verrou: E.d > 0.001 }; ctl.enabled = false; R.domElement.setPointerCapture(e.pointerId);
    });
    R.domElement.addEventListener('pointermove', (e) => {           // hors de la peau, la seringue suit la main (orientation) ; dès qu'on la pousse vers la peau, l'angle se fige et l'aiguille s'enfonce
      if (!prise) return; const p = surPlan(e); if (!p) return; const q = p.clone().sub(V3(EX, 0, 0.35));
      if (!prise.verrou) {
        if (q.y > 3) { const side = q.x >= 0 ? 1 : -1, th = clamp(Math.atan2(q.y, Math.abs(q.x)) * 180 / Math.PI, 12, 90);
          if (Math.abs(th - E.theta) > 0.5 || side !== E.side) { E.theta = th; E.side = side; rapporteur(); majSeringue(); } }
        const t = E.theta * Math.PI / 180, s = q.dot(V3(E.side * Math.cos(t), Math.sin(t), 0));
        prise.rmax = Math.max(prise.rmax, s);
        if (prise.rmax - s > 1.5) { prise.verrou = true; prise.s0 = prise.rmax; prise.d0 = 0; } else return;
      }
      const t = E.theta * Math.PI / 180, s = q.dot(V3(E.side * Math.cos(t), Math.sin(t), 0));
      enfoncer(prise.d0 + (prise.s0 - s));
    });
    const lacher = () => { if (prise) { prise = null; ctl.enabled = true; } };
    R.domElement.addEventListener('pointerup', lacher); R.domElement.addEventListener('pointercancel', lacher);
    function enfoncer(d) {
      if (E.injFaite || E.retire) return; const L = E.L || 25, t = E.theta * Math.PI / 180;
      d = clamp(d, 0, L);                                                        // enfoncée jusqu'à l'embase au plus
      const dmaxOs = (-fondOs()) / Math.sin(t);                                  // butée osseuse
      if (d > dmaxOs) { d = dmaxOs - 0.2; if (!E.os) { E.os = true; dire('Contact osseux : la pointe bute sur l\'humérus. Aiguille trop longue pour ce bras, ou enfoncée trop loin — reculez un peu.', false); } }
      if (E.d === 0 && d > 0 && !E.peau) dire('Vous piquez sans avoir tendu la peau : tendez-la entre le pouce et l\'index (sans la pincer).', false);
      E.d = d; majSeringue();
    }

    /* ---------- étapes ---------- */
    const btns = $('.btns');
    const dire = (t, ok) => { const m = $('.msg'); m.textContent = t; m.className = 'msg ' + (ok === true ? 'ok' : ok === false ? 'ko' : ''); };
    const B = (t, f, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = t; b.className = cls; b.onclick = f; btns.append(b); return b; };
    function etape(n) {
      E.etape = n; btns.innerHTML = '';
      const lab = ['Choisir l\'aiguille', 'Préparer la peau', 'Piquer et injecter', 'Bilan'][n], aide = [
        `Seringue de vaccin, aiguille 23–25 G. Quelle longueur pour ${femme ? 'cette patiente' : 'ce patient'} de ${Math.round(poids)} kg ?`,
        'Avant de piquer dans le deltoïde : que faites-vous de la peau ?',
        'Faites glisser la seringue : hors de la peau elle s\'oriente, puis poussez-la vers le point d\'entrée pour enfoncer l\'aiguille. Maintenez « Injecter ».',
        ''][n];
      $('.etape').innerHTML = `${n + 1}. ${lab}<small>${aide}</small>`;
      if (n === 0) for (const L of [16, 25, 38]) B(`${L} mm`, () => { E.L = L; const ok = OKL.includes(L);
        E.journal.push({ k: 'aiguille', ok, txt: ok ? `Aiguille de ${L} mm : adaptée.` : `Aiguille de ${L} mm : ${L < Math.min(...OKL) ? 'trop courte' : 'trop longue'} pour ${Math.round(poids)} kg (${femme ? 'femme' : 'homme'}) — recommandée : ${OKL.join(' ou ')} mm.` });
        dire(E.journal[E.journal.length - 1].txt + (ok ? '' : ' Voyons ce que cela donne.'), ok); seringue(); setTimeout(() => etape(1), 900); });
      if (n === 1) {
        B('Tendre la peau entre pouce et index', () => { E.peau = 'tendue'; animerGraisse(F0 * 0.85); E.journal.push({ k: 'peau', ok: true, txt: 'Peau tendue entre le pouce et l\'index.' }); dire('Peau tendue : la graisse est un peu comprimée, le muscle est plus près.', true); setTimeout(() => etape(2), 900); });
        B('Pincer la peau (faire un pli)', () => { E.peau = 'pincee'; animerGraisse(F0 * 1.45); E.journal.push({ k: 'peau', ok: false, txt: 'Peau pincée : le pli soulève la graisse et l\'éloigne du muscle (le pli est réservé à l\'injection sous-cutanée).' }); dire('Le pli épaissit la couche de graisse sous l\'aiguille : le muscle s\'éloigne.', false); setTimeout(() => etape(2), 1100); }, 'pi');
        B('Ne rien faire', () => { E.peau = 'rien'; E.journal.push({ k: 'peau', ok: false, txt: 'Peau ni tendue ni maintenue.' }); etape(2); }, 'pi');
      }
      if (n === 2) {
        B('Angle −5°', () => { if (E.d > 0) { dire('Ne changez pas d\'angle aiguille plantée : retirez-la d\'abord.', false); return; } E.theta = clamp(E.theta - 5, 12, 90); rapporteur(); majSeringue(); });
        B('Angle +5°', () => { if (E.d > 0) { dire('Ne changez pas d\'angle aiguille plantée : retirez-la d\'abord.', false); return; } E.theta = clamp(E.theta + 5, 12, 90); rapporteur(); majSeringue(); });
        B('Enfoncer +2 mm', () => enfoncer(E.d + 2)); B('Reculer −2 mm', () => enfoncer(E.d - 2));
        B('Aspirer (tirer le piston)', () => { if (E.d <= 0) return; E.aspi = true; dire('Inutile : il n\'y a pas de gros vaisseau au site recommandé, l\'aspiration n\'est plus recommandée (elle prolonge le geste et la douleur).', false); }, 'pi');
        const inj = B('Injecter (maintenir)', null, 'pr');
        let tm = null; const go = (e) => { e.preventDefault(); if (E.d <= 0) { dire('L\'aiguille n\'est pas dans la peau.', false); return; } if (tm) return; inj.classList.add('on'); let t1 = performance.now(); tm = setInterval(() => { const n = performance.now(); E.inj = Math.min(VOL, E.inj + VOL * (n - t1) / 3000); t1 = n; if (!E.tissuInj) E.tissuInj = couche(pointe().y).k; emettre(18); majSeringue(); if (E.inj >= VOL) { stop(); finInjection(); } }, 60); };
        const stop = () => { if (tm) { clearInterval(tm); tm = null; inj.classList.remove('on'); } };
        inj.addEventListener('pointerdown', go); inj.addEventListener('pointerup', stop); inj.addEventListener('pointerleave', stop); inj.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') go(e); }); inj.addEventListener('keyup', stop);
        majSeringue();
      }
      if (n === 3) bilan();
    }
    function animerGraisse(F1) { const F0_ = E.F, t0 = performance.now(); const pas = () => { const k = Math.min(1, (performance.now() - t0) / 700); E.F = F0_ + (F1 - F0_) * (k * k * (3 - 2 * k)); construire(); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); }
    function finInjection() {
      E.injFaite = true; const k = E.tissuInj, p = pointe(); E.prof = -p.y;
      const txt = { mu: `Vaccin déposé dans le muscle, à ${fr(-p.y)} mm de profondeur : il s'étale entre les fibres.`, gr: 'Vaccin déposé dans la graisse : il reste en boule (injection sous-cutanée au lieu d\'intramusculaire).', de: 'Vaccin dans le derme : injection intradermique, papule et forte réaction locale.', ep: 'Vaccin à la surface de la peau.', fa: 'Vaccin à la limite graisse-muscle : il fuit dans le plan du fascia.', bu: 'Vaccin dans la bourse sous-deltoïdienne : risque d\'épaule douloureuse durable après vaccination (SIRVA).', te: 'Vaccin dans le tendon de la coiffe : risque d\'épaule douloureuse (SIRVA).', ne: 'Pointe dans la gouttière du nerf radial, sous le deltoïde aminci : décharge électrique, risque de lésion nerveuse.', os: 'Pointe contre l\'os.' }[k];
      dire(txt, k === 'mu');
      btns.innerHTML = ''; B('Retirer l\'aiguille', () => { retirer(); }, 'pr');
    }
    function retirer() { E.retire = true; const d0 = E.d, t0 = performance.now(); const pas = () => { const k = Math.min(1, (performance.now() - t0) / 600); E.d = d0 * (1 - k) - 8 * k; majSeringue(); if (k < 1) requestAnimationFrame(pas); else etape(3); }; requestAnimationFrame(pas); }
    function bilan() {
      const p = pointe(), ok = [], add = (bon, t) => ok.push({ bon, t });
      add(zone === 'milieu', zone === 'milieu' ? 'Site : tiers moyen du deltoïde, la partie la plus épaisse.' : zone === 'haut' ? 'Site trop haut (tiers supérieur) : sous le muscle, la bourse et la coiffe des rotateurs (risque de SIRVA). Piquez au milieu du deltoïde.' : 'Site trop bas (tiers inférieur) : le muscle s\'amincit et le nerf radial passe près de l\'humérus.');
      for (const j of E.journal) add(j.ok, j.txt);
      const angOk = E.theta >= 80; add(angOk, angOk ? `Angle ${Math.round(E.theta)}° : aiguille perpendiculaire à la peau.` : `Angle ${Math.round(E.theta)}° : trop oblique (90° attendu) — la pointe descend moins profond pour la même longueur.`);
      add(!E.aspi, E.aspi ? 'Aspiration faite : non recommandée.' : 'Pas d\'aspiration : conforme.');
      add(!E.os, E.os ? 'Contact osseux.' : 'Pas de contact osseux.');
      const kInj = E.tissuInj, dansMu = kInj === 'mu';
      add(dansMu, dansMu ? 'Vaccin dans le muscle.' : `Vaccin hors du muscle : ${nomCouche[kInj] || '—'}.`);
      const graves = ok.filter((x) => !x.bon).length;
      $('.etape').innerHTML = `4. Bilan<small>${graves ? graves + ' point(s) à revoir' : 'geste correct'}</small>`;
      btns.innerHTML = `<ul class="bilan">${ok.map((x) => `<li class="${x.bon ? 'ok' : 'ko'}">${x.bon ? '✓' : '✗'} ${x.t}</li>`).join('')}</ul>`;
      const b2 = document.createElement('div'); b2.className = 'btns'; btns.append(b2);
      const mk = (t, f, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = cls || ''; b.onclick = f; b2.append(b); };
      mk('Et ensuite ? (réponse immunitaire)', () => immunite(dansMu));
      mk('Recommencer', () => recommencer());
      mk('Terminer', () => terminer(ok, p), 'pr');
      dire('Sources : CDC (ACIP, injection IM chez l\'adulte), Agence de la santé publique du Canada (repères, longueur d\'aiguille), Johns Hopkins (SIRVA).');
      E.resultat = { ok, p };
    }
    function recommencer() {
      P.length = 0; for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -999; gP.attributes.position.needsUpdate = true; cellules.forEach((c) => S.remove(c)); cellules = []; ANIM.t = -1; $('.cap').hidden = true; if (lymphe) lymphe.visible = false;
      Object.assign(E, { L: null, peau: null, F: F0, theta: 50, side: -1, d: 0, inj: 0, aspi: false, os: false, injFaite: false, retire: false, journal: [], tissuInj: null }); E.essais++;
      ser.clear(); construire(); dire(''); etape(0);
    }

    /* ---------- et ensuite ? cellules présentatrices, lymphe, ganglions (accéléré, schéma simplifié) ---------- */
    let cellules = []; const ANIM = { t: -1, muscle: true };
    function cellule() { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.6 }); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), m));
      for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.6, 6), m); const a = i / 7 * Math.PI * 2; c.position.set(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0); c.rotation.z = a - Math.PI / 2; g.add(c); }
      g.renderOrder = 6; g.traverse((x) => { if (x.material) { x.material.depthTest = false; } }); return g; }
    function immunite(dansMu) {
      if (ANIM.t >= 0) return; ANIM.t = 0; ANIM.muscle = dansMu; if (lymphe) lymphe.visible = dansMu;
      const centre = P.reduce((a, q) => a.add(q.p), V3(0, 0, 0)).multiplyScalar(1 / Math.max(1, P.length));
      const n = dansMu ? 9 : 3;
      for (let i = 0; i < n; i++) { const c = cellule(); c.position.set(X0 + 3 + Math.random() * 42, centre.y + (Math.random() - 0.5) * 6, 0.4); c.userData = { cible: centre.clone().add(V3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 3, 0.4)), phase: 0, parti: false }; S.add(c); cellules.push(c); }
      vers(centre.clone().add(V3(0, 0, 0)), 95);
    }
    function majImmunite(dt) {
      if (ANIM.t < 0) return; ANIM.t += dt; const t = ANIM.t, cap = $('.cap'); cap.hidden = false;
      if (!ANIM.muscle) { cap.textContent = t < 4 ? '≈ 24 h : le dépôt reste dans la graisse, peu vascularisée' : 'Peu de cellules immunitaires l\'atteignent : réaction locale (nodule, rougeur), réponse moins bonne pour certains vaccins (hépatite B).'; cellules.forEach((c) => c.position.lerp(c.userData.cible, dt * 0.15)); return; }
      const ly = lymphe.position.y;
      cap.textContent = t < 3 ? '≈ 6 h : inflammation locale, les cellules immunitaires sont attirées vers le vaccin' : t < 7 ? '≈ 24 h : les cellules présentatrices (dendritiques) captent l\'antigène' : t < 12 ? '1 à 3 jours : elles gagnent un vaisseau lymphatique…' : '… et rejoignent les ganglions de l\'aisselle, où démarre la réponse immunitaire (anticorps, lymphocytes).';
      cellules.forEach((c, i) => {
        const u = c.userData;
        if (t < 7) { c.position.lerp(u.cible, dt * 0.6); if (t > 3) for (const q of P) if (!q.mange && q.p.distanceTo(c.position) < 3.5 && Math.random() < dt * 2) q.mange = c; c.rotation.z += dt * 0.6; }
        else if (t < 12) { c.position.lerp(V3(c.position.x, ly, 0.4), dt * 0.9); c.children[0].material.color.setStyle('#bcd7f6'); }
        else { c.position.x += dt * (9 + i); if (c.position.x > X1 + 2) u.parti = true; c.visible = !u.parti; }
      });
      if (t > 20) { ANIM.t = 20; }
    }

    /* ---------- caméra ---------- */
    let camVers = null;
    function vers(c, dist) { const dir = cam.position.clone().sub(ctl.target).normalize(); camVers = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: c.clone().addScaledVector(dir, dist), t1: c.clone(), k: 0 }; }
    function vueInitiale() { const yb = couches.length ? couches[couches.length - 1].y1 : -40; ctl.target.set(0, yb / 2 + 6, -4); cam.position.set(46, 26, 110); ctl.update(); }

    /* ---------- fin ---------- */
    let vivant = true;
    function terminer(ok, p) {
      vivant = false; ro.disconnect(); R.dispose(); box.remove();
      const erreurs = ok.filter((x) => !x.bon).map((x) => x.t), bon = erreurs.length === 0;
      fini({ ok: bon, erreurs, zone, aiguille: E.L, angle: Math.round(E.theta), profondeur: +(E.prof || 0).toFixed(1), tissu: E.tissuInj, essais: E.essais,
        msg: bon ? 'Injection intramusculaire correcte : tiers moyen du deltoïde, aiguille adaptée, 90°, vaccin dans le muscle.' : 'À revoir : ' + erreurs.join(' '),
        geste: `injection intramusculaire (vue en coupe) : ${zone === 'milieu' ? 'tiers moyen' : zone === 'haut' ? 'tiers supérieur' : 'tiers inférieur'} du deltoïde, aiguille ${E.L} mm, angle ${Math.round(E.theta)}°, vaccin déposé à ${fr(E.prof || 0)} mm de profondeur dans ${nomCouche[E.tissuInj] || '—'}${E.peau === 'pincee' ? ', peau pincée' : ''}${E.aspi ? ', aspiration faite' : ''}${bon ? '' : ' — ' + erreurs.length + ' erreur(s)'}` });
    }
    $('[data-x]').onclick = () => { vivant = false; ro.disconnect(); R.dispose(); box.remove(); fini(null); };

    /* ---------- boucle ---------- */
    construire(); taille(); vueInitiale(); etape(0); hud();
    let tp = performance.now();
    const boucle = () => { if (!vivant) return; const now = performance.now(), dt = Math.min(0.05, (now - tp) / 1000); tp = now;
      if (camVers) { camVers.k = Math.min(1, camVers.k + dt * 0.8); const e = camVers.k * camVers.k * (3 - 2 * camVers.k); cam.position.lerpVectors(camVers.p0, camVers.p1, e); ctl.target.lerpVectors(camVers.t0, camVers.t1, e); if (camVers.k >= 1) camVers = null; }
      majParticules(dt); majImmunite(dt); ctl.update(); R.render(S, cam); requestAnimationFrame(boucle); };
    requestAnimationFrame(boucle);
    box.__coupe = { E, enfoncer, etape, pointe, emettre, couches: () => couches, cam, ser, R };   // essais
  });
}
