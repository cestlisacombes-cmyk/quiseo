import * as THREE from 'three'

/**
 * Rendu transparent avec l'éclairage doux de Kicéo, commun à tous les écrans.
 * `copiable` garde la dernière image en mémoire, pour pouvoir la dessiner sur une photo.
 */
export function creerScene(canvas: HTMLCanvasElement, copiable = false) {
  const rendu = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: copiable,
  })
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2))
  rendu.toneMapping = THREE.ACESFilmicToneMapping
  rendu.toneMappingExposure = 1.1

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfbfff0, 0x4a4a38, 1.7))
  const face = new THREE.DirectionalLight(0xfff4e0, 2.3)
  face.position.set(1.5, 2.5, 3)
  const contour = new THREE.DirectionalLight(0xe8ffb0, 1.4)
  contour.position.set(-2, 1.5, -2)
  scene.add(face, contour)

  return { rendu, scene }
}

export const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches
