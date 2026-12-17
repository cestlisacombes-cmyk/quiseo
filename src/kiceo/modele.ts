import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { chemin } from '../chemin'
import { ajouterAccroche } from './accroche'
import { ajouterGangnam } from './gangnam'
import { ajouterGaou } from './gaou'
import { ajouterPeace } from './peace'

export type Animation =
  | 'Respire'
  | 'Coucou'
  | 'Danse'
  | 'Calin'
  | 'Oui'
  | 'Non'
  | 'Saut'
  | 'Scuba'
  | '67'
  | 'Peace'
  | 'Gangnam'
  | 'Accroche'
  | 'Gaou'

let modele: Promise<GLTF> | undefined

/** Charge Kicéo une seule fois pour toute l'appli. En cas d'échec, le prochain appel réessaie. */
export function chargerKiceo() {
  modele ??= new GLTFLoader()
    .loadAsync(chemin('kiceo/Dino_peluche.glb'))
    .then((gltf) => {
      ajouterPeace(gltf)
      ajouterGangnam(gltf)
      ajouterAccroche(gltf)
      ajouterGaou(gltf)
      return gltf
    })
    .catch((e) => {
      modele = undefined
      throw e
    })
  return modele
}
