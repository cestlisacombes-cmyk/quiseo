import { telecharger } from '../chemin'
import { contexteAudio } from './notes'

const FICHIERS = {
  peace: 'sons/sonchipigang.wav',
  '67': 'sons/sixseven.mp3',
  scuba: 'sons/scuba.mp3',
}
export type Son = keyof typeof FICHIERS

const sons = new Map<Son, Promise<AudioBuffer | null>>()
const enCours = new Map<Son, AudioBufferSourceNode>()

async function lire(fichier: string) {
  const a = contexteAudio()
  const reponse = a && (await telecharger(fichier))
  return reponse ? a.decodeAudioData(await reponse.arrayBuffer()) : null
}

/** À appeler une fois le son débloqué, pour que les fichiers soient prêts au premier geste. */
export function preparerSons() {
  for (const [son, fichier] of Object.entries(FICHIERS) as [Son, string][]) {
    if (sons.has(son)) continue
    sons.set(
      son,
      lire(fichier).catch((e) => {
        console.warn(`${fichier} illisible`, e)
        sons.delete(son)
        return null
      }),
    )
  }
}

export function arreterSon(son: Son) {
  enCours.get(son)?.stop()
  enCours.delete(son)
}

/** Joue un son depuis le début et renvoie sa durée en secondes, 0 s'il n'a pas pu être joué. */
export async function jouerSon(son: Son) {
  const a = contexteAudio()
  const audio = await sons.get(son)
  if (!a || !audio) return 0
  arreterSon(son)
  const source = a.createBufferSource()
  source.buffer = audio
  source.connect(a.destination)
  source.onended = () => {
    if (enCours.get(son) === source) enCours.delete(son)
  }
  source.start()
  enCours.set(son, source)
  return audio.duration
}
