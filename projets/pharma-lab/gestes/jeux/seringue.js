/* Double contrôle du volume d'une seringue préparée, en 3D : six seringues (1, 5, 10, 20 mL) à lire au bord avant du joint,
   contrôle indépendant (on lit avant de voir la valeur attendue), bulle d'air, seringue inadaptée au volume, mauvaise étiquette.
   On peut faire tourner la seringue (glisser) pour chercher une bulle. Repères : ANSM, Bonnes pratiques de préparation (2022). */
import { cadre, fr } from './base.js';
import { kit3d, THREE, V3 } from './kit3d.js';
import { seringue } from './instruments3d.js';

const PAS = { 1: 0.01, 5: 0.2, 10: 0.2, 20: 1 };
export async function jouer(hote, o = {}) {
  const CAS = [
    { cap: 10, attendu: 7.4, reel: 7.4, motif: 'ok' }, { cap: 5, attendu: 2.6, reel: 2.6, bulle: true, motif: 'bulle' }, { cap: 20, attendu: 0.4, reel: 0.4, motif: 'seringue' },
    { cap: 10, attendu: 6.0, reel: 6.4, motif: 'volume' }, { cap: 1, attendu: 0.35, reel: 0.35, motif: 'ok' }, { cap: 10, attendu: 5.0, reel: 5.0, patient: 'MARTIN Paul', motif: 'etiquette' },
  ].sort(() => Math.random() - 0.5);
  const J = await cadre(hote, { titre: "Double contrôle d'une seringue", sous: '6 seringues préparées · contrôle indépendant', troisD: true,
    etapes: CAS.map((c, i) => `Seringue ${i + 1}`), sources: ['ANSM, Bonnes pratiques de préparation (2022)', 'recommandations de double contrôle indépendant des préparations injectables'] });
  const K = await kit3d(J, { fond: 0xe6ebee, fov: 28 });
  const Y = 0.95, tab = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.5), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.35 })); tab.position.set(0, Y - 0.015, 0); K.add(tab);
  J.vider('Principe', "<p>Vous êtes le second contrôleur. Pour un contrôle <b>indépendant</b>, vous lisez d'abord le volume <b>sans connaître la valeur attendue</b>, puis vous comparez. Lisez au <b>bord avant du joint noir</b> (côté embout), à hauteur des yeux. Faites tourner la seringue (glisser) pour vérifier l'absence de bulle.</p>");
  /* molette : zoom (pour lire les petites graduations) */
  K.R.domElement.addEventListener('wheel', (e) => { e.preventDefault(); const d = K.cam.position.clone().sub(K.regard), k = e.deltaY > 0 ? 1.12 : 0.89; const n = d.multiplyScalar(k); if (n.length() < 0.05 || n.length() > 0.5) return; K.cam.position.copy(K.regard).add(n); }, { passive: false });
  await J.clic(J.boutons([['go', 'Commencer', true]]).go); let bons = 0;
  for (let i = 0; i < CAS.length; i++) {
    const c = CAS[i]; J.etape(i);
    const sg = seringue({ cap: c.cap, vol: c.reel, bulle: c.bulle, patient: c.patient || 'DURAND Lucie' }); const L = sg.children[0].geometry.parameters.height || 0.07;
    sg.position.set(-0.035, Y + 0.05, 0); K.add(sg); K.o.sg = sg;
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
    J.ok(i); await J.clic(J.boutons([['s', i < CAS.length - 1 ? 'Seringue suivante' : 'Bilan', true]]).s); off(); K.scene.remove(sg);
  }
  return J.bilan(`${bons} décision${bons > 1 ? 's' : ''} juste${bons > 1 ? 's' : ''} sur ${CAS.length}.`, { geste: `double contrôle de ${CAS.length} seringues : ${bons} décisions justes`, extra: '<p class="src">Contrôle indépendant : le second lit sans connaître la valeur attendue, sur la seringue elle-même, et vérifie patient, produit, volume, absence de bulle.</p>' });
}
