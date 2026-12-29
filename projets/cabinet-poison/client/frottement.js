// Le frottement : effacer une couche (cendre, terre, gras) du bout du doigt pour voir dessous.
// Calcul séparé de l'affichage, pour être mesurable sans carte graphique.

/* RÉGLAGES DU FROTTEMENT
   grille  : finesse de la carte d'usure (48 = suffisant pour l'œil, peu coûteux)
   rayon   : largeur du doigt, en cases de la grille (plus grand = efface plus vite)
   mordant : part effacée à chaque passage au centre du doigt (0,4 = trois passages suffisent)
   seuil   : part de la surface à dégager pour que le constat se livre (0,5 = la moitié)
   Le mordant est rapporté à 60 images par seconde, pour que l'effort soit le même sur un écran rapide. */
export const REGLAGES = { grille: 48, rayon: 7, mordant: .4, seuil: .5 }

export function creerFrottement({ grille = REGLAGES.grille, rayon = REGLAGES.rayon, mordant = REGLAGES.mordant, seuil = REGLAGES.seuil } = {}) {
  const G = grille, carte = new Float32Array(G * G).fill(1)
  let reste = 1, fini = false

  return {
    G, carte,
    get reste() { return reste },
    get part() { return 1 - reste },
    get fini() { return fini },
    /** Le doigt passe en (u, v), coordonnées de texture entre 0 et 1, pendant dt secondes. */
    toucher(u, v, dt) {
      if (fini) return false
      const x = u * G, y = (1 - v) * G, bouchee = mordant * Math.min(1, dt * 60)
      let bouge = false
      for (let j = Math.max(0, y - rayon | 0); j < Math.min(G, y + rayon + 1); j++)
        for (let i = Math.max(0, x - rayon | 0); i < Math.min(G, x + rayon + 1); i++) {
          const d = Math.hypot(i - x, j - y); if (d > rayon) continue
          const k = j * G + i, n = Math.max(0, carte[k] - bouchee * (1 - d / rayon))
          if (n !== carte[k]) { carte[k] = n; bouge = true }
        }
      if (bouge) {
        let s = 0; for (let i = 0; i < G * G; i++) s += carte[i]
        reste = s / (G * G)
        if (reste <= 1 - seuil) fini = true
      }
      return bouge
    },
  }
}
