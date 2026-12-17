import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

const DUREE = 3
const IMAGES = 36

/** Ajoute à Kicéo l'animation "Accroche", les bras écartés pour s'accrocher aux épaules. */
export function ajouterAccroche({ scene, animations }: GLTF) {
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
  // Le bras gauche, le droit est le même en miroir.
  const bras = (segment: number, w: number): [number, number, number] =>
    // Les bras montent vers les épaules, passent derrière, puis les mains retombent par-dessus.
    segment === 1 ? [-0.4, 0, 1.75 + 0.05 * sin(w)] : [0.1, 0, -0.32 - 0.03 * sin(w)]
  const miroir = ([x, y, z]: [number, number, number]): [number, number, number] => [x, -y, -z]

  animations.push(
    new THREE.AnimationClip('Accroche', DUREE, [
      // Il est de dos : on voit son dos et sa queue, il regarde la personne.
      piste('corps', (w) => [-0.04 * sin(w), Math.PI, 0]),
      // La tête penchée, le visage caché au creux de l'épaule, comme pour un câlin.
      piste('tete', (w) => [0.2, 0.45, 0.55 + 0.04 * sin(w)]),
      ...[1, 2, 3, 4, 5].flatMap((s) => [
        piste(`bras_gauche_${s}`, (w) => bras(s, w)),
        piste(`bras_droit_${s}`, (w) => miroir(bras(s, w))),
      ]),
      // Les jambes pendent dans le vide et se balancent.
      ...(['gauche', 'droite'] as const).flatMap((cote, i) => [
        piste(`jambe_${cote}_1`, (w) => [1.05 + 0.12 * sin(w + i * Math.PI), 0, 0]),
        piste(`jambe_${cote}_2`, (w) => [0.1 + 0.08 * sin(w + i * Math.PI), 0, 0]),
      ]),
      ...[1, 2, 3, 4].map((n) => piste(`queue_${n}`, (w) => [0, 0.2 * sin(w - n * 0.7), 0])),
    ]),
  )
}
