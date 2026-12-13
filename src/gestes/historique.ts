import { distance, type Corps, type Point } from './corps'

/** Durée des mouvements qu'on garde en mémoire. */
const MEMOIRE_MS = 2000

export type Instant = Corps & { t: number }
type Personne = { centre: Point; instants: Instant[] }

const centre = ({ epaules: [a, b] }: Corps) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Garde les derniers mouvements de chaque personne, en la reconnaissant d'une image à l'autre. */
export class Historique {
  private personnes: Personne[] = []

  /** Renvoie les mouvements des personnes présentes sur cette image. */
  voir(corps: Corps[], t: number): Instant[][] {
    const vues = new Set<Personne>()
    for (const c of corps) {
      const ici = centre(c)
      const ecart = (p: Personne) => distance(p.centre, ici) / c.largeur
      let personne = this.personnes
        .filter((p) => !vues.has(p) && ecart(p) < 1)
        .sort((a, b) => ecart(a) - ecart(b))[0]
      if (!personne) {
        personne = { centre: ici, instants: [] }
        this.personnes.push(personne)
      }
      vues.add(personne)
      personne.centre = ici
      personne.instants.push({ ...c, t })
    }
    for (const p of this.personnes) p.instants = p.instants.filter((i) => t - i.t < MEMOIRE_MS)
    this.personnes = this.personnes.filter((p) => p.instants.length)
    return [...vues].map((p) => p.instants)
  }
}
