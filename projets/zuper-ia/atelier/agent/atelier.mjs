// Boucle de l'agent : choisir un chantier → planifier → écrire → tester → réparer → relire.
import fs from 'node:fs';
import path from 'node:path';
import { REGLAGES } from './reglages.mjs';
import { demander, PlusDeMoteur } from './moteurs.mjs';
import { analyser, preparer, ecrire, contexte, photographier, restaurer } from './fichiers.mjs';
import { tester } from './tester.mjs';

const debut = Date.now();
const RACINE = process.cwd();
const dossier = (slug) => path.join(RACINE, 'chantiers', slug);
const projet = (slug) => path.join(RACINE, 'projets', slug);
const consignes = fs.existsSync('AGENTS.md') ? fs.readFileSync('AGENTS.md', 'utf8') : '';
const maintenant = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

function journal(slug, texte) { fs.appendFileSync(path.join(dossier(slug), 'journal.md'), `- ${maintenant()} · ${texte.replace(/\s*\n\s*/g, ' ')}\n`); }
function charger(slug) {
  const d = dossier(slug), f = path.join(d, 'etat.json');
  const demande = fs.readFileSync(path.join(d, 'demande.md'), 'utf8');
  const e = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8'))
    : { titre: (demande.match(/^#\s*(.+)$/m) || [, slug])[1].trim(), statut: 'actif', etapes: [], relectures: 0, demandes: [], maj: '', alerte: '' };
  // nouvelles demandes déposées depuis l'app
  const dd = path.join(d, 'demandes');
  for (const n of fs.existsSync(dd) ? fs.readdirSync(dd).filter((x) => x.endsWith('.md')).sort() : []) {
    if (e.demandes.includes(n)) continue;
    const t = fs.readFileSync(path.join(dd, n), 'utf8').trim();
    e.demandes.push(n);
    e.etapes.push({ titre: 'Demande : ' + t.split('\n')[0].slice(0, 70), detail: t, fichiers: [], statut: 'a_faire', essais: 0, demande: true });
    e.statut = 'actif'; e.modifie = true;
    journal(slug, 'nouvelle demande reçue : ' + t.slice(0, 200));
  }
  const pause = fs.existsSync(path.join(d, 'pause'));
  if (pause !== (e.statut === 'pause')) { e.statut = pause ? 'pause' : 'actif'; e.modifie = true; }
  return { slug, demande, e };
}
function sauver(c) {
  delete c.e.modifie; c.e.maj = new Date().toISOString();
  fs.writeFileSync(path.join(dossier(c.slug), 'etat.json'), JSON.stringify(c.e, null, 2) + '\n');
}
function indexer(liste) {
  const chantiers = liste.map(({ slug, e }) => {
    const suivante = e.etapes.find((x) => x.statut === 'a_faire');
    return { slug, titre: e.titre, statut: e.statut, fait: e.etapes.filter((x) => x.statut === 'fait').length, total: e.etapes.length, etape: suivante ? suivante.titre : '', alerte: e.alerte || '', maj: e.maj };
  });
  fs.writeFileSync(path.join(RACINE, 'chantiers', 'index.json'), JSON.stringify({ actifs: chantiers.filter((c) => c.statut === 'actif').length, chantiers }, null, 2) + '\n');
}

function lireJson(texte) {
  const a = texte.indexOf('{'), b = texte.lastIndexOf('}');
  const d = JSON.parse(texte.slice(a, b + 1));
  if (!Array.isArray(d.etapes)) throw new Error('plan sans étapes');
  return d.etapes.filter((x) => x && x.titre && x.detail).map((x) => ({
    titre: String(x.titre).slice(0, 90), detail: String(x.detail).slice(0, 2500), fichiers: (Array.isArray(x.fichiers) ? x.fichiers : []).map(String).slice(0, 8), statut: 'a_faire', essais: 0,
  }));
}
const FORMAT_PLAN = 'Réponds UNIQUEMENT en JSON : {"etapes":[{"titre":"…","detail":"ce qu\'il faut faire, précisément, et comment vérifier que c\'est réussi","fichiers":["index.html"]}]}';
const FORMAT_FICHIERS = `Réponds UNIQUEMENT avec ces blocs, sans texte autour :
<<<FICHIER chemin/fichier.ext>>>
contenu complet du fichier
<<<FIN>>>
Pour modifier un gros fichier existant sans le réécrire :
<<<REMPLACE chemin/fichier.ext>>>
<<<CHERCHE>>>
passage exact, présent une seule fois dans le fichier
<<<PAR>>>
nouveau passage
<<<FIN>>>
Pour supprimer : <<<SUPPRIME chemin/fichier.ext>>>
Termine par <<<NOTE>>> une ou deux phrases sur ce qui a été fait <<<FIN>>>
Les chemins sont relatifs au dossier du projet.`;

async function planifier(c) {
  const { valeur, moteur } = await demander(() => ({
    systeme: `Tu es architecte logiciel. Tu découpes un projet en étapes réalisables une par une par un développeur.\n\n${consignes}`,
    demande: `PROJET DEMANDÉ\n${c.demande}\n\nDécoupe-le en 4 à ${REGLAGES.etapesMax} étapes. La première doit déjà donner une page index.html qui s'ouvre et montre la structure. Chaque étape laisse le projet utilisable et ajoute une fonction complète. Prévois plusieurs fichiers (HTML, CSS, JS séparés) dès que le projet est conséquent. ${FORMAT_PLAN}`,
  }), (t) => { const e = lireJson(t); if (!e.length) throw new Error('plan vide'); return e.slice(0, REGLAGES.etapesMax); });
  c.e.etapes = [...valeur, ...c.e.etapes];
  journal(c.slug, `plan établi (${valeur.length} étapes) par ${moteur}`);
}
async function relire(c) {
  const { valeur, moteur } = await demander((max) => {
    const k = contexte(projet(c.slug), [], max);
    return {
      systeme: `Tu relis un projet avant livraison, avec exigence et sans complaisance.\n\n${consignes}`,
      demande: `DEMANDE D'ORIGINE\n${c.demande}\n\nFICHIERS\n${k.arbre}\n\nCODE\n${k.texte}\n\nListe au maximum 3 étapes pour ce qui MANQUE par rapport à la demande, ne marche pas, ou reste factice. Si tout est réellement fait, renvoie {"etapes":[]}. ${FORMAT_PLAN}`,
    };
  }, (t) => lireJson(t).slice(0, 3));
  c.e.relectures++;
  c.e.etapes.push(...valeur);
  journal(c.slug, valeur.length ? `relecture par ${moteur} : ${valeur.length} amélioration(s) ajoutée(s)` : `relecture par ${moteur} : conforme à la demande`);
  if (!valeur.length) c.e.relectures = REGLAGES.relectures;
}
async function realiser(c, et) {
  const p = projet(c.slug); fs.mkdirSync(p, { recursive: true });
  const avant = photographier(p), capture = path.join(dossier(c.slug), 'capture.jpg');
  const erreursAvant = avant.size ? await tester(p) : [];
  const plan = c.e.etapes.map((x) => `${x === et ? '→' : x.statut === 'fait' ? '✔' : x.statut === 'echec' ? '✘' : '·'} ${x.titre}`).join('\n');
  const ecrireAvec = (intro) => demander((max) => {
    const k = contexte(p, et.fichiers, max);
    return {
      systeme: `Tu es le développeur du projet. Tu écris du code complet, sans partie factice ni « à compléter ».\n\n${consignes}\n\n${FORMAT_FICHIERS}`,
      demande: `PROJET\n${c.demande.slice(0, 6000)}\n\nPLAN\n${plan}\n\nFICHIERS EXISTANTS\n${k.arbre}${k.absents.length ? `\n(contenu non montré, trop long : ${k.absents.join(', ')})` : ''}\n\nCODE ACTUEL\n${k.texte}\n\n${intro}`,
    };
  }, (t) => preparer(p, analyser(t)));

  let { valeur, moteur } = await ecrireAvec(`ÉTAPE À RÉALISER MAINTENANT\n${et.titre}\n${et.detail}`);
  ecrire(p, valeur.etat);
  let note = valeur.note, erreurs = await tester(p, capture);
  for (let i = 0; erreurs.length && i < REGLAGES.reparations; i++) {
    console.log('  erreurs :', erreurs);
    try {
      const r = await ecrireAvec(`L'étape « ${et.titre} » vient d'être écrite, mais le test échoue :\n${erreurs.map((x) => '• ' + x).join('\n')}\n\nCorrige ces erreurs sans retirer de fonction.`);
      ecrire(p, r.valeur.etat); erreurs = await tester(p, capture);
    } catch (e) { if (!(e instanceof PlusDeMoteur)) throw e; break; }
  }
  if (erreurs.length > erreursAvant.length) {     // pire qu'avant : on revient à la version qui marchait
    restaurer(p, avant);
    if (avant.size) await tester(p, capture);
    et.essais++; et.erreurs = erreurs.slice(0, 4);
    if (et.essais >= REGLAGES.essaisParEtape) et.statut = 'echec';
    journal(c.slug, `✘ « ${et.titre} » annulée, essai ${et.essais} sur ${REGLAGES.essaisParEtape} : ${erreurs[0]}`);
    return;
  }
  et.statut = 'fait'; et.moteur = moteur; delete et.erreurs;
  journal(c.slug, `✔ « ${et.titre} » par ${moteur}, ${[...valeur.etat.keys()].join(', ')}${note ? ' : ' + note : ''}${erreurs.length ? ` (reste ${erreurs.length} avertissement(s) : ${erreurs[0]})` : ''}`);
}

async function main() {
  if (!process.env.WORKER_URL || !process.env.APP_SECRET) throw new Error('Secrets WORKER_URL et APP_SECRET manquants (Settings → Secrets and variables → Actions).');
  const slugs = fs.readdirSync('chantiers', { withFileTypes: true }).filter((d) => d.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(d.name) && fs.existsSync(path.join('chantiers', d.name, 'demande.md'))).map((d) => d.name);
  const liste = slugs.map(charger);
  let modifie = liste.some((c) => c.e.modifie) || !fs.existsSync('chantiers/index.json');
  liste.filter((c) => c.e.modifie).forEach(sauver);
  // le chantier laissé de côté depuis le plus longtemps passe en premier
  const file = liste.filter((c) => c.e.statut === 'actif').sort((a, b) => (a.e.derniereEtape || '').localeCompare(b.e.derniereEtape || ''));
  let faites = 0;
  try {
    while (file.length && faites < REGLAGES.etapesParPassage && Date.now() - debut < REGLAGES.dureeMaxMinutes * 60000) {
      const c = file.shift(), avantAlerte = c.e.alerte;
      console.log(`■ ${c.slug}`);
      try {
        if (!c.e.etapes.some((x) => !x.demande) && !fs.existsSync(projet(c.slug))) await planifier(c);
        else {
          const et = c.e.etapes.find((x) => x.statut === 'a_faire');
          if (et) { console.log('  étape :', et.titre); await realiser(c, et); faites++; }
          else if (c.e.relectures < REGLAGES.relectures) await relire(c);
          else {
            const rates = c.e.etapes.filter((x) => x.statut === 'echec').length;
            c.e.statut = rates && !c.e.etapes.some((x) => x.statut === 'fait') ? 'bloque' : 'termine';
            journal(c.slug, c.e.statut === 'termine' ? `chantier terminé${rates ? `, ${rates} étape(s) abandonnée(s)` : ''}` : 'chantier bloqué : aucune étape n\'a abouti, précise la demande');
          }
        }
        c.e.alerte = ''; c.e.derniereEtape = new Date().toISOString(); modifie = true; sauver(c);
        if (c.e.statut === 'actif') file.push(c);
      } catch (e) {
        if (!(e instanceof PlusDeMoteur)) throw e;
        const et = c.e.etapes.find((x) => x.statut === 'a_faire');
        if (e.invalide && et) {      // des moteurs ont répondu, mais rien d'exploitable : ça compte comme un essai
          et.essais++; if (et.essais >= REGLAGES.essaisParEtape) et.statut = 'echec';
          journal(c.slug, `✘ « ${et.titre} » : réponses inutilisables, essai ${et.essais} sur ${REGLAGES.essaisParEtape}`);
          modifie = true; c.e.derniereEtape = new Date().toISOString(); sauver(c); continue;
        }
        console.log('Plus aucun moteur disponible :', e.message);
        const alerte = 'Quotas gratuits épuisés ou moteurs en panne : l\'agent reprendra tout seul.';
        if (avantAlerte !== alerte) { c.e.alerte = alerte; modifie = true; sauver(c); }   // une seule fois : pas de commit inutile
        break;
      }
    }
  } finally { if (modifie) indexer(liste); }
  console.log(`Terminé : ${faites} étape(s) en ${Math.round((Date.now() - debut) / 1000)} s.`);
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
