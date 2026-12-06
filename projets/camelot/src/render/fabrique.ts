import * as THREE from 'three'
import FAB from '../vendor/fabrique.js'
import { reportOnce } from '../engine/guard'
import { flags } from './flags'

type Fab = {
  catalogue: Record<string, unknown>
  objet(name: string, options?: Record<string, unknown>): THREE.Group
  animer?(person: THREE.Object3D, move: string, time: number, options?: Record<string, unknown>): void
  maj?(time: number): void
  equiper?(person: THREE.Object3D, object: THREE.Object3D, bone?: string, grip?: string): THREE.Object3D
  effet?(name: string, options?: Record<string, unknown>): THREE.Object3D
}

/** 1 unité du monde ≈ 6,5 m : une maison de 7 m tient dans une parcelle de 1,15 unité. */
export const UNITS_PER_METER = 1 / 6.5

let instance: Fab | null | undefined

/** La Fabrique (matériaux et objets procéduraux, bibliothèque du projet) ; null avec ?fab=0 ou si elle échoue à s'initialiser. */
export function getFab(): Fab | null {
  if (!flags.fab) return null
  if (instance === undefined) {
    try { instance = FAB.creer(THREE) as Fab } catch (error) { reportOnce('fabrique', error); instance = null }
  }
  return instance
}

/** Construit un objet du catalogue (dimensions en mètres) ; null s'il manque ou s'il échoue : l'appelant se replie sur le modèle de base. */
export function fabObject(name: string, options: Record<string, unknown> = {}): THREE.Group | null {
  const fab = getFab()
  if (!fab || !(name in fab.catalogue)) return null
  try { return fab.objet(name, options) } catch (error) { reportOnce(`fabrique ${name}`, error); return null }
}

/** Effet de la Fabrique (pluie, neige, eau…) ; null s'il manque ou échoue. */
export function fabEffect(name: string, options: Record<string, unknown> = {}): THREE.Object3D | null {
  const fab = getFab()
  if (!fab?.effet) return null
  try { return fab.effet(name, options) } catch (error) { reportOnce(`fabrique effet ${name}`, error); return null }
}
