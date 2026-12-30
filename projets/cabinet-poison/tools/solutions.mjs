// Écrit une fiche solution par affaire : solutions/*.html et *.pdf. À lancer avec « node tools/solutions.mjs ».
// Les rapprochements et les réponses viennent directement des affaires : ils ne peuvent pas s'écarter du jeu.
// Seuls les gestes sont écrits ici ; le script s'arrête si leur nombre ne correspond plus aux étapes de l'examen.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { AFFAIRES } from '../client/affaires/index.js'
const POS = JSON.parse(fs.readFileSync(new URL('./solutions-plans.json', import.meta.url)))   // positions relevées dans les décors
const code = fs.readFileSync('client/examen.js', 'utf8')

/* LES GESTES, étape par étape : une phrase par consigne de l'examen. */
const GESTES = {
  tiroir: ['Tirez le tiroir vers vous.', 'Soulevez le double fond en glissant vers le haut.', 'Cliquez trois fois sur le cahier, pour aller jusqu’à la dernière page.'],
  poches: ['Cliquez sur les trois poches : les deux du bas, puis celle de la poitrine, à gauche. L’agenda est dans cette dernière.', 'Tournez l’agenda jusqu’à ce qu’il soit bien face à vous, puis lâchez.'],
  marmite: ['Faites des ronds dans l’eau jusqu’à remplir la jauge.', 'Frottez tout le fond avec la spatule, par des allers-retours.'],
  porte_derobee: ['Cliquez sur le tome du **Littré « Q à Z »**. Il est rangé avant « I à P » : c’est le loquet. La bibliothèque s’ouvre sur la seconde pièce.'],
  etuve: ['Tirez la porte sur le côté.', 'Tournez un peu le thermomètre. Il indique 37,5 degrés.', 'Inclinez le tube vers l’avant ou l’arrière, puis lâchez.'],
  champignons: ['Regardez les quatre champignons, l’un après l’autre. Pour chacun : tournez-le un peu de côté, puis montrez le dessous, jusqu’à voir ✓ sur son bouton.', 'Choisissez **II** et **IV**, dans l’ordre que vous voulez : l’amanite phalloïde et l’amanite tue-mouches.', 'Choisissez **Amanite phalloïde**.'],
  reactifs: ['Cliquez sur les trois couvercles, de gauche à droite.', 'Choisissez **Lactose et tournesol**. Deux boîtes rougissent, la troisième reste bleue.', 'Remuez en faisant des ronds, jusqu’à voir les flocons blancs.'],
  liasse: ['Cliquez sur les trois factures, une par une.', 'Cliquez sur les cartes de visite.', 'Relevez les feuilles vers vous, puis lâchez.'],
  verres: ['Inclinez les verres vers l’avant ou l’arrière, puis lâchez.', 'Frottez tout le fond du verre avec la spatule.'],
  robinet: ['Tournez le robinet **le plus à gauche** : c’est le seul qui soit ouvert.', 'Cliquez sur la boîte d’allumettes.'],
  coiffeuse: ['Cliquez sur la **petite clé de laiton**, cachée sous le bord du marbre, à gauche.', 'Tirez le tiroir vers vous.', 'Cliquez sur la feuille de papier, sous les tubes.', 'Redressez la feuille face à vous, puis lâchez.'],
  cendres: ['Frottez toute la surface avec la spatule, jusqu’à dégager le papier.'],
  livret: ['Ouvrez la couverture en glissant vers la gauche.', 'Redressez le livret face à vous, puis lâchez.', 'Passez le chiffon sur tout le rectangle de poussière.'],
  pate: ['Faites tourner l’assiette sur elle-même.', 'Choisissez **Vinaigre fort**. La pâte mousse : c’est du bicarbonate.', 'Cliquez sur la coupelle de braises.'],
  lait: ['Faites des ronds dans le bol jusqu’à remplir la jauge.', 'Penchez le bol sur le côté.', 'Choisissez **Vinaigre fort**. L’éclat du plafond mousse, la poudre ne bouge pas.'],
  malachite: ['Soulevez le couvercle.', 'Cliquez sur les **cinq grumeaux blancs et mats**. Laissez les éclats blonds, qui sont de la gomme.', 'Cliquez sur la coupelle de braises. Cela sent l’ail : c’est de l’arsenic.'],
  testament: ['Soulevez le sous-main en glissant vers le haut.', 'Redressez la feuille face à vous, puis lâchez.', 'Cliquez sur les trois billets, un par un.'],
  marsh: ['Penchez le flacon d’acide sur l’entonnoir.', 'Choisissez **Rien : zinc et acide seuls**. On vérifie d’abord que l’appareil est propre.', 'Attrapez la soucoupe et tenez-la dans la flamme jusqu’à remplir la jauge, puis lâchez. Elle reste blanche.', 'Même geste avec la deuxième. Un miroir noir apparaît.', 'Même geste avec la troisième, un peu plus longtemps. Il ne vient qu’une ombre.', 'Même geste avec la quatrième. Elle reste blanche.', 'Choisissez **Chlorure de soude**.'],
  cave: ['Soulevez la brique du milieu en glissant vers le haut.', 'Frottez toute la terre avec la spatule.', 'Cliquez sur le bigoudi.', 'Faites faire un demi-tour au morceau de tissu, vers la gauche ou la droite, puis lâchez. L’étiquette est au dos.'],
  commode: ['Tirez le tiroir du bas vers vous.', 'Cliquez sur le linge à rayures vertes.', 'Redressez le pantalon face à vous, puis lâchez.', 'Soulevez le couvercle de l’écrin.'],
  buvard: ['Redressez le miroir en glissant vers le haut.', 'Choisissez **Le docteur**.'],
  cicatrice: ['Tournez la vis jusqu’à ce que l’image soit nette.', 'Cliquez sur les trois lames, en gardant celle de droite (« Cave ») pour la fin.', 'Choisissez **Une cicatrice**.'],
  willcox: ['Penchez le flacon au-dessus de la capsule de droite.', 'Choisissez **Réactif des alcaloïdes**. La capsule vire au violet.', 'Choisissez **Des billes**.'],
  crise: ['Cliquez sur les feuillets dans cet ordre : **Minuit moins dix**, **J’ai traversé la rue**, **Il lui a fait avaler deux pilules**, **Son corps s’est tendu en arc**, **On l’a retourné**.', 'Choisissez **Raideur tétanique** (planche III).'],
  valise: ['Soulevez le couvercle en glissant vers le haut.', 'Cliquez sur le programme, le crayon et la bourse.', 'Tournez l’étui : il est vide.'],
  trajet: ['Choisissez **L’express** : l’omnibus est parti, et la malle de nuit arrive trop tard.', 'Faites glisser le pion de Londres vers Stafford, le long de la voie.', 'Faites-le glisser de Stafford vers Rugeley.', 'Choisissez **10 h 15**.'],
  polices: ['Cliquez sur les trois polices, une par une, en commençant par celle du dessus.', 'Cliquez sur les deux faire-part bordés de noir, de chaque côté.', 'Choisissez **13** : seule la police d’Ann, 13 000 livres, a été payée.', 'Soulevez le couvercle du coffret en glissant vers le haut.'],
  bocal: ['Faites tourner le bocal sur lui-même.', 'Cliquez sur la petite fente noire, sur le dessus.', 'Soulevez la vessie en glissant vers le haut.', 'Choisissez **Une lame**.', 'Soulevez la seconde vessie de la même façon.'],
  cuivre: ['Faites descendre la lame de gauche dans le verre.', 'Faites descendre la lame de droite dans l’autre verre.', 'Remontez la lame de droite : elle est devenue violacée.', 'Choisissez **La chauffer dans un tube**.', 'Amenez le tube vers la gauche, au-dessus de la flamme.', 'Choisissez **Antimoine** : il n’y a pas d’anneau blanc.'],
  tsf: ['Cliquez sur les écouteurs, à droite.', 'Choisissez **M. Robinson et son fils**.', 'Tapez **ROBINSON** en morse, n’importe où dans l’image : appui bref pour un point, appui long pour un trait. En cas d’erreur, seule la lettre en cours est à refaire.'],
}
/* OÙ SE TROUVE CHAQUE PIÈCE, et les passages à dessiner sur le plan : [axe, position, centre]. */
const PIECES = { girard: { salon: 'Salon', arriere: 'Pièce cachée' }, noziere: { cuisine: 'Cuisine', sejour: 'Salle à manger', chambre: 'Chambre des parents', fille: 'Chambre de Violette' }, lafarge: { chambre: 'Chambre de Charles', salon: 'Petit salon', cuisine: 'Cuisine', labo: 'Salle des moines' }, crippen: { chambre: 'Chambre', salon: 'Salon', cave: 'Cave à charbon', labo: 'Laboratoire', poste: 'Poste de TSF' }, palmer: { chambre: 'Chambre dix', salon: 'Salle de l’auberge', cabinet: 'Cabinet de Palmer', labo: 'Office' } }
const PASSAGES = { girard: [['z', 0, -1.15]], noziere: [['z', -2.5, .35], ['z', .6, -1.2], ['z', .6, 1.35]], lafarge: [['z', -1.5, .95], ['z', 2.3, .95], ['x', 1.9, .4]], crippen: [['z', -1.7, .95], ['z', 2.1, .95], ['x', 1.9, .2], ['z', 2.1, 3.05]], palmer: [['z', -1.7, 1.05], ['z', 2.4, 1.05], ['x', 1.9, .35]] }
/* L'ordre conseillé (celui du dossier, sauf ici). */
const ORDRE = { noziere: ['verres', 'buffet', 'cuisiniere', 'poele', 'coiffeuse'], lafarge: ['boite', 'chevet', 'ecritoire', 'pate', 'marsh'], crippen: ['bureau', 'commode', 'cave', 'microscope', 'extrait', 'tsf'], palmer: ['carte', 'chevet', 'valise', 'bureau', 'bocal', 'cuivre'] }
const TEINTES = { girard: '#8a4a22', noziere: '#35608a', lafarge: '#17694c', crippen: '#a03448', palmer: '#5a3f7a' }
const ROMAIN = ['I', 'II', 'III', 'IV', 'V', 'VI']

const propre = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), gras = t => propre(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
const consignes = ex => { const i = code.search(new RegExp('\\n    ' + ex + '\\(\\) \\{')); if (i < 0) throw new Error('examen introuvable : ' + ex); const j = code.slice(i + 10).search(/\n    \},\n/); return [...code.slice(i, i + 10 + j).matchAll(/consigne: '([^']+)'/g)].map(m => m[1]) }
const police = (nom, p, s = 'normal') => `@font-face{font-family:"${nom}";font-style:${s};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-400-${s}.woff2`).toString('base64')}) format("woff2")}`
const MORSE = { R: '.-.', O: '---', B: '-...', I: '..', N: '-.', S: '...' }

function plan(a, liste) {
  const P = POS[a.id], Z = Object.entries(P.plan).filter(([, z]) => z?.x0 !== undefined), k = 58, x0 = Math.min(...Z.map(z => z[1].x0)), x1 = Math.max(...Z.map(z => z[1].x1)), z0 = Math.min(...Z.map(z => z[1].z0)), z1 = Math.max(...Z.map(z => z[1].z1)), X = x => (x - x0) * k + 10, Y = z => (z - z0) * k + 10
  let s = `<svg viewBox="0 0 ${(x1 - x0) * k + 20} ${(z1 - z0) * k + 20}" role="img" aria-label="Plan">`
  for (const [n, z] of Z) s += `<rect x="${X(z.x0)}" y="${Y(z.z0)}" width="${(z.x1 - z.x0) * k}" height="${(z.z1 - z.z0) * k}" class="mur"/>`
  for (const [axe, f, c] of PASSAGES[a.id]) s += axe === 'z' ? `<rect x="${X(f) - 8}" y="${Y(c - .42)}" width="16" height="${.84 * k}" class="porte"/>` : `<rect x="${X(c - .42)}" y="${Y(f) - 5}" width="${.84 * k}" height="10" class="porte"/>`
  const pris = liste.map((o, i) => { const q = P.points.find(p => p.id === o.id); return { i, x: X(q.x), y: Y(q.z) } })
  for (let t = 0; t < 40; t++) for (const p of pris) for (const q of pris) if (p !== q) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 31) { const u = d < .1 ? 1 : (p.x - q.x) / d; p.x += u * 2; q.x -= u * 2 } }
  // chaque nom de pièce se pose là où aucun repère ne le gêne
  for (const [n, z] of Z) { const nom = PIECES[a.id][n], m = X((z.x0 + z.x1) / 2), l = nom.length * 4.4 + 16; const y = [Y(z.z0) + 22, Y((z.z0 + z.z1) / 2) + 5, Y(z.z1) - 11, Y(z.z0) + 60, Y(z.z1) - 48].find(v => !pris.some(p => Math.abs(p.x - m) < l && Math.abs(p.y - v + 5) < 24) && Math.abs(v - Y(P.depart.z)) > 18) ?? Y(z.z0) + 22; s += `<text x="${m}" y="${y}" class="nom">${propre(nom)}</text>` }
  s += `<g transform="translate(${X(P.depart.x)} ${Y(P.depart.z)})"><path d="M0 -9 L8 8 L0 4 L-8 8Z" class="depart"/></g>`
  for (const p of pris) s += `<circle cx="${p.x}" cy="${p.y}" r="14" class="rep"/><text x="${p.x}" y="${p.y + 5.5}" class="num">${p.i + 1}</text>`
  return s + '</svg>'
}

function page(a, no) {
  const T = id => (a.constats.find(c => c.id === id) || a.deductions.find(d => d.id === id)).titre, surPlace = new Set(a.pieces.flatMap(p => p.donne || [])), ordre = ORDRE[a.id], liste = ordre ? ordre.map(id => a.pieces.find(p => p.id === id)) : a.pieces
  if (liste.length !== a.pieces.length || liste.some(x => !x)) throw new Error('ordre incomplet : ' + a.id)
  const objets = liste.map((o, i) => { const C = consignes(o.examen), G = GESTES[o.examen]; if (!G || G.length !== C.length) throw new Error(`${o.examen} : ${G?.length} gestes pour ${C.length} étapes`)
    return `<article class="objet"><h3><i>${i + 1}</i>${propre(o.nom)}<small>${propre(PIECES[a.id][o.piece])}</small></h3><ol>${G.map((g, k) => `<li><q>${propre(C[k])}</q>${gras(g)}</li>`).join('')}</ol>${o.examen === 'tsf' ? `<div class="morse">${[...'ROBINSON'].map(l => `<span><b>${l}</b>${[...MORSE[l]].map(c => c === '.' ? '<u></u>' : '<s></s>').join('')}</span>`).join('')}</div>` : ''}${(o.donne || []).length ? `<p class="gain">Constat${o.donne.length > 1 ? 's' : ''} : ${o.donne.map(c => `<b>${propre(T(c))}</b>`).join(' et ')}</p>` : '<p class="gain">La pièce cachée est ouverte.</p>'}</article>` }).join('')
  const ded = d => `<article class="ded"><h3>${propre(d.titre)}</h3><ul>${d.exige.map(e => `<li class="${d.estSynthese ? 'd' : surPlace.has(e) ? 'p' : 'a'}">${propre(T(e))}</li>`).join('')}</ul></article>`
  const D = a.deductions.filter(d => !d.estSynthese), S = a.deductions.find(d => d.estSynthese)
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Solution ${ROMAIN[no]} - ${propre(a.titre)}</title><style>
${police('Fell', 'im-fell-english')}${police('Fell', 'im-fell-english', 'italic')}${police('FellSC', 'im-fell-english-sc')}${police('Prime', 'courier-prime')}
/* RÉGLAGES : --teinte colore l'affaire ; la taille du texte est sur body */
:root{--teinte:${TEINTES[a.id] || '#7a4a22'};--encre:#241a12;--papier:#faf5e8}
@page{size:A4;margin:14mm 15mm 15mm}*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:16px/1.42 Fell,Georgia,serif;color:var(--encre);background:#fff;max-width:760px;margin:0 auto;padding:0}
header{background:var(--teinte);color:#fff;padding:20px 26px 18px;margin-bottom:16px}header p{margin:0;font:13px/1.5 Prime,monospace}header h1{font:400 42px/1 Fell,serif;margin:6px 0 8px}
h2{font:400 27px/1.1 Fell,serif;color:var(--teinte);margin:24px 0 8px;border-bottom:2px solid var(--teinte);padding-bottom:5px;break-after:avoid}h3{font:400 20px/1.2 Fell,serif;margin:0 0 5px;break-after:avoid}
.intro{margin:0 0 10px}svg{display:block;width:100%;max-height:330px;margin:6px 0 4px}.mur{fill:var(--papier);stroke:var(--encre);stroke-width:4}.porte{fill:var(--papier)}.nom{font:14px FellSC,serif;text-anchor:middle;fill:#5a4a38}.rep{fill:var(--teinte)}.num{font:16px Prime,monospace;fill:#fff;text-anchor:middle}.depart{fill:var(--encre)}.leg{font:12.5px/1.4 Prime,monospace;color:#5a4a38;margin:0}
.objet{break-inside:avoid;padding:11px 0 9px;border-bottom:1px solid #d8ccb0}.objet h3 i{display:inline-block;width:28px;height:28px;line-height:29px;border-radius:50%;background:var(--teinte);color:#fff;text-align:center;font:16px/29px Prime,monospace;margin-right:9px}.objet h3 small{font:13px Prime,monospace;color:#6a5a46;margin-left:10px;white-space:nowrap}
ol{margin:0;padding-left:60px}ol li{margin:0 0 5px}li::marker{font:14px Prime,monospace;color:var(--teinte)}q{display:block;quotes:none;font-style:italic;color:#6a5a46;font-size:14.5px;line-height:1.3}b{font-weight:400;background:color-mix(in srgb,var(--teinte) 15%,white);padding:0 4px}
.gain{margin:5px 0 0 37px;font-size:15px}.morse{display:flex;flex-wrap:wrap;gap:6px 11px;margin:6px 0 6px 37px}.morse span{display:flex;align-items:center;gap:4px}.morse b{font-size:19px;margin-right:3px}.morse u{width:7px;height:7px;border-radius:50%;background:var(--encre)}.morse s{width:17px;height:6px;background:var(--encre)}
.arch{columns:2;column-gap:26px;margin:0;padding-left:20px}.arch li{break-inside:avoid;margin-bottom:6px;line-height:1.25}.arch small{display:block;font-size:14px;color:#6a5a46}
.ded{break-inside:avoid;margin:0 0 11px}.ded ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.ded li{padding:4px 10px;font-size:15px;line-height:1.25;border:1.5px solid var(--teinte)}.ded li.p{background:var(--teinte);color:#fff}.ded li.d{background:var(--encre);border-color:var(--encre);color:#fff}
.ch{display:inline-block;width:13px;height:13px;border:1.5px solid var(--teinte);vertical-align:-1px;margin:0 3px}.ch.p{background:var(--teinte)}
.rep2{padding-left:26px}.rep2 li{break-inside:avoid;margin-bottom:9px}.rep2 span{display:block}
@media screen{body{padding:18px}}@media screen and (max-width:560px){header h1{font-size:33px}.arch{columns:1}ol{padding-left:34px}.gain,.morse{margin-left:6px}.objet h3 small{display:block;margin:2px 0 0 37px}}
</style><header><p>Le Cabinet des poisons — solution complète, affaire ${ROMAIN[no]}</p><h1>${propre(a.titre)}</h1><p>${propre(a.sous_titre)} — ${propre(a.date)}</p></header>
<p class="intro">Cette fiche dévoile tout. Suivez les quatre parties dans l’ordre : la fouille, les archives, les déductions, puis le réquisitoire. La victoire est au bout.</p>
<h2>1. La fouille</h2>${plan(a, liste)}<p class="leg">La flèche marque votre point de départ. La fenêtre du décor est ${a.id === 'girard' ? 'à gauche' : 'en haut'} du plan.</p>
${objets}
<h2>2. Les archives</h2><p class="intro">Seul : carnet, onglet « Archives ». À deux : c’est l’archiviste qui les a sur son téléphone. Ouvrez chaque dossier, puis « Noter au carnet ».</p>
<ul class="arch">${a.documents.map(d => `<li>${propre(d.nom)}<small>${d.donne.map(c => propre(T(c))).join(', ')}</small></li>`).join('')}</ul>
<h2>3. Les déductions</h2><p class="intro">Carnet, onglet « Constats » : cochez exactement les éléments d’un groupe, sans rien d’autre, puis « Présenter au carnet ». <span class="ch p"></span>trouvé sur place <span class="ch"></span>trouvé aux archives</p>
${D.map(ded).join('')}
<p class="intro" style="break-after:avoid">Une fois ces ${D.length} déductions écrites, elles se cochent à leur tour dans la même liste. Présentez-les toutes ensemble :</p>${ded(S)}
<h2>4. Le réquisitoire</h2><p class="intro">Carnet, onglet « Réquisitoire ». Les bonnes réponses :</p>
<ol class="rep2">${a.requisitoire.map(q => `<li><q>${propre(q.question)}</q><span><b>${propre(q.options.find(o => o.juste).texte)}</b></span></li>`).join('')}</ol>
${a.verdict ? `<p class="intro">Une dernière question vient ensuite : <i>${propre(a.verdict.question)}</i> Répondez ce que vous voulez : il n’y a pas de mauvaise réponse, et la note n’en dépend pas.</p>` : ''}
<p class="intro">L’affaire est gagnée. Pour la meilleure note : aucune erreur au réquisitoire, et aucun « conseil » demandé.</p></html>`
}

let pw; try { pw = createRequire(import.meta.url)('playwright') } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright') }
fs.mkdirSync('solutions', { recursive: true }); const b = await pw.chromium.launch(), p = await b.newPage()
for (const [i, a] of AFFAIRES.entries()) {
  const f = `solutions/Solution ${i + 1} - ${a.sous_titre.replace('Affaire ', '')}`; const h = page(a, i).replace(/« /g, '«\u00a0').replace(/ ([»:;?!])(?=[\s<.,)])/g, '\u00a0$1'); fs.writeFileSync(f + '.html', h)
  await p.setContent(h); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: f + '.pdf', preferCSSPageSize: true, printBackground: true }); console.log(f)
}
await b.close()
