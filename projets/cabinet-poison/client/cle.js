// La clé d'une réplique : son texte, débarrassé des espaces et de la ponctuation. Partagée entre le jeu et l'outil qui dresse la liste à enregistrer.
export const cleDe = t => String(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
