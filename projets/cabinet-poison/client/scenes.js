// Le catalogue des scènes : une par affaire. Chacune bâtit sa pièce, cuit sa lumière et dit où l'on peut aller.
// Elles se chargent à la demande : une seule vit à la fois dans le jeu.
import { tissusPrets } from './tissus.js'
import { construireAppartement, matieres as matieresGirard, RENDU as RG } from './appartement.js'
import { construireLogement, matieres as matieresNoziere, RENDU as RN } from './logement.js'

import { construireGlandier, matieres as matieresLafarge, RENDU as RL } from './glandier.js'
import { construireHilldrop, matieres as matieresCrippen, RENDU as RC } from './hilldrop.js'
import { construireAuberge, matieres as matieresPalmer, RENDU as RP } from './auberge.js'

export const SCENES = {
  girard: { matieres: matieresGirard, construire: construireAppartement, rendu: RG },
  noziere: { matieres: matieresNoziere, construire: construireLogement, rendu: RN },
  lafarge: { matieres: matieresLafarge, construire: construireGlandier, rendu: RL },
  crippen: { matieres: matieresCrippen, construire: construireHilldrop, rendu: RC },
  palmer: { matieres: matieresPalmer, construire: construireAuberge, rendu: RP },
}
for (const s of Object.values(SCENES)) { const m = s.matieres; s.matieres = () => Promise.all([tissusPrets, m()]) }
/** La scène d'une affaire (le même identifiant que l'affaire). */
export const sceneDe = id => SCENES[id] || SCENES.girard
