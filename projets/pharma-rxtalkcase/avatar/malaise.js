/* Malaise vagal après la vaccination — mini-jeu de prise en charge, le patient 3D réagit en direct.
   Le patient pâlit, transpire et vacille ; l'étudiant doit réagir vite (l'allonger), surélever les jambes en les tirant
   à la souris (le patient 3D lève les jambes), examiner (pouls, peau, respiration, lèvres, tension), distinguer le malaise
   vagal d'une anaphylaxie, puis surveiller et relever progressivement.
   Repères : Vaccination Info Service (« Symptômes comparés de l'anaphylaxie et de la réaction vagale ») ;
   CDC, « Preventing and Managing Adverse Reactions » (observation 15 min, patient assis ou allongé, 80 % des syncopes dans les 15 min).
   ouvrirMalaiseVagal(hote, A, { femme, prenom }) → Promise<{ ok, erreurs, geste, msg }> */

const fr = (x) => String(x).replace('.', ',');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

export function ouvrirMalaiseVagal(hote, A, o = {}) {
  return new Promise((fini) => {
    const il = o.femme ? 'elle' : 'il', Il = o.femme ? 'Elle' : 'Il', le = o.femme ? 'la' : 'le', patient = o.femme ? 'la patiente' : 'le patient';
    const erreurs = [], faits = [], vus = new Set(); let pouls = 48, ta = '92/58', pale = 0, fermé = false, chute = false;
    const box = document.createElement('div'); box.className = 'mv';
    box.innerHTML = `<style>
      .mv{position:absolute;right:0;top:0;bottom:0;width:min(400px,46%);z-index:7;background:#f6f1e6;border-left:2px solid #1d1b18;display:flex;flex-direction:column;font:14px/1.4 system-ui,sans-serif;color:#1d1b18;pointer-events:auto;box-shadow:-8px 0 24px #0002}
      @media (max-width:700px){.mv{width:100%;top:auto;height:56%;border-left:0;border-top:2px solid #1d1b18}}
      .mv header{background:#1d1b18;color:#f6f1e6;padding:.5rem .75rem;display:flex;align-items:baseline;gap:.5rem}
      .mv header b{font-family:Georgia,serif;font-size:1.08rem;font-weight:600}.mv header span{font:11px ui-monospace,Menlo,monospace;opacity:.7;margin-left:auto}
      .mv .vit{display:flex;gap:.35rem;padding:.45rem .75rem;background:#fffaf0;border-bottom:1px solid #1d1b1822;font:12px ui-monospace,Menlo,monospace}
      .mv .vit div{flex:1;border:1px solid #1d1b1830;border-radius:3px;padding:.2rem .35rem;background:#fff}.mv .vit i{display:block;font-style:normal;font-size:10px;opacity:.6}
      .mv .vit b{font-size:15px}.mv .vit .alerte b{color:#b03a2e}
      .mv .corps{flex:1;overflow:auto;padding:.6rem .75rem;display:flex;flex-direction:column;gap:.5rem}
      .mv h3{margin:0;font-family:Georgia,serif;font-size:1.02rem;font-weight:600}.mv h3 small{font:11px ui-monospace,monospace;color:#7a6f60;margin-left:.35rem}
      .mv p{margin:0}.mv .dit{font-family:Georgia,serif;font-style:italic;background:#fff;border-left:3px solid #d98e2b;padding:.35rem .55rem}
      .mv .ch{display:flex;flex-direction:column;gap:.3rem}.mv .ch button,.mv .act button{text-align:left;border:1.5px solid #1d1b18;background:#fffdf8;border-radius:4px;padding:.4rem .6rem;cursor:pointer;font:inherit;font-size:13.5px}
      .mv .ch button:hover{background:#fbefd9}.mv .ch button:disabled{opacity:.45;cursor:default}
      .mv .ch button.ok{background:#e3f1ea;border-color:#2f6f5e}.mv .ch button.ko{background:#fbe5df;border-color:#b03a2e}
      .mv .act{display:flex;gap:.35rem;flex-wrap:wrap}.mv .act button.pr{background:#2f6f5e;color:#fff;border-color:#2f6f5e}.mv .act button:disabled{opacity:.4}
      .mv .msg{font-size:13px;padding:.35rem .5rem;border-radius:3px}.mv .msg.ko{background:#fbe5df;color:#8c2a20}.mv .msg.ok{background:#e3f1ea;color:#23574a}.mv .msg.info{background:#fff3dc;color:#6b4a12}
      .mv .chrono{height:6px;background:#1d1b1815;border-radius:3px;overflow:hidden}.mv .chrono i{display:block;height:100%;background:#d98e2b;width:100%}
      .mv .rap{position:relative;height:150px;background:#fff;border:1.5px solid #1d1b18;border-radius:4px;touch-action:none;cursor:ns-resize;user-select:none}
      .mv .rap svg{position:absolute;inset:0;width:100%;height:100%}
      .mv .exa{display:grid;grid-template-columns:1fr 1fr;gap:.3rem}.mv .exa button{border:1.5px solid #1d1b18;background:#fffdf8;border-radius:4px;padding:.35rem .45rem;cursor:pointer;font:inherit;font-size:12.5px;text-align:left}
      .mv .exa button.vu{background:#eef4f7;border-color:#3b6b8a}
      .mv .fiche{font:12px/1.5 ui-monospace,Menlo,monospace;background:#1d1b18;color:#e7f1ea;padding:.45rem .55rem;border-radius:4px;white-space:pre-wrap;min-height:3em}
      .mv table{border-collapse:collapse;font-size:12px}.mv td,.mv th{border:1px solid #1d1b1830;padding:.2rem .35rem;vertical-align:top}.mv th{background:#1d1b18;color:#fff;font-weight:500}
      .mv .src{font:11px ui-monospace,monospace;color:#7a6f60}
    </style>
    <header><b>Malaise après la vaccination</b><span>prise en charge</span></header>
    <div class="vit"><div class="vp"><i>pouls</i><b>—</b></div><div class="vt"><i>tension</i><b>—</b></div><div class="vc"><i>conscience</i><b>—</b></div></div>
    <div class="corps"></div>`;
    hote.appendChild(box);
    const corps = box.querySelector('.corps'), $ = (s) => box.querySelector(s);
    const cam = A.camera, cv = A.renderer && A.renderer.domElement;
    const decale = () => { if (!cam || !cv) return; const W = cv.clientWidth, H = cv.clientHeight, w = box.offsetWidth; if (w < W * 0.9) cam.setViewOffset(W, H, w / 2, 0, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); };
    const LOIN = box.offsetWidth < (cv ? cv.clientWidth : 1e4) * 0.9 ? 2.0 : 1.1;
    decale(); const ro = new ResizeObserver(decale); ro.observe(box);
    const vit = (p, t, c) => { if (p != null) { $('.vp b').textContent = p + '/min'; $('.vp').classList.toggle('alerte', p < 55); } if (t) { $('.vt b').textContent = t; $('.vt').classList.toggle('alerte', +t.split('/')[0] < 100); } if (c) $('.vc b').textContent = c; };
    const dire = (txt, emo = 'fatigue') => { try { A.emotion = emo; A.say(txt, { emotion: emo }); } catch (e) {} };
    const etape = (titre, sous, html) => { corps.innerHTML = `<h3>${titre}<small>${sous || ''}</small></h3>${html}`; corps.scrollTop = 0; };
    const msg = (cls, t) => { let m = corps.querySelector('.msg.dern'); if (!m) { m = document.createElement('p'); corps.appendChild(m); } m.className = 'msg dern ' + cls; m.innerHTML = t; };
    const faute = (t) => { erreurs.push(t); };
    let anim = 0; const paleur = (cible, ms) => { const a0 = pale, t0 = performance.now(), id = ++anim; const f = () => { if (id !== anim || fermé) return; const k = Math.min(1, (performance.now() - t0) / ms); pale = a0 + (cible - a0) * k; try { A.paleur(pale); } catch (e) {} if (k < 1) requestAnimationFrame(f); }; f(); };
    const choix = (opts, onPick) => { const d = document.createElement('div'); d.className = 'ch'; for (const op of opts) { const b = document.createElement('button'); b.innerHTML = op.t; b.onclick = () => onPick(op, b, d); d.appendChild(b); } corps.appendChild(d); return d; };
    const fermer = (res) => { if (fermé) return; fermé = true; ro.disconnect(); try { cam.clearViewOffset(); cam.updateProjectionMatrix(); } catch (e) {} box.remove(); fini(res); };

    /* ---------- 1. le malaise survient : réagir vite ---------- */
    paleur(1, 5000); vit(null, null, 'vacille');
    dire(o.femme ? "Oh… je ne me sens pas bien… j'ai chaud, j'ai la tête qui tourne… je vois des petites taches…" : "Oh… je ne me sens pas bien… j'ai chaud, la tête me tourne… je vois flou…");
    etape('1 · Réagir', 'quelques secondes', `<p class="dit">« Je ne me sens pas bien… ça tourne… »</p><p>${Il} est pâle, couvert de sueurs, et vacille sur sa chaise. Que faites-vous <b>tout de suite</b> ?</p><div class="chrono"><i></i></div>`);
    const D = 12000, t0 = performance.now(); let reagi = false;
    const tic = () => { if (reagi || fermé) return; const k = 1 - (performance.now() - t0) / D; const i = corps.querySelector('.chrono i'); if (i) i.style.width = Math.max(0, k * 100) + '%'; if (k <= 0) syncope('délai'); else requestAnimationFrame(tic); }; tic();
    const syncope = (raison) => {
      if (reagi) return; reagi = true; chute = true;
      faute(raison === 'délai' ? `${Il} a perdu connaissance avant d'être allongé${o.femme ? 'e' : ''} : il faut ${le} mettre au sol immédiatement, avant la chute (risque de traumatisme crânien).` : `Le faire se lever ou marcher aggrave la baisse de tension : ${il} perd connaissance et chute (risque de traumatisme crânien).`);
      try { A.allonger(true, 0, LOIN); } catch (e) {} vit(46, '84/52', 'perte de connaissance brève');
      etape('1 · Réagir', 'trop tard', `<p class="msg ko"><b>Syncope.</b> ${Il} perd connaissance quelques secondes et glisse au sol. Vous ${le} rattrapez de justesse et ${le} laissez allongé${o.femme ? 'e' : ''} sur le dos.</p>`);
      setTimeout(jambes, 2600);
    };
    const c1 = choix([
      { k: 'sol', t: "L'allonger au sol, en l'accompagnant pour éviter la chute" },
      { k: 'air', t: "Lui proposer de se lever pour aller prendre l'air" },
      { k: 'adre', t: "Courir chercher la trousse d'urgence (adrénaline)" },
      { k: 'eau', t: "Lui faire boire un verre d'eau sucrée" },
    ], (op, b, d) => {
      if (reagi) return;
      if (op.k === 'sol') { reagi = true; b.classList.add('ok'); [...d.children].forEach((x) => (x.disabled = true)); faits.push('allonge immédiatement le patient au sol'); try { A.allonger(true, 0, LOIN); } catch (e) {} vit(48, null, 'consciente, ralentie'); msg('ok', "Bien : allongé, il ne risque plus de tomber. La position couchée corrige déjà en partie la baisse de tension."); setTimeout(jambes, 2200); return; }
      if (op.k === 'air') { b.classList.add('ko'); b.disabled = true; syncope('air'); return; }
      b.classList.add('ko'); b.disabled = true;
      if (op.k === 'adre') { faute("Ne jamais laisser seul un patient qui fait un malaise : on reste, on l'allonge, et on appelle un collègue. L'adrénaline se décide après l'examen (signes d'anaphylaxie)."); msg('ko', "Vous ne pouvez pas le laisser seul : il risque de tomber. Faites apporter la trousse par un collègue et occupez-vous de lui."); }
      if (op.k === 'eau') { faute("Pas de boisson à un patient en train de faire un malaise (conscience altérée : risque de fausse route) ; la priorité est la position."); msg('ko', "Pas maintenant : sa conscience baisse, il pourrait s'étouffer. La priorité, c'est la position."); }
    });

    /* ---------- 2. surélever les jambes (glisser vers le haut) ---------- */
    function jambes() {
      if (fermé) return; dire(o.femme ? "Mmh… qu'est-ce qui m'arrive…" : "Mmh… qu'est-ce qui se passe…");
      etape('2 · Surélever les jambes', 'glissez vers le haut', `<p>Tirez les jambes ${o.femme ? 'de la patiente' : 'du patient'} vers le haut (cliquez et glissez dans le cadre), puis maintenez-les.</p>
        <div class="rap"><svg viewBox="0 0 300 150"><line x1="30" y1="128" x2="285" y2="128" stroke="#1d1b18" stroke-width="1.5"/>
          <path d="M150 128 A120 120 0 0 0 30 128" fill="none" stroke="#1d1b1822" stroke-width="16"/>
          <path class="zone" fill="none" stroke="#2f6f5e55" stroke-width="16"/>
          <g class="pat"><circle cx="262" cy="118" r="9" fill="#e8c9ad" stroke="#1d1b18"/><rect x="160" y="112" width="92" height="16" rx="7" fill="#58616b"/></g>
          <g class="leg"><rect x="40" y="114" width="120" height="13" rx="6" fill="#3b4652"/><rect x="34" y="110" width="12" height="20" rx="3" fill="#1d1b18"/></g>
          <text class="ang" x="150" y="28" text-anchor="middle" font-family="ui-monospace,monospace" font-size="18" fill="#1d1b18">0°</text></svg></div>
        <div class="act"><button class="pr" disabled>Maintenir ainsi</button></div>`);
      const svg = corps.querySelector('.rap svg'), leg = svg.querySelector('.leg'), ang = svg.querySelector('.ang'), bt = corps.querySelector('.act button');
      const arc = (a0, a1) => { const p = (a) => [150 - 120 * Math.cos(a * Math.PI / 180), 128 - 120 * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A120 120 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
      svg.querySelector('.zone').setAttribute('d', arc(30, 50));
      let a = 0, glisse = false, y0 = 0, a0 = 0;
      const pose = (v) => { a = Math.max(0, Math.min(85, v)); leg.setAttribute('transform', `rotate(${a} 160 120)`); ang.textContent = Math.round(a) + '°'; ang.setAttribute('fill', a >= 30 && a <= 50 ? '#2f6f5e' : '#1d1b18'); try { A.stage.jambes = a * Math.PI / 180; } catch (e) {} bt.disabled = a < 5; };
      const rap = corps.querySelector('.rap');
      rap.onpointerdown = (e) => { glisse = true; y0 = e.clientY; a0 = a; rap.setPointerCapture(e.pointerId); };
      rap.onpointermove = (e) => { if (glisse) pose(a0 + (y0 - e.clientY) * 0.75); };
      rap.onpointerup = () => { glisse = false; };
      box.__jambes = pose;
      bt.onclick = () => {
        if (a < 25) { msg('ko', `${Math.round(a)}° : pas assez. Levez les jambes franchement (environ 45°, par exemple posées sur une chaise) pour ramener le sang vers le cœur et le cerveau.`); if (!vus.has('jbas')) { vus.add('jbas'); faute('Jambes insuffisamment surélevées au premier essai (viser environ 45°).'); } return; }
        if (a > 60) { msg('ko', `${Math.round(a)}° : trop haut, c'est inconfortable et intenable sans gain. Environ 45° suffisent.`); if (!vus.has('jhaut')) { vus.add('jhaut'); faute('Jambes trop levées au premier essai (viser environ 45°).'); } return; }
        rap.onpointerdown = null; bt.disabled = true; faits.push(`surélève les jambes à ${Math.round(a)}°`);
        pouls = 54; ta = '98/62'; vit(pouls, ta, 'reprend ses esprits'); paleur(0.8, 4000);
        msg('ok', `Jambes à ${Math.round(a)}° : le retour veineux remonte la tension, ${il} reprend des couleurs.`);
        dire(o.femme ? "Ça… ça va un peu mieux…" : "Ça va… un peu mieux…");
        setTimeout(examen, 2200);
      };
      pose(0);
    }

    /* ---------- 3. examiner ---------- */
    const EXA = {
      conscience: ['Conscience', `répond aux questions, encore un peu lent${o.femme ? 'e' : ''} ; se souvient de la piqûre`],
      pouls: ['Pouls (radial)', () => `${pouls}/min, RÉGULIER, un peu faible  → bradycardie`],
      peau: ['Peau', 'pâle, moite, sueurs froides ; PAS d\'urticaire, PAS de démangeaisons'],
      resp: ['Respiration', 'calme, régulière ; PAS de sifflement, PAS de toux, PAS de gêne'],
      levres: ['Lèvres et gorge', 'pas de gonflement des lèvres ni de la langue ; voix normale'],
      ta: ['Tension', () => `${ta} mmHg  → basse, transitoire`],
      ventre: ['Nausées ?', '« un peu mal au cœur » ; pas de douleur abdominale, pas de diarrhée'],
    };
    function examen() {
      if (fermé) return;
      etape('3 · Examiner', 'cliquez pour examiner', `<p>Qu'est-ce qui distingue ce malaise d'une réaction allergique grave ? Examinez avant de conclure.</p><div class="exa"></div><div class="fiche">surveillance — ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}\n</div><div class="act"><button class="pr" disabled>Conclure</button></div>`);
      const g = corps.querySelector('.exa'), fi = corps.querySelector('.fiche'), bt = corps.querySelector('.act button');
      for (const [k, [lab, val]] of Object.entries(EXA)) { const b = document.createElement('button'); b.textContent = lab; b.onclick = () => { if (b.classList.contains('vu')) return; b.classList.add('vu'); vus.add(k); fi.textContent += `${lab.padEnd(16, ' ')}${typeof val === 'function' ? val() : val}\n`; bt.disabled = !(vus.has('pouls') && (vus.has('peau') || vus.has('resp'))); }; g.appendChild(b); }
      bt.onclick = () => { const n = ['pouls', 'peau', 'resp', 'levres', 'ta'].filter((k) => vus.has(k)); if (!vus.has('resp') || !vus.has('peau')) faute("Examen incomplet : vérifier la peau (urticaire ?) ET la respiration (sifflement ?) avant d'écarter une anaphylaxie."); faits.push('examine : ' + [...vus].filter((k) => EXA[k]).map((k) => EXA[k][0].toLowerCase()).join(', ')); conclure(); };
    }

    /* ---------- 4. conclure ---------- */
    function conclure() {
      etape('4 · Conclure', '', `<p>D'après votre examen, de quoi s'agit-il ?</p>`);
      let rate = 0;
      choix([
        { k: 'vagal', t: '<b>Malaise vagal</b> : surveiller allongé, jambes surélevées' },
        { k: 'ana', t: '<b>Anaphylaxie</b> : adrénaline IM dans la face antérolatérale de la cuisse, appeler le 15' },
        { k: 'hypo', t: '<b>Hypoglycémie</b> : resucrer' },
      ], (op, b, d) => {
        if (op.k === 'vagal') { b.classList.add('ok'); [...d.children].forEach((x) => (x.disabled = true)); faits.push('conclut à un malaise vagal'); msg('ok', `Oui : pâleur et sueurs <b>sans</b> urticaire, pouls <b>lent et régulier</b>, respiration calme, survenue juste après la piqûre. Une anaphylaxie donnerait plutôt un pouls <b>rapide</b>, des signes cutanés (urticaire, œdème) ou respiratoires (sifflement, gêne).`); setTimeout(surveiller, 3800); return; }
        b.classList.add('ko'); b.disabled = true; rate++;
        if (op.k === 'ana') { faute("Adrénaline proposée à tort : pas d'urticaire, pas d'œdème, pas de sifflement, et un pouls lent (l'anaphylaxie donne une tachycardie)."); msg('ko', "Non : rien ne l'évoque ici. Dans l'anaphylaxie, le pouls est <b>rapide</b>, avec urticaire, œdème des lèvres ou de la langue, sifflement ou gêne respiratoire. En cas de doute réel, l'adrénaline IM reste le bon réflexe, mais ce tableau-là est vagal."); }
        if (op.k === 'hypo') { faute("Hypoglycémie évoquée sans argument (pas de diabète traité, survenue immédiate après la piqûre) ; au moindre doute : glycémie capillaire avant de resucrer."); msg('ko', "Peu probable : pas de diabète traité et survenue juste après la piqûre. Au moindre doute, on contrôle d'abord la glycémie capillaire."); }
      });
    }

    /* ---------- 5. surveiller, puis relever progressivement ---------- */
    async function surveiller() {
      etape('5 · Surveiller', '15 minutes en accéléré', `<p>${Il} reste allongé${o.femme ? 'e' : ''}, jambes surélevées. Vous restez à côté et notez l'évolution.</p><div class="fiche"></div>`);
      const fi = corps.querySelector('.fiche'); paleur(0.05, 7000);
      const pas = [[2, 58, '102/64', 'bien réveillé'], [5, 64, '108/68', 'reprend des couleurs'], [10, 70, '114/72', 'se sent mieux'], [15, 72, '118/74', 'normal']];
      for (const [mn, p, t, c] of pas) { if (fermé) return; await attendre(1700); pouls = p; ta = t; vit(p, t, c); fi.textContent += `+${String(mn).padStart(2, ' ')} min   pouls ${p}/min   TA ${t}   ${c}\n`; }
      dire(o.femme ? "Ça va beaucoup mieux, merci. J'ai eu un coup de chaud, ça m'arrive parfois avec les piqûres." : "Ça va beaucoup mieux, merci. Ça m'était déjà arrivé, avec les prises de sang…", 'neutre');
      corps.insertAdjacentHTML('beforeend', `<p>${Il} va mieux. Et maintenant ?</p>`);
      choix([
        { k: 'prog', t: "L'asseoir doucement, puis le garder encore en observation avant qu'il se relève et parte" },
        { k: 'part', t: "Il va bien : il peut se relever et repartir en voiture tout de suite" },
        { k: 'debout', t: "Le remettre debout d'un coup pour vérifier qu'il tient" },
      ], (op, b, d) => {
        if (op.k !== 'prog') { b.classList.add('ko'); b.disabled = true; faute(op.k === 'part' ? "Départ trop rapide : relever progressivement et garder le patient en observation jusqu'à disparition complète des symptômes ; pas de conduite immédiate." : 'Relever d\'un coup expose à un nouveau malaise : allongé, puis assis, puis debout, par étapes.'); msg('ko', op.k === 'part' ? 'Trop tôt : il risque de refaire un malaise au volant. On relève par étapes et on prolonge l\'observation.' : 'Le passage brutal à la station debout peut redéclencher le malaise : allongé, puis assis, puis debout.'); return; }
        b.classList.add('ok'); [...d.children].forEach((x) => (x.disabled = true)); faits.push('surveille 15 min puis relève progressivement (assis puis debout)');
        try { A.stage.jambes = 0; } catch (e) {} setTimeout(() => { try { A.allonger(false); A.paleur(0); } catch (e) {} bilan(); }, 1400);
      });
    }

    /* ---------- bilan ---------- */
    function bilan() {
      const ok = erreurs.length === 0;
      etape('Bilan', ok ? 'sans erreur' : erreurs.length + ' erreur' + (erreurs.length > 1 ? 's' : ''), `
        ${ok ? '<p class="msg ok">Prise en charge exemplaire : position, examen ciblé, bon diagnostic, surveillance.</p>' : '<p class="msg ko">' + erreurs.map((e) => '• ' + e).join('<br>') + '</p>'}
        <table><tr><th></th><th>Malaise vagal</th><th>Anaphylaxie</th></tr>
          <tr><td>Quand</td><td>pendant ou juste après la piqûre</td><td>dans les 15 min</td></tr>
          <tr><td>Peau</td><td>pâleur, sueurs, sans urticaire</td><td>urticaire, démangeaisons, œdème</td></tr>
          <tr><td>Respiration</td><td>calme, parfois lente</td><td>toux, sifflement, gêne, stridor</td></tr>
          <tr><td>Pouls</td><td><b>lent</b>, régulier</td><td><b>rapide</b>, hypotension</td></tr>
          <tr><td>Allongé</td><td>se corrige jambes surélevées</td><td>ne se corrige pas : adrénaline IM</td></tr></table>
        <p class="src">Prévention : vacciner assis, garder le patient 15 minutes en observation (80 % des syncopes surviennent dans ce délai).<br>Sources : Vaccination Info Service, « Symptômes comparés de l'anaphylaxie et de la réaction vagale » ; CDC, « Preventing and Managing Adverse Reactions ».</p>
        <div class="act"><button class="pr">Terminer</button></div>`);
      corps.querySelector('.act button').onclick = () => fermer({ ok, erreurs, chute,
        geste: `prend en charge un malaise vagal après la vaccination : ${faits.join(' ; ')}${erreurs.length ? ' — erreurs : ' + erreurs.join(' ') : ''}`,
        msg: ok ? 'Malaise vagal bien pris en charge.' : 'Malaise vagal : ' + erreurs.length + ' erreur(s), voir le bilan.' });
    }
    box.__test = { jambes: (deg) => box.__jambes && box.__jambes(deg), erreurs, faits };
  });
}
