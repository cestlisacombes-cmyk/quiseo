import { telecharger } from '../chemin'
import { contexteAudio } from './notes'

const FICHIERS = {
  peace: 'sons/sonchipigang.wav',
  '67': 'sons/sixseven.mp3',
  scuba: 'sons/scuba.mp3',
  gangnam: 'sons/gangnam_style.mp3',
  gaou: 'sons/gaou.mp3',
}
export type Son = keyof typeof FICHIERS

const sons = new Map<Son, Promise<AudioBuffer | null>>()
const enCours = new Map<Son, { source: AudioBufferSourceNode; debut: number }>()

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

const termines = new Map<Son, () => void>()

/** Appelle `fini` quand le son arrive au bout tout seul. */
export function quandFini(son: Son, fini: () => void) {
  termines.set(son, fini)
  return () => {
    if (termines.get(son) === fini) termines.delete(son)
  }
}

/** Depuis combien de secondes le son joue, ou null s'il ne joue pas. */
export function tempsSon(son: Son) {
  const a = contexteAudio()
  const lecture = enCours.get(son)
  return a && lecture ? a.currentTime - lecture.debut : null
}

export function arreterSon(son: Son) {
  enCours.get(son)?.source.stop()
  enCours.delete(son)
}

/**
 * Joue un son depuis le début et renvoie sa durée en secondes, 0 s'il n'a pas pu être joué.
 * `voulu` permet d'annuler si on n'en veut plus le temps que le fichier se charge.
 */
export async function jouerSon(son: Son, voulu = () => true) {
  const a = contexteAudio()
  const audio = await sons.get(son)
  if (!a || !audio || !voulu()) return 0
  arreterSon(son)
  const source = a.createBufferSource()
  source.buffer = audio
  source.connect(a.destination)
  source.onended = () => {
    // Un son arrêté exprès, ou remplacé par le même son, n'est pas fini.
    if (enCours.get(son)?.source !== source) return
    enCours.delete(son)
    termines.get(son)?.()
  }
  source.start()
  enCours.set(son, { source, debut: a.currentTime })
  return audio.duration
}
