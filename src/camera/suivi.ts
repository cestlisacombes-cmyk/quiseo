import type { Boite } from './geometrie'
import type { Resultat } from './reconnaissance'

const NB_VOTES = 5
/** Temps pendant lequel on garde un visage perdu, par exemple si une main passe devant. */
const OUBLI_MS = 500
/** Déplacement maximum entre deux images, en largeurs de visage. */
const DISTANCE_MAX = 0.8

export type Piste = {
  id: number
  /** Position exacte du visage, pour la découpe. */
  boite: Boite
  /** Position adoucie, pour que le cadre ne tremble pas. */
  affichee: Boite
  vuLe: number
  votes: Resultat[]
  /** null tant que la reconnaissance n'a pas donné de réponse. */
  nom: string | null
}

const milieu = (a: number, b: number) => (a + b) / 2

function distance(a: Boite, b: Boite) {
  const dx = a.x + a.l / 2 - (b.x + b.l / 2)
  const dy = a.y + a.h / 2 - (b.y + b.h / 2)
  return Math.hypot(dx, dy) / Math.max(a.l, b.l)
}

/** Garde le même visage d'une image à l'autre, et décide du prénom par vote. */
export class Suivi {
  pistes: Piste[] = []
  private prochainId = 1

  avancer(boites: Boite[], t: number) {
    const paires = this.pistes
      .flatMap((piste) => boites.map((boite) => ({ piste, boite, d: distance(piste.boite, boite) })))
      .filter((p) => p.d < DISTANCE_MAX)
      .sort((a, b) => a.d - b.d)

    const pistesPrises = new Set<Piste>()
    const boitesPrises = new Set<Boite>()
    for (const { piste, boite } of paires) {
      if (pistesPrises.has(piste) || boitesPrises.has(boite)) continue
      pistesPrises.add(piste)
      boitesPrises.add(boite)
      const a = piste.affichee
      piste.affichee = {
        x: milieu(a.x, boite.x),
        y: milieu(a.y, boite.y),
        l: milieu(a.l, boite.l),
        h: milieu(a.h, boite.h),
      }
      piste.boite = boite
      piste.vuLe = t
    }

    this.pistes = this.pistes.filter((p) => t - p.vuLe < OUBLI_MS)
    for (const boite of boites) {
      if (boitesPrises.has(boite)) continue
      this.pistes.push({
        id: this.prochainId++,
        boite,
        affichee: boite,
        vuLe: t,
        votes: [],
        nom: null,
      })
    }
  }

  voter(id: number, resultat: Resultat) {
    const piste = this.pistes.find((p) => p.id === id)
    if (!piste) return
    piste.votes = [...piste.votes, resultat].slice(-NB_VOTES)
    const voix = new Map<string, number>()
    for (const { nom } of piste.votes) voix.set(nom, (voix.get(nom) ?? 0) + 1)
    const max = Math.max(...voix.values())
    // En cas d'égalité, on garde le prénom déjà affiché.
    if (piste.nom === null || voix.get(piste.nom) !== max)
      piste.nom = piste.votes.findLast((v) => voix.get(v.nom) === max)!.nom
  }
}
