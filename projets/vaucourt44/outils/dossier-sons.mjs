// Prépare le dossier sons/ : un fichier muet par son attendu (jamais d'écrasement d'un vrai son) et LISEZMOI.md. node outils/dossier-sons.mjs
import fs from 'fs'; import { execFileSync } from 'child_process'; import { SONS } from '../src/sons-liste.js';
fs.mkdirSync('sons', { recursive: true }); const m = '/tmp/muet.mp3'; execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '0.05', '-b:a', '32k', '-map_metadata', '-1', m]); let n = 0;
for (const s of SONS) for (const k of s.l) { const f = `sons/${k}.mp3`; if (!fs.existsSync(f)) { fs.copyFileSync(m, f); n++; } }
let t = `# Sons de Vaucourt 44

${SONS.length} sons, chacun avec **5 fichiers** : le premier et 4 variantes (${SONS.length * 5} fichiers, muets au départ). Remplacez-les par les vôtres **en gardant exactement le même nom**.

- Le jeu tire une variante au hasard, sans jouer deux fois de suite la même.
- **Une variante muette ou absente est ignorée.** Si vous n'avez fait que le premier fichier, le jeu joue toujours le premier.

- Tant qu'un fichier reste muet, le jeu garde son bruitage actuel (ou rien, pour les sons nouveaux : voix, ambiances, musique).
- Format : MP3, mono de préférence (stéréo pour les ambiances et la musique), 44,1 kHz, 96 à 128 kbit/s.
- Le son doit démarrer dès le début du fichier : un blanc de 50 ms se sent sur un tir.
- Tirs : **un seul coup** par fichier, même pour les mitraillettes. Le jeu enchaîne les coups lui-même.
- Mettez tous les fichiers au même niveau, enregistrés de près et sans écho (sauf \`tir_loin_…\` et \`explosion_lointaine\`). Le jeu les égalise au chargement, puis gère seul la distance, la gauche et la droite. L'équilibre se règle dans \`mixage.js\`.
- « Boucle » : la fin doit s'enchaîner avec le début sans à-coup.
- Ces fichiers ne sont lus que si le jeu est ouvert depuis un serveur (http). Par double-clic, le navigateur bloque leur lecture et le jeu garde ses bruitages intégrés.
- Notez l'outil utilisé et sa licence dans \`SOURCES.md\`.

La dernière colonne est une description prête à coller dans un générateur de sons.
`; let g = ''; for (const s of SONS) { if (s.g !== g) { g = s.g; t += `\n## ${g}\n\n| Fichiers | Quand on l'entend | Durée | Description à coller |\n|---|---|---|---|\n`; } t += `| \`${s.l[0]}.mp3\`, puis \`${s.l[1]}\` à \`_5\` | ${s.q} | ${s.d}${s.b ? ', boucle' : ''} | ${s.p} |\n`; }
fs.writeFileSync('sons/LISEZMOI.md', t); console.log(SONS.length * 5, 'fichiers attendus,', n, 'fichiers muets créés');
