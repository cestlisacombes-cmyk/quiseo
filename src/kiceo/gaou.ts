import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Le tempo de gaou.mp3, mesuré sur le fichier. Le premier temps est au tout début. */
const BPM = 147
const TEMPS = 60 / BPM
/** La durée du fichier, pour que la danse s'arrête avec lui. */
export const DUREE_GAOU = 5.04
const IMAGES_PAR_SECONDE = 30
/** Le moment fort de la musique, où il se fige à l'envers. */
const FREEZE = 2.95
/** Le haut de sa tête, là où il tourne quand il est à l'envers. */
const HAUT_TETE = new THREE.Vector3(0, 1.25, 0)

type Angles = [number, number, number]
type Pose = Record<string, Angles>
const deg = THREE.MathUtils.degToRad
const { sin, PI } = Math

const rebond = (b: number) => sin(PI * (b - Math.floor(b)))
const doux = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b)
const miroir = ([x, y, z]: Angles): Angles => [x, -y, -z]

/** Il passe à l'envers, puis se relève à la fin. */
const renverse = (t: number) => doux(t, 1.35, 1.8) - doux(t, 4.1, 4.55)
/**
 * Deux tours et demi sur la tête, qui ralentissent pour finir face à nous au moment du freeze
 * (à l'envers, il faut un demi-tour de plus). Il refait un demi-tour en se relevant.
 */
const tours = (t: number) => 2.5 * 2 * PI * doux(t, 1.7, FREEZE + 0.1) + PI * doux(t, 4.1, 4.55)

// Les bras et les jambes sont décrits pour le côté gauche, le droit est en miroir.

/** Debout, il sautille d'une jambe sur l'autre en balançant les bras, sur chaque temps. */
function toprock(t: number): Pose {
  const b = t / TEMPS
  const pose: Pose = { tete: [deg(8) * rebond(b), 0, 0] }
  for (const [cote, nom] of [[0, 'gauche'], [1, 'droit']] as const) {
    const aSonTour = Math.floor(b) % 2 === cote
    const elan = aSonTour ? rebond(b) : 0.1 * rebond(b)
    const m = (a: Angles) => (cote ? miroir(a) : a)
    pose[`bras_${nom}_1`] = m([-deg(55) - deg(45) * elan, 0, deg(25)])
    for (const s of [2, 3, 4, 5]) pose[`bras_${nom}_${s}`] = m([-deg(12), 0, 0])
    const jambe = cote ? 'droite' : 'gauche'
    pose[`jambe_${jambe}_1`] = [-deg(40) * elan, 0, 0]
    pose[`jambe_${jambe}_2`] = [deg(30) * elan, 0, 0]
  }
  return pose
}

/** À l'envers sur la tête : les bras en croix et les jambes en V vers le ciel. */
function surLaTete(): Pose {
  const pose: Pose = { tete: [deg(20), 0, 0] }
  for (const [cote, nom] of [[0, 'gauche'], [1, 'droit']] as const) {
    const m = (a: Angles) => (cote ? miroir(a) : a)
    pose[`bras_${nom}_1`] = m([0, 0, deg(80)])
    for (const s of [2, 3, 4, 5]) pose[`bras_${nom}_${s}`] = m([0, 0, deg(4)])
    const jambe = cote ? 'droite' : 'gauche'
    pose[`jambe_${jambe}_1`] = m([deg(80), 0, deg(30)])
    pose[`jambe_${jambe}_2`] = [deg(5), 0, 0]
  }
  return pose
}

/** Le freeze : figé sur la tête, une jambe tendue et l'autre repliée, un bras levé. */
function freeze(): Pose {
  const pose = surLaTete()
  pose.tete = [deg(10), 0, deg(10)]
  pose.jambe_gauche_1 = [deg(85), 0, deg(55)]
  pose.jambe_droite_1 = [deg(20), 0, -deg(10)]
  pose.jambe_droite_2 = [deg(70), 0, 0]
  pose.bras_gauche_1 = [-deg(20), 0, deg(150)]
  return pose
}

/** La pose de fin : bras croisés, la tête en arrière, l'air fier. */
function fier(): Pose {
  return {
    tete: [-deg(14), 0, deg(8)],
    // La main gauche passe un peu au-dessus, pour que les bras se croisent sans se traverser.
    bras_gauche_1: [-deg(95), 0, -deg(15)],
    bras_droit_1: miroir([-deg(88), 0, -deg(15)]),
    ...Object.fromEntries(
      [2, 3, 4, 5].flatMap((s) => [
        [`bras_gauche_${s}`, [-deg(4), 0, -deg(24)]],
        [`bras_droit_${s}`, miroir([-deg(4), 0, -deg(24)])],
      ]),
    ),
  }
}

const melanger = (a: Pose, b: Pose, k: number): Pose => {
  const pose: Pose = {}
  for (const nom of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const [x, y, z] = a[nom] ?? [0, 0, 0]
    const [u, v, w] = b[nom] ?? [0, 0, 0]
    pose[nom] = [x + (u - x) * k, y + (v - y) * k, z + (w - z) * k]
  }
  return pose
}

function pose(t: number): Pose {
  const debout = melanger(toprock(t), fier(), doux(t, 4.1, 4.5))
  const envers = melanger(surLaTete(), freeze(), doux(t, FREEZE - 0.1, FREEZE + 0.1))
  return melanger(debout, envers, renverse(t))
}

/** La rotation de tout le corps : il se retourne, tourne sur la tête, et se balance debout. */
function corps(t: number) {
  const debout = 1 - renverse(t)
  const b = t / TEMPS
  const tourne = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    tours(t) + debout * deg(20) * sin(PI * b) * (1 - doux(t, 4.1, 4.5)),
  )
  const envers = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI * renverse(t))
  // Pendant le freeze, il penche un peu, sinon il a l'air d'un piquet.
  const penche = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    deg(18) * (doux(t, FREEZE - 0.1, FREEZE + 0.1) - doux(t, 4.1, 4.5)),
  )
  const rotation = tourne.multiply(envers).multiply(penche)
  // À l'envers, on le déplace pour que le haut de sa tête reste posé au sol, au milieu.
  const surLaTete = HAUT_TETE.clone().applyQuaternion(rotation).negate().multiplyScalar(renverse(t))
  const position = surLaTete.setY(surLaTete.y + debout * 0.04 * rebond(b))
  return { rotation, position }
}

/** Ajoute à Kicéo l'animation "Gaou", du breakdance calé sur gaou.mp3. */
export function ajouterGaou({ scene, animations }: GLTF) {
  const n = Math.round(DUREE_GAOU * IMAGES_PAR_SECONDE)
  const temps = Array.from({ length: n + 1 }, (_, i) => (i / n) * DUREE_GAOU)
  const poses = temps.map(pose)
  const noms = [
    'tete',
    ...[1, 2, 3, 4, 5].flatMap((s) => [`bras_gauche_${s}`, `bras_droit_${s}`]),
    ...[1, 2, 3].flatMap((s) => [`jambe_gauche_${s}`, `jambe_droite_${s}`]),
  ]
  const piste = (nom: string, angles: (i: number) => Angles) => {
    const repos = scene.getObjectByName(nom)!.quaternion
    const valeurs = temps.flatMap((_, i) =>
      repos
        .clone()
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles(i))))
        .toArray(),
    )
    return new THREE.QuaternionKeyframeTrack(`${nom}.quaternion`, temps, valeurs)
  }
  const corpsTemps = temps.map(corps)

  animations.push(
    new THREE.AnimationClip('Gaou', DUREE_GAOU, [
      new THREE.QuaternionKeyframeTrack(
        'corps.quaternion',
        temps,
        corpsTemps.flatMap((c) => c.rotation.toArray()),
      ),
      new THREE.VectorKeyframeTrack(
        'corps.position',
        temps,
        corpsTemps.flatMap((c) => c.position.toArray()),
      ),
      ...noms.map((nom) => piste(nom, (i) => poses[i][nom] ?? [0, 0, 0])),
      ...[1, 2, 3, 4].map((s) => piste(`queue_${s}`, (i) => [0, deg(25) * sin((2 * PI * temps[i]) / TEMPS - s * 0.6), 0])),
    ]),
  )
}
