/* Double contrôle du volume d'une seringue préparée, en 3D : six seringues (1, 5, 10, 20 mL) à lire au bord avant du joint,
   contrôle indépendant (on lit avant de voir la valeur attendue), bulle d'air, seringue inadaptée au volume, mauvaise étiquette.
   On peut faire tourner la seringue (glisser) pour chercher une bulle. Repères : ANSM, Bonnes pratiques de préparation (2022). */
import { cadre, fr } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { seringue, desserte } from './instruments3d.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PAS = { 1: 0.01, 5: 0.2, 10: 0.2, 20: 1 };
export async function jouer(hote, o = {}) {
  const CAS = [
    { cap: 10, attendu: 7.4, reel: 7.4, motif: 'ok' }, { cap: 5, attendu: 2.6, reel: 2.6, bulle: true, motif: 'bulle' }, { cap: 20, attendu: 0.4, reel: 0.4, motif: 'seringue' },
    { cap: 10, attendu: 6.0, reel: 6.4, motif: 'volume' }, { cap: 1, attendu: 0.35, reel: 0.35, motif: 'ok' }, { cap: 10, attendu: 5.0, reel: 5.0, patient: 'MARTIN Paul', motif: 'etiquette' },
  ].sort(() => Math.random() - 0.5);
  const J = await cadre(hote, { titre: "Double contrôle d'une seringue", sous: '6 seringues préparées · contrôle indépendant', troisD: true,
    etapes: CAS.map((c, i) => `Seringue ${i + 1}`), sources: ['ANSM, Bonnes pratiques de préparation (2022)', 'recommandations de double contrôle indépendant des préparations injectables'] });
  const K = await kit3d(J, { fond: 0xe6ebee, fov: 28 });
  /* desserte de préparation : plateau inox avec les six seringues préparées, fiche de fabrication ; la seringue contrôlée est levée à hauteur des yeux */
  const DES = desserte(K, { x: 0.02, z: -0.02, y: 0.84, l: 0.56, p: 0.38 }), yD = DES.userData.y, Y = yD + 0.11;
  const inox = new THREE.MeshStandardMaterial({ color: 0xcfd5da, metalness: 0.8, roughness: 0.28 }); const pl = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.012, 0.24, 3, 0.006), inox); pl.position.set(0.02, yD + 0.006, -0.03); K.add(pl);
  const fiche = K.texte(0.1, 0.13, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1b18'; g.font = `bold ${w * 0.07}px sans-serif`; g.fillText('FICHE DE FABRICATION', w * 0.06, h * 0.1); g.font = `${w * 0.055}px monospace`;
    ['Patient : DURAND Lucie', 'née en 1958', 'Prép. : 6 seringues IV', 'Contrôle : 2e opérateur', '□ volume  □ bulle', '□ seringue □ étiquette'].forEach((t, i) => g.fillText(t, w * 0.06, h * (0.22 + i * 0.1))); }, 256);
  fiche.rotation.x = -Math.PI / 2; fiche.rotation.z = 0.15; fiche.position.set(-0.19, yD + 0.002, 0.06); K.add(fiche);
  const marque = (ok) => K.texte(0.03, 0.03, (g, w, h) => { g.fillStyle = ok ? '#2f6f5e' : '#b03a2e'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.45, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `bold ${w * 0.6}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ok ? '✓' : '✗', w / 2, h / 2 + 2); }, 64);
  J.vider('Principe', "<p>Vous êtes le second contrôleur. Pour un contrôle <b>indépendant</b>, vous lisez d'abord le volume <b>sans connaître la valeur attendue</b>, puis vous comparez. Lisez au <b>bord avant du joint noir</b> (côté embout), à hauteur des yeux. Faites tourner la seringue (glisser) pour vérifier l'absence de bulle.</p>");
  const SG = CAS.map((c, i) => { const sg = seringue({ cap: c.cap, vol: c.reel, bulle: c.bulle, patient: c.patient || 'DURAND Lucie' }); sg.userData.L = sg.children[0].geometry.parameters.height || 0.07;
    sg.scale.setScalar(1); sg.position.set(-0.08, yD + 0.024, -0.12 + i * 0.038); sg.rotation.set(0, 0.04 * (i % 2 ? 1 : -1), 0); K.add(sg); return sg; });
  await K.vers(V3(0.05, yD + 0.38, 0.42), V3(0.0, yD, -0.03), 0.01);
  await J.clic(J.boutons([['go', 'Commencer', true]]).go); let bons = 0;
  for (let i = 0; i < CAS.length; i++) {
    const c = CAS[i]; J.etape(i);
    const sg = SG[i], L = sg.userData.L; const p0 = sg.position.clone(), q0 = sg.quaternion.clone();
    await K.tween(0.5, (e) => { sg.position.lerpVectors(p0, V3(-0.035, Y + 0.05, 0), e); sg.quaternion.slerpQuaternions(q0, new THREE.Quaternion(), e); }); K.o.sg = sg;
    const cx = -0.035 + (L + 0.03) / 2 - 0.01, dist = (L + 0.06) * 2; await K.vers(V3(cx, Y + 0.052, dist), V3(cx, Y + 0.044, 0), 0.6);
    const off = K.cible(sg, (e) => { const x0 = e.clientX, r0 = sg.rotation.x; return { move: (ev) => { sg.rotation.x = r0 + (ev.clientX - x0) * 0.02; } }; });
    J.vider(`Seringue ${i + 1} — ${c.cap} mL`, `<p>Patient attendu : <b>DURAND Lucie</b>, née en 1958. Lisez le volume (le prescrit est masqué). Molette : zoom.</p>`);
    const lu = await J.saisie('Volume lu :', 'mL');
    const tol = PAS[c.cap] / 2 + 1e-6, juste = Math.abs(lu - c.reel) <= tol, arriere = Math.abs(lu - (c.reel + 0.004 / L * c.cap)) <= PAS[c.cap];
    if (!juste) J.faute(`Seringue ${i + 1} : lu ${fr(lu, 2)} mL, le joint indique ${fr(c.reel, 2)} mL${arriere ? ' (lecture au bord arrière du joint : on lit au bord avant, côté embout)' : ''}.`, 'lec' + i);
    J.ajout(`<p>Volume prescrit : <b>${fr(c.attendu, c.cap === 1 ? 2 : 1)} mL</b>. Votre décision :</p>`);
    const d = await J.choix([{ k: 'ok', t: 'Conforme' }, { k: 'volume', t: 'Non conforme : volume différent de la prescription' }, { k: 'bulle', t: "Non conforme : bulle d'air" }, { k: 'seringue', t: 'Non conforme : seringue inadaptée au volume' }, { k: 'etiquette', t: 'Non conforme : étiquette (patient ou produit)' }], { unique: true });
    const EXPL = { ok: 'conforme', volume: `volume réel ${fr(c.reel, 1)} mL au lieu de ${fr(c.attendu, 1)} mL`, bulle: "bulle d'air : le volume de liquide est inférieur à la lecture", seringue: `${fr(c.attendu, 1)} mL dans une seringue de ${c.cap} mL (graduée tous les ${fr(PAS[c.cap], 1)} mL) : imprécis, on prend la plus petite seringue qui contient le volume (1 mL)`, etiquette: `l'étiquette porte « ${c.patient} » : mauvais patient` };
    if (d.k === c.motif) { bons++; J.dire(c.motif === 'ok' ? 'Conforme : vous signez le contrôle.' : 'Bien vu : ' + EXPL[c.motif] + '. Seringue refaite.', 'ok'); }
    else J.faute(`Seringue ${i + 1} : ${c.motif === 'ok' ? 'elle était conforme' : 'non conforme — ' + EXPL[c.motif]}.`, 'dec' + i);
    J.ok(i); await J.clic(J.boutons([['s', i < CAS.length - 1 ? 'Seringue suivante' : 'Bilan', true]]).s); off();
    { const p1 = sg.position.clone(), q1 = sg.quaternion.clone(); await K.tween(0.5, (e) => { sg.position.lerpVectors(p1, p0, e); sg.quaternion.slerpQuaternions(q1, q0, e); });
      const mk = marque(d.k === c.motif && c.motif === 'ok'); mk.rotation.x = -Math.PI / 2; mk.position.copy(p0).add(V3(-0.03, 0.012, 0)); K.add(mk); }   /* reposée sur le plateau, marquée conforme ou à refaire */
  }
  await K.vers(V3(0.05, yD + 0.38, 0.42), V3(0.0, yD, -0.03), 0.6);   /* plateau final : seringues marquées */
  return J.bilan(`${bons} décision${bons > 1 ? 's' : ''} juste${bons > 1 ? 's' : ''} sur ${CAS.length}.`, { geste: `double contrôle de ${CAS.length} seringues : ${bons} décisions justes`, extra: '<p class="src">Contrôle indépendant : le second lit sans connaître la valeur attendue, sur la seringue elle-même, et vérifie patient, produit, volume, absence de bulle.</p>' });
}
