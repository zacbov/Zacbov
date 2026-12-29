// Le catalogue des scènes : une par affaire. Chacune bâtit sa pièce, cuit sa lumière et dit où l'on peut aller.
// Elles se chargent à la demande : une seule vit à la fois dans le jeu.
import { construireAppartement, matieres as matieresGirard, RENDU as RG } from './appartement.js'
import { construireLogement, matieres as matieresNoziere, RENDU as RN } from './logement.js'

export const SCENES = {
  girard: { matieres: matieresGirard, construire: construireAppartement, rendu: RG },
  noziere: { matieres: matieresNoziere, construire: construireLogement, rendu: RN },
}
/** La scène d'une affaire (le même identifiant que l'affaire). */
export const sceneDe = id => SCENES[id] || SCENES.girard
