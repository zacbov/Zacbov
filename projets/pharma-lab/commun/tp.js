/* Moteur commun des TP 5 à 9 (spectrophotométrie, CCM, contrôle d'environnement, audit BPF, frottis) :
   onglets Missions / Manipulation / Bilan, liste des missions, étapes débloquées l'une après l'autre, journal, erreurs
   comptées (points retirés sur 20), bilan avec rappel et sources, mode guidé, envoi de la note au paquet SCORM.
   Même mise en page que le TP 3 (chimio.css, magistrales.css, reactions.css). */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const fr = (x, d = 2) => (x == null || Number.isNaN(x) ? '—' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
export const lire = (v) => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
export const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const alea = (g) => { let a = g || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const melanger = (arr, r = Math.random) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* TP : { missions, sources, vues: { cle: [nom, sous] }, regarder(cle), demarrer(mission, outils) } */
export function creerTP({ missions, sources, vues = {}, regarder = () => {}, demarrer }) {
  const FAITES = (() => { try { return JSON.parse(localStorage.getItem('labo_' + location.pathname.split('/').pop()) || '{}'); } catch (e) { return {}; } })();
  let E = null, vueCourante = null;
  const T = { get E() { return E; }, FAITES };
  T.guide = () => { const g = $('#guide'); return g ? g.checked : false; };
  T.vue = (k) => { regarder(k); vueCourante = k; const [a, b] = vues[k] || ['', '']; const n = $('#vignetteNom'), s = $('#vignetteSous'); if (n) n.textContent = a; if (s) s.textContent = b;
    $$('.outils-scene button').forEach((x) => x.classList.toggle('actif', x.dataset.vue === k)); };
  T.annonce = (txt, type = '') => { const a = $('#annonce'); if (!a) return; a.textContent = txt; a.className = 'annonce ' + type; a.hidden = false; clearTimeout(T.annonce.t); T.annonce.t = setTimeout(() => { a.hidden = true; }, 4600); };
  T.journal = (txt, ko = false, petit = '') => $('#journal').insertAdjacentHTML('beforeend', `<li class="${ko ? 'ko' : ''}">${txt}${petit ? `<small>${petit}</small>` : ''}</li>`);
  /* erreur : une seule fois par clé ; pts retirés sur 20 */
  /* mission « sans filet » (m.consequences) : l'erreur est notée mais pas signalée ; elle fausse les mesures et le bilan remonte du résultat à sa cause */
  T.erreur = (txt, pourquoi, pts = 2, cle = txt) => { if (!E || E.cles.has(cle)) return false; E.cles.add(cle); E.erreurs.push({ txt, pourquoi, pts }); if (E.m.consequences) { T.journal(txt); return true; }   /* consigné comme un geste ordinaire */ T.journal(txt, true, pourquoi); T.annonce(pourquoi || txt, 'erreur'); return true; };
  T.ouvrir = (o) => { $$('.onglets button').forEach((b) => b.classList.toggle('actif', b.dataset.ong === o)); $$('.volet').forEach((v) => v.classList.toggle('actif', v.dataset.volet === o)); };
  $$('.onglets button').forEach((b) => (b.onclick = () => { if (!b.disabled) T.ouvrir(b.dataset.ong); }));
  $$('.outils-scene button').forEach((b) => (b.onclick = () => { vueCourante = null; T.vue(b.dataset.vue); }));
  /* boutons d'action dans une étape */
  T.boutons = (zone, liste) => { zone.innerHTML = ''; return liste.map((b) => { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = b.t; if (b.cls) x.className = b.cls; x.onclick = () => b.f(x); zone.appendChild(x); return x; }); };
  /* saisie d'une valeur : renvoie une promesse du nombre */
  T.saisie = (zone, label, unite = '') => new Promise((ok) => { const d = document.createElement('div'); d.className = 'saisie'; d.innerHTML = `<label>${label} <input type="text" inputmode="decimal"> ${unite}</label> <button type="button" class="principal">Valider</button>`; zone.appendChild(d);
    const i = d.querySelector('input'), go = () => { const x = lire(i.value); if (Number.isFinite(x)) { d.querySelector('button').disabled = true; i.disabled = true; ok(x); } }; d.querySelector('button').onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; i.focus(); });
  /* étapes : { titre, sous, aide, vue, faire(zone, fin, el) } — fin(texte) passe à la suivante ; renvoie une promesse résolue à la fin */
  T.etapes = (liste) => new Promise((termine) => {
    const zone = $('#mEtapes'); zone.innerHTML = '';
    const els = liste.map((e, i) => { const d = document.createElement('div'); d.className = 'etape' + (i ? ' attente' : ''); d.innerHTML = `<h4>${i + 1}. ${e.titre}<small>${e.sous || ''}</small></h4>${e.aide ? `<p>${e.aide}</p>` : ''}<div class="actions"></div><div class="resultat"></div>`; zone.appendChild(d); return d; });
    let i = 0;
    const suivant = () => { els[i].classList.add('faite'); i++; if (i < els.length) { els[i].classList.remove('attente'); lancerEtape(); els[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else termine(); };
    const lancerEtape = () => { const e = liste[i], el = els[i]; if (e.vue) T.vue(e.vue); let fait = false; Promise.resolve(e.faire(el.querySelector('.actions'), (txt) => { if (fait) return; fait = true; /* un double clic ne saute pas l'étape suivante */ if (txt) el.querySelector('.resultat').innerHTML = txt; suivant(); }, el)).catch((x) => console.error(x)); };
    lancerEtape();
  });
  /* liste des missions (une mission imposée par la séance SCORM : seule affichée) */
  T.liste = () => {
    const exo = window.laboScormExo && missions.some((m) => m.id === window.laboScormExo) ? window.laboScormExo : '';
    $('#listeMissions').innerHTML = missions.filter((m) => !exo || m.id === exo).map((m) => `<button class="mission ${FAITES[m.id] != null ? 'fait' : ''}" data-id="${m.id}"><span class="ic">${m.icone || '◆'}</span><b>${m.titre}</b><span>${m.court || ''}</span>${FAITES[m.id] != null ? `<span class="note">dernière note : ${FAITES[m.id]}/20</span>` : ''}</button>`).join('');
    $$('#listeMissions .mission').forEach((b) => (b.onclick = () => T.lancer(b.dataset.id)));
  };
  T.lancer = async (id) => {
    const m = missions.find((x) => x.id === id); E = { m, r: alea(hash(id + Date.now())), erreurs: [], cles: new Set(), q: {}, debut: Date.now() }; window.__tp = T;
    window.laboScormDebut && window.laboScormDebut();
    $('#mTitre').textContent = m.titre; $('#mResume').innerHTML = m.resume || ''; $('#mRappel').innerHTML = T.guide() && m.rappel ? m.rappel : '';
    $('#journal').innerHTML = ''; $('[data-ong="paillasse"]').disabled = false; T.ouvrir('paillasse');
    await demarrer(m, T); T.terminer();
  };
  T.terminer = (extra = '') => {
    if (!E || E.fini) return; E.fini = true;
    const pts = E.erreurs.reduce((a, e) => a + e.pts, 0), note = Math.max(0, 20 - pts); FAITES[E.m.id] = note;
    try { localStorage.setItem('labo_' + location.pathname.split('/').pop(), JSON.stringify(FAITES)); } catch (e) { /* stockage indisponible */ }
    T.liste(); $('[data-ong="bilan"]').disabled = false;
    $('#bilan').innerHTML = `<div class="bloc"><div class="note">${note}/20</div><p>${E.m.titre}</p>${E.q.resultat ? `<p>${E.q.resultat}</p>` : ''}</div>${E.q.extra || ''}${extra}
      <div class="bloc"><h3>À revoir</h3>${E.erreurs.length ? `<ul>${E.erreurs.map((e) => `<li><b>${e.txt}</b> (−${e.pts}) — ${e.pourquoi}</li>`).join('')}</ul>` : '<p>Aucune erreur.</p>'}</div>
      ${E.m.rappel ? `<div class="bloc"><h3>Rappel</h3>${E.m.rappel}</div>` : ''}<div class="bloc"><h3>Sources</h3><ul>${sources.map((s) => `<li>${s}</li>`).join('')}</ul></div>
      <button class="principal" id="autreMission">Autre mission</button>`;
    $('#autreMission').onclick = () => T.ouvrir('missions');
    window.__tpResultat = { id: E.m.id, note, erreurs: E.erreurs.map((e) => e.txt) };
    if (window.laboScorm) window.laboScorm({ id: E.m.id, titre: E.m.titre, note });
    setTimeout(() => T.ouvrir('bilan'), 900);
  };
  T.liste();
  return T;
}

/* page : bandeau + scène + panneau (même structure que le TP 3) */
export function page({ pastille, couleur, titre, sous, vues }) {
  document.body.innerHTML = `
<header class="bandeau">
  <div class="marque"><span class="pastille" style="background:${couleur}">${pastille}</span><div><h1>${titre}</h1><p>${sous}</p></div></div>
  <nav class="onglets" role="tablist">
    <button role="tab" data-ong="missions" class="actif"><b>1</b> Missions</button>
    <button role="tab" data-ong="paillasse" disabled><b>2</b> Manipulation</button>
    <button role="tab" data-ong="bilan" disabled><b>3</b> Bilan</button>
  </nav>
  <div class="aide-bouton"><label class="interrupteur"><input type="checkbox" id="guide"><span>Mode guidé</span></label> <a class="lien-labo" href="index.html">← Labo</a></div>
</header>
<main>
  <section class="scene" id="scene">
    <div class="vignette"><span class="zone-nom" id="vignetteNom"></span><span class="zone-sous" id="vignetteSous"></span></div>
    <div class="outils-scene">${Object.entries(vues).filter(([, v]) => !v[2]).map(([k, v]) => `<button data-vue="${k}">${v[0]}</button>`).join('')}</div>
    <div class="chargement" id="chargement"><div class="sablier"></div><p>Chargement…</p></div>
    <div class="annonce" id="annonce" hidden></div>
  </section>
  <aside class="panneau">
    <div class="volet actif" data-volet="missions"><div class="consigne"><span class="numero">01</span><div><h2>Choisissez une mission</h2><p>${sous}</p></div></div><div class="missions" id="listeMissions"></div></div>
    <div class="volet" data-volet="paillasse"><div class="consigne"><span class="numero">02</span><div><h2 id="mTitre">Manipulation</h2><p id="mResume"></p></div></div><div class="rappel" id="mRappel"></div><div id="mEtapes" class="etapes-rx"></div><div class="journal"><h3>Journal</h3><ol id="journal"></ol></div></div>
    <div class="volet" data-volet="bilan"><div class="consigne"><span class="numero">03</span><div><h2>Bilan</h2><p>Note, erreurs commentées, rappel et sources.</p></div></div><div id="bilan" class="bilan"></div></div>
  </aside>
</main>`;
}
