// Copie les fichiers wasm de MediaPipe dans public, pour que l'appli marche sans CDN.
import { cpSync } from 'node:fs'

const racine = new URL('..', import.meta.url)
cpSync(
  new URL('node_modules/@mediapipe/tasks-vision/wasm', racine),
  new URL('public/mediapipe', racine),
  { recursive: true },
)
