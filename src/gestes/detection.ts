import type { GestureRecognizer } from '@mediapipe/tasks-vision'
import { chemin } from '../chemin'
import { creerAvecMediapipe } from '../camera/mediapipe'
import type { Main } from './six7'

const MAINS_MAX = 6
const SCORE_MIN = 0.5

let reconnaisseur: Promise<GestureRecognizer> | undefined

export function chargerGestes() {
  reconnaisseur ??= creerAvecMediapipe(({ GestureRecognizer }, wasm, delegate) =>
    GestureRecognizer.createFromOptions(wasm, {
      baseOptions: { modelAssetPath: chemin('modeles/gesture_recognizer.task'), delegate },
      runningMode: 'VIDEO',
      numHands: MAINS_MAX,
    }),
  ).catch((e) => {
    reconnaisseur = undefined
    throw e
  })
  return reconnaisseur
}

type Point = { x: number; y: number }

/** Le milieu de la paume et sa taille, en pixels. */
function mesurer(points: Point[], l: number, h: number): Main {
  const [poignet, index, majeur, auriculaire] = [0, 5, 9, 17].map((i) => ({
    x: points[i].x * l,
    y: points[i].y * h,
  }))
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
  return {
    x: (poignet.x + index.x + auriculaire.x) / 3,
    y: (poignet.y + index.y + auriculaire.y) / 3,
    // Paume vers le haut, la main est vue par la tranche et sa longueur ne suffit plus.
    taille: Math.max(distance(poignet, majeur), distance(index, auriculaire) * 1.2, 1),
  }
}

/** Les mains présentes sur l'image, et si l'une d'elles fait le signe ✌️. */
export function regarderMains(r: GestureRecognizer, video: HTMLVideoElement) {
  const { gestures, landmarks } = r.recognizeForVideo(video, performance.now())
  return {
    peace: gestures.some(([g]) => g?.categoryName === 'Victory' && g.score >= SCORE_MIN),
    mains: landmarks.map((points) => mesurer(points, video.videoWidth, video.videoHeight)),
  }
}
