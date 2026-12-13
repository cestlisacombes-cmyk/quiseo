import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

const DUREE = 1.2
const IMAGES = 24

/** Ajoute à Kicéo l'animation "Peace", le bras levé. À appeler avant de jouer une animation. */
export function ajouterPeace({ scene, animations }: GLTF) {
  const temps = Array.from({ length: IMAGES + 1 }, (_, i) => (i / IMAGES) * DUREE)
  const piste = (nom: string, angles: (w: number) => [number, number, number]) => {
    const repos = scene.getObjectByName(nom)!.quaternion
    const valeurs = temps.flatMap((t) => {
      const euler = new THREE.Euler(...angles((2 * Math.PI * t) / DUREE))
      return repos.clone().multiply(new THREE.Quaternion().setFromEuler(euler)).toArray()
    })
    return new THREE.QuaternionKeyframeTrack(`${nom}.quaternion`, temps, valeurs)
  }
  const { sin } = Math

  animations.push(
    new THREE.AnimationClip('Peace', DUREE, [
      piste('corps', (w) => [0, 0, 0.05 * sin(w)]),
      piste('tete', (w) => [0.04 * sin(2 * w), 0.12, -0.16 + 0.05 * sin(w)]),
      // Le bras part sur le côté, puis chaque morceau remonte un peu pour finir droit.
      piste('bras_gauche_1', (w) => [0, 0, 1.15 + 0.06 * sin(w)]),
      piste('bras_gauche_2', () => [0, 0, 0.5]),
      piste('bras_gauche_3', () => [0, 0, 0.5]),
      piste('bras_gauche_4', () => [0, 0, 0.35]),
      piste('bras_gauche_5', (w) => [0, 0, 0.1 + 0.14 * sin(w)]),
      ...[1, 2, 3, 4].map((n) => piste(`queue_${n}`, (w) => [0, 0.25 * sin(w - n * 0.7), 0])),
    ]),
  )
}
