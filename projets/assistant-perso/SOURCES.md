# Sources

## Utilisées et vérifiées pendant la session

| Nom et lien | Type | Licence | Rôle |
|---|---|---|---|
| [Seeed : OG DIY Kit avec Arduino](https://wiki.seeedstudio.com/ogdiy_kit_works_with_arduino/) | Documentation | Licence à vérifier (rien n'est copié) | Boutons, batterie |
| [Seeed : carte EE04](https://wiki.seeedstudio.com/epaper_ee04/) | Documentation | Licence à vérifier (rien n'est copié) | Broches des boutons, mesure batterie |
| [Seeed : kit avec ESPHome](https://wiki.seeedstudio.com/ogdiy_kit_works_with_esphome) | Documentation | Licence à vérifier (rien n'est copié) | Broches, polarité BUSY |
| [OpenELAB : guide du kit](https://wiki.openelab.io/aiot/seeed-studio/trmnl-75-og-diy-kit-development-guide) | Documentation | Licence à vérifier (rien n'est copié) | Recoupement de toutes les broches |
| [Waveshare epd7in5_V2.py](https://github.com/waveshareteam/e-Paper/blob/master/RaspberryPi_JetsonNano/python/lib/waveshare_epd/epd7in5_V2.py) | Dépôt GitHub | Notice de type MIT en tête du fichier : attribution à conserver | Séquences de commandes de l'écran (`ecran.py`) |
| [ESPHome, pilote UC8179](https://api-docs-dev.esphome.io/epaper__spi__uc8179_8cpp_source) | Documentation du code | Licence à vérifier (rien n'est copié) | Recoupement du rafraîchissement partiel |
| [ESP-IDF : sommeil](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/system/sleep_modes.html), [MicroPython](https://docs.micropython.org/en/latest/library/esp32.html) | Documentation | Sans objet | Réveil par bouton |
| [Open-Meteo](https://open-meteo.com/) | API | Données CC BY 4.0, usage non commercial (de mémoire, à revérifier) | Météo et recherche de ville |
| [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), [Big Shoulders](https://fonts.google.com/specimen/Big+Shoulders) | Polices | SIL OFL 1.1 | Designs Mission, Bento et Suisse |
| Image « Transit Operations » fournie par Tice | Inspiration | Auteur inconnu : idée de mise en page seulement, ni logo ni texte repris | Design Mission |
| [Lora](https://fonts.google.com/specimen/Lora), [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | Polices | SIL OFL 1.1 | Converties en bitmap |
| [zacbov/Anecdotes](https://github.com/zacbov/Anecdotes) `plants.json` et `progress.json` | Dépôt GitHub (à toi) | À toi | 805 histoires de plantes, avancement |
| [pharma-annecdote](https://zacbov.github.io/Zacbov/projets/pharma-annecdote/index.html) | Ton site | À toi | 11 affiches converties en noir et blanc |
| [API GitHub Actions](https://docs.github.com/en/rest/actions/workflow-runs) | API | Sans clé, dépôts publics | État des ateliers |
| [MicroPython 1.29.0, Octal-SPIRAM](https://micropython.org/download/ESP32_GENERIC_S3/) | Firmware | MIT (de mémoire, à revérifier) | Mémoire étendue |
| [esptool](https://github.com/espressif/esptool) | Outil PC | GPL-2.0 ou ultérieure (de mémoire, à revérifier) ; utilisé, non copié | Écriture du firmware |
| Apps Script Cerveau et Garde-Manger | Tes projets | À toi | Agenda, tâches, péremptions |

Dépendances : aucune sur la carte (MicroPython seul). `pyserial` pour l'envoi USB. Numpy, Pillow, OpenCV, python-dateutil et Playwright pour les tests.

## Pistes à vérifier (non utilisées)

| Nom et lien | Type | Licence | Intérêt |
|---|---|---|---|
| [esphome-epaper-persist](https://github.com/memingr/esphome-epaper-persist) | Dépôt GitHub | Licence à vérifier | Rafraîchissement partiel après sommeil, sur ce même kit |
| [trmnl-firmware](https://github.com/usetrmnl/trmnl-firmware) | Dépôt GitHub | Licence à vérifier | Firmware officiel TRMNL |
| [Book32-Basic](https://github.com/Wollensokje/Book32-Basic) | Dépôt GitHub | Licence à vérifier | Liseuse epub pour ce kit |

## Boîtiers à imprimer, indiqués par Seeed (licences à vérifier)

[Socle triangulaire](https://www.printables.com/model/1354873), [triangulaire protégé](https://www.printables.com/model/1361112-upgrated-triangular-prism-3d-enclosure-for-trmnl-7), [en L](https://www.printables.com/model/1354879)

## Capteur (3.5)

- [Wiki Seeed, broches XIAO ESP32-S3](https://wiki.seeedstudio.com/xiao_esp32s3_pin_multiplexing/) : documentation, licence à vérifier. Brochage D6 et D12.
