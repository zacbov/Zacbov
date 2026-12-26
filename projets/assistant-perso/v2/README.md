# Assistant e-ink, version 2.0

Pour le kit **Seeed TRMNL 7.5" (OG) DIY** : XIAO ESP32-S3 Plus, écran 800x480 noir et blanc, 3 boutons, batterie 2000 mAh. Rien à câbler.

## Installer (un seul fichier)

1. Appuie sur **RESET** pour réveiller la carte.
2. Envoie `installation/main.py` à la racine de la carte, par le Wi-Fi comme la dernière fois. Il remplace l'ancien `main.py`.
3. Appuie sur **RESET**. Il s'installe et redémarre. Ton `config.py` est conservé et relu.

Par le câble : `pip install pyserial`, puis `python installation/envoyer_usb.py`, puis RESET. Ferme Thonny avant.

Les mises à jour suivantes passeront par la page de réglages, en bas : « Mise à jour du programme ».

## Boutons

| Bouton | Appui court | Appui long (plus d'une seconde) |
|---|---|---|
| 1er (GPIO2) | page précédente | |
| 2e (GPIO3) | page suivante | |
| 3e (GPIO5) | actualiser maintenant | réglages sur le téléphone (QR code) |

La carte dort presque tout le temps. Un appui la réveille, l'image suit après quelques secondes.
Si les réglages ne s'ouvrent pas depuis la veille, garde le 3e bouton appuyé et fais RESET.

## Fonctionnement

```mermaid
flowchart LR
  S[Sommeil profond] -->|minuterie| Q{Données à rafraîchir ?}
  S -->|bouton 1 ou 2| P[Autre page]
  S -->|bouton 3| W[Wi-Fi]
  Q -->|oui| W
  Q -->|non, un événement commence ou finit| E[Dessin]
  W --> M[Open-Meteo]
  W --> C[Apps Script du Cerveau : agenda, tâches]
  W --> G[Apps Script du Garde-Manger]
  M --> E
  C --> E
  G --> E
  P --> E
  E --> S
  S -->|bouton 3, appui long| R[Page de réglages]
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
| Écran figé | Nappe bien enfoncée, cavalier sur 24 broches, puis RESET |
| Le programme s'arrête | Lire `erreur.txt` sur la carte |
| Boutons sans effet | Page de réglages : les compteurs disent si la carte les voit |
| Réveil lent | Ton `boot.py` se connecte peut-être au Wi-Fi à chaque réveil. Une fois la 2.0 en place, tu peux le vider |

## Dossiers

```
installation/main.py          le seul fichier à envoyer
installation/envoyer_usb.py   envoi par câble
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

Retirés : l'ancien bus I²C utilisait GPIO4 et GPIO5, qui sont ici le signal « occupé » de l'écran et le 3e bouton. Pour en rajouter un jour, il faudra d'autres broches.
