// Catalogue des affaires.
// AFFAIRES : celles qu'on peut jouer (leur scène et leurs examens existent).
// TOUTES   : y compris celles encore en chantier, pour que les tests de contenu s'y appliquent déjà.
import girard from './girard.js'
import noziere from './noziere.js'

export const TOUTES = [girard, noziere]
export const AFFAIRES = [girard, noziere]
export const affaireParId = id => AFFAIRES.find(a => a.id === id) || AFFAIRES[0]
export default AFFAIRES
