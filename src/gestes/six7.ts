import type { Instant } from './historique'
import { changements, correlation, etendue } from './mouvement'

/** Distance minimum que chaque main doit parcourir, en largeurs d'épaules. */
const AMPLITUDE = 0.15
/** Nombre de fois où la main du haut doit changer, le 67 c'est au moins gauche, droite, gauche, droite. */
const CHANGEMENTS = 3
/** 1 si les mains bougent ensemble, -1 si elles font exactement l'inverse. */
const OPPOSITION = -0.4

export type Mesure67 = { amplitudes: [number, number]; opposition: number; changements: number }

/** Les chiffres du 67 sur les derniers mouvements d'une personne, ou null sans ses deux mains. */
export function mesurer67(instants: Instant[]): Mesure67 | null {
  const vus = instants.filter((i) => i.poignets[0] && i.poignets[1])
  if (vus.length < 6) return null
  const gauche = vus.map((i) => i.poignets[0]!.y / i.largeur)
  const droite = vus.map((i) => i.poignets[1]!.y / i.largeur)
  return {
    amplitudes: [etendue(gauche), etendue(droite)],
    opposition: correlation(gauche, droite),
    changements: changements(gauche.map((g, i) => g - droite[i])),
  }
}

/** Le 67, deux mains qui montent et descendent chacune leur tour. */
export function fait67(instants: Instant[]) {
  const m = mesurer67(instants)
  return (
    !!m &&
    Math.min(...m.amplitudes) >= AMPLITUDE &&
    m.opposition <= OPPOSITION &&
    m.changements >= CHANGEMENTS
  )
}
