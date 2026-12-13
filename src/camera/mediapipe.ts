import type * as Vision from '@mediapipe/tasks-vision'
import { chemin } from '../chemin'

type Wasm = Awaited<ReturnType<typeof Vision.FilesetResolver.forVisionTasks>>

/** Lance un outil de MediaPipe sur la carte graphique, ou sur le processeur si ça ne marche pas. */
export async function creerAvecMediapipe<T>(
  creer: (vision: typeof Vision, wasm: Wasm, delegate: 'GPU' | 'CPU') => Promise<T>,
) {
  const vision = await import('@mediapipe/tasks-vision')
  const wasm = await vision.FilesetResolver.forVisionTasks(chemin('mediapipe'))
  try {
    return await creer(vision, wasm, 'GPU')
  } catch (e) {
    console.warn('MediaPipe sans carte graphique', e)
    return creer(vision, wasm, 'CPU')
  }
}
