#!/usr/bin/env python3
"""Assemble index.html : un seul fichier, polices et three.js compris."""
import base64, pathlib, sys
R = pathlib.Path(__file__).parent; S = R/'src'; N = R/'node_modules'
b64 = lambda p: base64.b64encode((N/p).read_bytes()).decode()
def police(nom, f, poids): return "  @font-face{font-family:\"%s\";src:url(data:font/woff2;base64,%s) format('woff2');font-weight:%s;font-display:block}" % (nom, b64(f), poids)
capr = police('Caprasimo', '@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2', '400')
mart = police('Martian Mono', '@fontsource-variable/martian-mono/files/martian-mono-latin-wght-normal.woff2', '100 800')
ordre = ['01-reglages.js','02-icones.js','03-son.js','qr.js','04-simulation.js','05-stagiaires.js','06-modeles.js','07-rendu.js','08-interface.js','progres.js','09-reseau.js','10-carte.js','11-deroulement.js']
jeu = '\n'.join((S/f).read_text() for f in ordre)
trois = (R/'build/three.js').read_text()
assert '</script' not in jeu and '</script' not in trois
h = (S/'page.html').read_text().replace('/*POLICES*/', capr+'\n'+mart).replace('/*THREE*/', trois).replace('/*JEU*/', jeu)
D = R/'dist'; D.mkdir(exist_ok=True); (D/'index.html').write_text(h)
if (S/'manette.html').exists():
    (D/'controller.html').write_text((S/'manette.html').read_text().replace('/*POLICES*/', capr+'\n'+mart))
(R/'build/jeu.js').write_text(jeu); print('index.html', len(h)//1024, 'Ko')
