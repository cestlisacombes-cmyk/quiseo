import { telecharger } from '../chemin'

export type Copain = {
  nom: string
  nb_visages: number
  centroide: number[]
  exemples: number[][]
}

export type CopainsJson = {
  entree: { taille: number; marge: number }
  methode: 'centroide' | 'plus_proche'
  seuil: number
  copains: Copain[]
}

let donnees: Promise<CopainsJson | null> | undefined

export function chargerCopains() {
  donnees ??= telecharger('modeles/copains.json')
    .then((r) => r?.json() ?? null)
    .catch((e) => {
      donnees = undefined
      throw e
    })
  return donnees
}
