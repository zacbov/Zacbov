"""Crée le paquet SCORM 1.2 d'un TP du labo virtuel (Moodle : Ajouter une activité > Paquetage SCORM).
usage : python3 creer_scorm.py --tp chimio|magistrales|reactions|gelules|gestes|spectro|ccm|environnement|audit|frottis [--n 1] [--exo ID] [--seuil 10]
        [--base https://…/labo/] [--titre "…"] [--sortie fichier.zip]
Le paquet ne contient que le pont (quelques Ko) : le TP reste en ligne (dossier labo du site) et s'affiche dans un cadre.
Exercices imposables (--exo) :
  chimio      : un cas K01 à K13 (habillage + validation de l'ordonnance + préparation sous PSM ; note = moyenne des 3 parties)
  magistrales : julep, cerat, cerat_bebe, pate_eau, dalibour, salicyle, spiro, omeprazole, bouche, minoxidil
  reactions   : colori, phmetrie, alcaloides, fehling, kmno4 (la paillasse libre n'est pas notée)
  gelules     : spiro5, spiro2, spiro10, amox125
  gestes      : insuline, adrenaline, inhalateur, tension, trod, reconstitution, seringue
  spectro     : dosage, controle
  ccm         : identifier, diagnostic
  environnement : prelever, lire, particules
  audit       : inspecter, dossier, capa
  frottis     : etaler, formule, hematies"""
import argparse, os, re, zipfile
D = os.path.dirname(os.path.abspath(__file__))
TP = {
  'chimio': ('chimio.html', 'Préparation de chimiothérapie', 'Cas', 'Allez jusqu’à « Libérer la préparation » sous le PSM (habillage et ordonnance faits avant).'),
  'magistrales': ('magistrales.html', 'Préparations magistrales', 'Préparation', 'Allez jusqu’au bilan de la préparation (« Voir le bilan »).'),
  'gelules': ('gelules.html', 'Gélules au gélulier', 'Préparation', 'Allez jusqu’au bilan de la préparation (étiquette imprimée).'),
  'gestes': ('gestes.html', 'Gestes du pharmacien', 'Geste', 'Allez jusqu’au bilan du geste puis « Terminer » (--exo insuline|adrenaline|inhalateur|tension|trod|reconstitution|seringue).'),
  'reactions': ('reactions.html', 'Réactions de base', 'Manipulation', 'Allez jusqu’au bilan de la manipulation (dernière étape validée).'),
  'spectro': ('spectro.html', 'Dosage par spectrophotométrie UV', 'Mission', 'Allez jusqu’au bilan de la mission (--exo dosage|controle).'),
  'ccm': ('ccm.html', 'Chromatographie sur couche mince', 'Mission', 'Allez jusqu’au bilan de la mission (--exo identifier|diagnostic).'),
  'environnement': ('environnement.html', 'Contrôle d’environnement de la ZAC', 'Mission', 'Allez jusqu’au bilan de la mission (--exo prelever|lire|particules).'),
  'audit': ('audit.html', 'Audit BPF', 'Mission', 'Allez jusqu’au bilan de la mission (--exo inspecter|dossier|capa).'),
  'direct': ('direct.html', 'Chimie en direct', 'Mission', 'Allez jusqu’au bilan de la mission (--exo fer|cuivre|amidon|molybdene|luminol|flammes|dissolution|spectre|eclairement).'),
  'solutions': ('solutions.html', 'Solutions, séparation et mesures', 'Mission', 'Allez jusqu’au bilan de la mission (--exo saline|centri|polar|tampon|cloche).'),
  'frottis': ('frottis.html', 'Frottis sanguin', 'Mission', 'Allez jusqu’au bilan de la mission (--exo etaler|formule|hematies).'),
}
a = argparse.ArgumentParser()
a.add_argument('--tp', required=True, choices=TP); a.add_argument('--n', type=int, default=1); a.add_argument('--exo', default='')
a.add_argument('--seuil', type=float, default=10); a.add_argument('--titre', default='')
a.add_argument('--base', default='https://zacbov.github.io/Zacbov/projets/pharma-rxtalkcase/labo/'); a.add_argument('--sortie', default='')
o = a.parse_args()
page, nom, unite, consigne = TP[o.tp]
titre = o.titre or f"TP {nom}" + (f" — {o.exo}" if o.exo else '')
app = o.base.rstrip('/') + '/' + page
cfg = open(os.path.join(D, 'config.js'), encoding='utf-8').read()
for k, v in (('titre', titre), ('app', app), ('n', o.n), ('exo', o.exo), ('seuil', o.seuil), ('unite', unite), ('consigne', consigne), ('prefixe', o.tp)):
    val = repr(v) if isinstance(v, str) else str(v)
    cfg = re.sub(rf"^(\s*{k}:\s*)[^\n]*?,(\s*(//.*)?)$", lambda m: m.group(1) + val + ',' + m.group(2), cfg, count=1, flags=re.M)
man = open(os.path.join(D, 'imsmanifest.xml'), encoding='utf-8').read().replace('__TITRE__', titre.replace('&', '&amp;').replace('<', '&lt;')) \
    .replace('__MASTERY__', str(round(o.seuil * 5))).replace('__IDENT__', 'LABO_' + o.tp.upper() + ('_' + re.sub(r'\W', '', o.exo).upper() if o.exo else ''))
sortie = o.sortie or f"scorm_tp_{o.tp}{'_' + o.exo if o.exo else ''}_{o.n}.zip"
with zipfile.ZipFile(sortie, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('imsmanifest.xml', man); z.writestr('config.js', cfg)
    for f in ('index.html', 'seance.js'): z.write(os.path.join(D, f), f)
print('paquet SCORM :', sortie, '→', app)
