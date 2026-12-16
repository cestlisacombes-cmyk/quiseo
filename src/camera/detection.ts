import type { FaceDetector } from '@mediapipe/tasks-vision'
import { chemin } from '../chemin'
import type { Boite } from './geometrie'
import { creerAvecMediapipe } from './mediapipe'

// La version "short_range" rate les visages à plus d'un mètre, trop petits dans l'image.
const MODELE = 'modeles/blaze_face_full_range.tflite'

let detecteur: Promise<FaceDetector> | undefined

export function chargerDetecteur() {
  detecteur ??= creerAvecMediapipe(({ FaceDetector }, wasm, delegate) =>
    FaceDetector.createFromOptions(wasm, {
      baseOptions: { modelAssetPath: chemin(MODELE), delegate },
      runningMode: 'VIDEO',
      minDetectionConfidence: 0.5,
    }),
  ).catch((e) => {
    detecteur = undefined
    throw e
  })
  return detecteur
}

/**
 * Un visage avec ses repères, dans l'ordre de MediaPipe : œil droit, œil gauche, bout du nez,
 * bouche, oreille droite, oreille gauche.
 */
export type Visage = { boite: Boite; points: { x: number; y: number }[] }

/** Les visages présents sur l'image, en pixels de la caméra et sans le miroir. */
export function trouverVisages(d: FaceDetector, video: HTMLVideoElement): Visage[] {
  const { videoWidth: l, videoHeight: h } = video
  return d
    .detectForVideo(video, performance.now())
    .detections.flatMap(({ boundingBox: b, keypoints }) =>
      b
        ? [
            {
              boite: { x: b.originX, y: b.originY, l: b.width, h: b.height },
              points: keypoints.map((k) => ({ x: k.x * l, y: k.y * h })),
            },
          ]
        : [],
    )
}
