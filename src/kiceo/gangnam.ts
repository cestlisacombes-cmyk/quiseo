import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Le tempo de gangnam_style.mp3, mesuré sur le fichier. */
export const BPM = 132.25
/** Le premier temps de la musique, en secondes. */
export const PREMIER_TEMPS = 0.386
const TEMPS = 60 / BPM
/** 8 temps de cheval, puis 8 temps de lasso. */
const MESURES = 16
const IMAGES_PAR_TEMPS = 12
export const DUREE_GANGNAM = MESURES * TEMPS

type Angles = [number, number, number]
const deg = THREE.MathUtils.degToRad
const { sin, cos, abs, PI } = Math

/** Monte vers 1 au milieu du temps et retombe à 0 sur le temps suivant. */
const rebond = (b: number) => sin(PI * (b - Math.floor(b)))
/** Passe de 0 à 1 en douceur entre a et b. */
const doux = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b)
/** 0 pendant le cheval, 1 pendant le lasso, avec un passage d'un demi-temps entre les deux. */
const lasso = (b: number) => doux(b, 7.5, 8) - doux(b, 15.5, 16)
const melanger = (a: Angles, b: Angles, k: number): Angles => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
]

// Les bras sont décrits pour le bras gauche, le droit est le même en miroir.
// En x le bras part vers l'avant, en z il s'écarte du corps.

/** Les mains croisées devant, comme si on tenait les rênes, qui sautillent avec le temps. */
function renes(segment: number, b: number, dessus = 0): Angles {
  const secousse = deg(10) * rebond(b)
  // Le bras part droit devant, puis se replie vers le milieu pour croiser l'autre main.
  if (segment === 1) return [-deg(100 + dessus) + secousse, 0, -deg(10)]
  return [-deg(5), 0, -deg(15)]
}

/** Le bras qui fait tourner le lasso au-dessus de la tête, un tour par temps. */
function tourne(segment: number, b: number): Angles {
  const w = 2 * PI * b
  // Penché un peu vers l'avant, pour que le lasso ne passe pas derrière la tête.
  if (segment === 1) return [deg(30) + deg(18) * sin(w), 0, deg(142) + deg(14) * cos(w)]
  return [deg(10) * sin(w - segment * 0.6), 0, -deg(6)]
}

/** Le genou et la hanche d'une jambe qui galope. Chaque jambe tape deux fois, puis c'est l'autre. */
function galop(cote: 0 | 1, b: number) {
  const aSonTour = Math.floor(b / 2) % 2 === cote
  const leve = aSonTour ? rebond(b) : 0.15 * rebond(b)
  const angles = (x: number): Angles => [deg(x) * leve, 0, 0]
  return { hanche: angles(-32), genou: angles(38), pied: angles(20) }
}

/** Ajoute à Kicéo l'animation "Gangnam", calée sur le tempo de la chanson. */
export function ajouterGangnam({ scene, animations }: GLTF) {
  const n = MESURES * IMAGES_PAR_TEMPS
  const battements = Array.from({ length: n + 1 }, (_, i) => i / IMAGES_PAR_TEMPS)
  const temps = battements.map((b) => b * TEMPS)

  const piste = (nom: string, angles: (b: number) => Angles) => {
    const repos = scene.getObjectByName(nom)!.quaternion
    const valeurs = battements.flatMap((b) =>
      repos
        .clone()
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles(b))))
        .toArray(),
    )
    return new THREE.QuaternionKeyframeTrack(`${nom}.quaternion`, temps, valeurs)
  }
  const miroir = ([x, y, z]: Angles): Angles => [x, -y, -z]

  // Le bras droit fait le lasso, le gauche garde les rênes.
  // La main gauche passe un peu au-dessus de la droite, pour qu'elles se croisent sans se traverser.
  const brasGauche = (segment: number) => (b: number) => renes(segment, b, 5)
  const brasDroit = (segment: number) => (b: number) =>
    miroir(melanger(renes(segment, b), tourne(segment, b), lasso(b)))

  const jambes = ([0, 1] as const).flatMap((cote) => {
    const nom = cote ? 'droite' : 'gauche'
    return [
      piste(`jambe_${nom}_1`, (b) => galop(cote, b).hanche),
      piste(`jambe_${nom}_2`, (b) => galop(cote, b).genou),
      piste(`jambe_${nom}_3`, (b) => galop(cote, b).pied),
    ]
  })

  // Il sautille sur chaque temps et penche du côté de la jambe qui galope.
  const hauteur = battements.flatMap((b) => [0, 0.045 * abs(rebond(b)), 0])
  const cote = (b: number) => (Math.floor(b / 2) % 2 ? -1 : 1)

  animations.push(
    new THREE.AnimationClip('Gangnam', DUREE_GANGNAM, [
      new THREE.VectorKeyframeTrack('corps.position', temps, hauteur),
      piste('corps', (b) => [
        deg(4) * rebond(b),
        deg(8) * sin((PI * b) / 2),
        deg(5) * cote(b) * rebond(b),
      ]),
      piste('tete', (b) => [deg(10) * rebond(b) - deg(4), deg(10) * lasso(b), -deg(4) * cote(b)]),
      ...[1, 2, 3, 4, 5].flatMap((s) => [
        piste(`bras_gauche_${s}`, brasGauche(s)),
        piste(`bras_droit_${s}`, brasDroit(s)),
      ]),
      ...jambes,
      ...[1, 2, 3, 4].map((s) =>
        piste(`queue_${s}`, (b) => [0, deg(20) * sin(PI * b - s * 0.6), 0]),
      ),
    ]),
  )
}
