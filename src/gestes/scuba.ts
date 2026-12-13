import { distance, type Point } from './corps'
import type { Instant } from './historique'
import { changements, etendue } from './mouvement'

/** Une main est au nez si elle en est plus près que ça, en largeurs d'épaules. */
const PRES_DU_NEZ = 0.6
/** L'autre main ne doit pas être au nez elle aussi, mais elle peut faire ses vagues tout près. */
const LOIN_DU_NEZ = 0.5
/** Part des images où la pose doit être juste, pour supporter les ratés de la détection. */
const PART = 0.7
/** La vague de l'autre main, en largeurs d'épaules et en nombre d'allers-retours. */
const VAGUE = 0.12
const VAGUE_CHANGEMENTS = 2
const DUREE_MIN_MS = 800

const main = (i: Instant, cote: 0 | 1) => i.mains[cote] ?? i.poignets[cote]

/** Le scuba, une main qui se pince le nez et l'autre qui fait des vagues. Renvoie le nez de la personne. */
export function faitScuba(instants: Instant[]): Point | null {
  for (const cote of [0, 1] as const) {
    const autre = cote ? 0 : 1
    const vus = instants.filter((i) => main(i, cote) && main(i, autre))
    if (vus.length < 6 || vus.at(-1)!.t - vus[0].t < DUREE_MIN_MS) continue
    const pose = vus.filter(
      (i) =>
        distance(main(i, cote)!, i.nez) / i.largeur < PRES_DU_NEZ &&
        distance(main(i, autre)!, i.nez) / i.largeur > LOIN_DU_NEZ,
    )
    if (pose.length < vus.length * PART || pose.length < 6) continue
    const vague = pose.map((i) => (main(i, autre)!.x - i.nez.x) / i.largeur)
    if (etendue(vague) >= VAGUE && changements(vague) >= VAGUE_CHANGEMENTS) return vus.at(-1)!.nez
  }
  return null
}
