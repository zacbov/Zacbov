# Assistant e-ink, version 3.0

Pour le kit **Seeed TRMNL 7.5" (OG) DIY** : XIAO ESP32-S3 Plus, écran 800x480 noir et blanc, 3 boutons, batterie 2000 mAh. Rien à câbler.

## Passer à la version 3 (Windows)

1. **Publier** : envoie ce dossier dans ton dépôt `Zacbov`, à la place de `projets/assistant-perso`. La carte y lit les plantes, les affiches et les mises à jour.
2. **Mémoire et installation** : ferme Thonny, branche la carte, double-clique sur `installation/0-MEMOIRE.bat` et suis les consignes. Il sauvegarde tes réglages, installe le MicroPython à mémoire étendue, puis la version 3, et remet tes réglages.

Sans toucher à la mémoire : `1-INSTALLER.bat` suffit, ou la page de réglages (« Mise à jour du programme », fichier `installation/main.py`).
Si l'étape 2 est interrompue : `3-SUITE-MEMOIRE.bat`. La carte ne peut pas être « cassée » : le mode BOOT est dans la puce.

La sauvegarde est dans `assistant-eink-sauvegarde`, dans ton dossier utilisateur. Elle contient ton mot de passe Wi-Fi : ne la mets pas sur GitHub.

## Mises à jour sans câble

La carte compare chaque jour, et à chaque appui sur KEY1, `installation/version.json` avec sa version. Si celle du site est plus récente, elle télécharge `main.py`, vérifie sa taille et son empreinte, puis s'installe. Après un plantage, elle cherche aussi une version corrigée.
Pour publier : `python outils/construire.py`, puis envoyer le dossier sur GitHub.
Limite : le certificat HTTPS n'est pas vérifié. Quelqu'un qui contrôlerait ton réseau pourrait envoyer un faux programme. Désactivable dans les réglages.

## Pages

| Page | Contenu | Rythme |
|---|---|---|
| JOUR, SEMAINE | Agenda, météo, frigo | 30 min |
| FRIGO | Ce qui périme sous 7 jours | 30 min |
| PLANTE, + | Une des 805 histoires, sur deux pages | chaque jour |
| AFFICHE | Tes planches en noir et blanc, plein écran. Aussi la nuit | chaque jour |
| ATELIERS | Dernières exécutions de Workplace et Anecdotes, avancement | 3 h |
| ÉTAT | Batterie, mémoire, erreurs, boutons | |

Ajouter une affiche : mets l'image dans `pharma-annecdote/images/<plante>/`, puis relance
`python outils/faire_planches.py <dossier images> <plants.json>`. Les fiches : `python outils/faire_plantes.py <plants.json>`.

## Boutons

| Bouton | Appui court | Appui long (2 secondes) |
|---|---|---|
| KEY1 (GPIO2) | actualiser maintenant | réglages sur le téléphone (QR code) |
| KEY2 (GPIO3) | page suivante | dans les réglages : passer par le Wi-Fi de la carte |
| KEY3 (GPIO5) | page précédente | |

La carte dort presque tout le temps. Un appui la réveille, l'image suit après quelques secondes.
Secours : garde KEY1 appuyé et fais RESET pour ouvrir les réglages.

## Mémoire

Sans mémoire étendue, la carte n'offre qu'environ 120 Ko à MicroPython (8 Mo avec `0-MEMOIRE.bat`). Les polices restent donc sur la flash, les réponses sont lues par morceaux, et les modules sont déchargés après usage. Si la mémoire manque quand même, la carte redémarre à vide et reprend l'action une fois.

## Fonctionnement

```mermaid
flowchart LR
  S[Sommeil profond] -->|minuterie| Q{Données à rafraîchir ?}
  S -->|KEY2 ou KEY3| P[Autre page]
  S -->|KEY1| W[Wi-Fi]
  Q -->|oui| W
  Q -->|non, un événement commence ou finit| E[Dessin]
  W --> M[Open-Meteo]
  W --> C[Apps Script du Cerveau : agenda, tâches]
  W --> G[Apps Script du Garde-Manger]
  W --> Z[Ton site GitHub : plante, affiche, mises à jour]
  W --> H[GitHub : état des ateliers]
  Z --> E
  H --> E
  M --> E
  C --> E
  G --> E
  P --> E
  E --> S
  S -->|KEY1, appui long| R[Page de réglages]
```

- **Heure** : masquée par défaut, remplacée par « À jour à 10:20 ». Réglage « Afficher l'heure, à la minute » si tu la veux.
- **Heure d'été** : automatique. `TZ_OFFSET_H` ne sert plus.
- **Nuit** : pas de Wi-Fi entre 23 h et 6 h (réglable).
- **Panne** : les dernières données restent affichées, la page « Appareil » dit ce qui ne va pas.
- **Wi-Fi introuvable au premier démarrage** : l'écran crée le réseau `Assistant-eink` et affiche deux QR codes.

## Si quelque chose cloche

| Symptôme | À faire |
|---|---|
| Image en négatif | Réglages > Inverser noir et blanc |
| Image à l'envers | Réglages > Retourner l'image |
| Agenda, erreur 404 | Lien iCal public refusé : prends l'« Adresse secrète au format iCal » (elle contient `private`) |
| La page de réglages ne s'ouvre pas | Sur l'écran des réglages, KEY2 appuyé 2 secondes ; ou `2-REGLAGES.bat` |
| Écran figé | Nappe bien enfoncée, cavalier sur 24 broches, puis RESET |
| Le programme s'arrête | Lire `erreur.txt` sur la carte |
| Boutons sans effet | Page de réglages : les compteurs disent si la carte les voit |
| Réveil lent | Ton `boot.py` se connecte peut-être au Wi-Fi à chaque réveil. Une fois la 2.0 en place, tu peux le vider |

## Dossiers

```
installation/main.py          le programme complet, en un fichier
installation/version.json     annonce la version aux cartes
contenu/                      plantes et affiches lues par la carte
installation/envoyer_usb.py   envoi et réglages par câble (lancé par les .bat)
appareil/                     le code installé sur la carte
  assistant/carte.py            broches          assistant/pages.py      mise en page
  assistant/principal.py        cycle de vie     assistant/ecran.py      pilote de l'écran
  assistant/donnees.py          sources          assistant/web/          page de réglages
outils/construire.py          refabrique installation/main.py après une modification
tests/                        tests sur PC, sans la carte
```

## Sécurité

- La page de réglages n'existe que pendant 10 minutes, avec un code à 6 chiffres, et ne renvoie jamais les mots de passe. Elle circule en HTTP simple sur ton Wi-Fi.
- Les réglages sont enregistrés en clair sur la carte, comme l'était `config.py`.
- Les connexions vers Google sont chiffrées, mais le certificat n'est pas vérifié (réglage courant sur ESP32).

## Capteurs

Retirés : l'ancien bus I²C utilisait GPIO4 et GPIO5, qui sont ici le signal « occupé » de l'écran et KEY3. Pour en rajouter un jour, il faudra d'autres broches.
