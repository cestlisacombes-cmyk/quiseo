import type { GestureRecognizer } from '@mediapipe/tasks-vision'
import { chemin } from '../chemin'
import { creerAvecMediapipe } from '../camera/mediapipe'

// Le ✌️ se fait d'une main, plusieurs copains peuvent le faire en même temps.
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

/** Vrai si quelqu'un fait le signe ✌️ sur l'image. */
export function voitPeace(r: GestureRecognizer, video: HTMLVideoElement) {
  return r
    .recognizeForVideo(video, performance.now())
    .gestures.some(([g]) => g?.categoryName === 'Victory' && g.score >= SCORE_MIN)
}
