import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { chemin } from '../chemin'
import { creerAvecMediapipe } from '../camera/mediapipe'

export type Point = { x: number; y: number }

/** Une personne vue par la caméra, en pixels de l'image. Une main absente vaut null. */
export type Corps = {
  nez: Point
  epaules: [Point, Point]
  poignets: [Point | null, Point | null]
  /** Le bout des doigts, qui bouge plus que le poignet quand on fait des vagues. */
  mains: [Point | null, Point | null]
  /** La largeur des épaules, qui sert d'unité pour que tout marche de près comme de loin. */
  largeur: number
}

const PERSONNES_MAX = 4
/** En dessous, MediaPipe devine où est le point plutôt que de le voir. */
const VISIBLE = 0.5

// Les numéros des points du corps dans MediaPipe.
const NEZ = 0
const EPAULES = [11, 12]
const POIGNETS = [15, 16]
const INDEX = [19, 20]

let detecteur: Promise<PoseLandmarker> | undefined

export function chargerCorps() {
  detecteur ??= creerAvecMediapipe(({ PoseLandmarker }, wasm, delegate) =>
    PoseLandmarker.createFromOptions(wasm, {
      baseOptions: { modelAssetPath: chemin('modeles/pose_landmarker_lite.task'), delegate },
      runningMode: 'VIDEO',
      numPoses: PERSONNES_MAX,
    }),
  ).catch((e) => {
    detecteur = undefined
    throw e
  })
  return detecteur
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function regarderCorps(d: PoseLandmarker, video: HTMLVideoElement): Corps[] {
  const { landmarks } = d.detectForVideo(video, performance.now())
  return landmarks.flatMap((points) => {
    const point = (i: number) =>
      (points[i].visibility ?? 1) >= VISIBLE
        ? { x: points[i].x * video.videoWidth, y: points[i].y * video.videoHeight }
        : null
    const nez = point(NEZ)
    const [e1, e2] = EPAULES.map(point)
    if (!nez || !e1 || !e2) return []
    const milieu = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 }
    return [
      {
        nez,
        epaules: [e1, e2],
        poignets: [point(POIGNETS[0]), point(POIGNETS[1])],
        mains: [point(INDEX[0]), point(INDEX[1])],
        // De profil, les épaules se cachent l'une l'autre, le cou donne une autre mesure.
        largeur: Math.max(distance(e1, e2), distance(nez, milieu) * 1.4, 1),
      },
    ]
  })
}
