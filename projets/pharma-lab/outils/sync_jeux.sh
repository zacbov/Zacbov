#!/bin/sh
# les mini-jeux des gestes vivent dans chat/avatar/jeux (patient 3D) ; le labo en garde une copie (pages autonomes), avec le patient homme
cd "$(dirname "$0")/.." && cp ../chat/avatar/jeux/*.js gestes/jeux/ && cp ../chat/avatar/patient_homme.glb ../chat/avatar/decor_pharmacie.webp gestes/ && echo "jeux copiés"
