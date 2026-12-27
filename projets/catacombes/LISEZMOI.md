# Catacombes 3D — sources
npm i && node build.mjs → dist/catacombes.html (un seul fichier, à déposer sur Cloudflare Pages)
Paramètres d'URL : ?perf=1 (compteur), ?q=low|medium|high|ultra, ?ao=0 ?bloom=0 ?vol=0 ?fog=0, ?dyn=0 (résolution fixe), ?z=1.3 (recul caméra)
?secours=1 : lance directement le mode simplifié
Tests : node e2e.mjs, iframe.mjs, pannes.mjs (variable CH = chemin de Chromium)
d3d/ : contrôle des shaders avec le vrai compilateur Direct3D sous Wine (dump.mjs extrait les programmes, t.c les compile et dessine avec les DLL ANGLE d'Electron win32)
