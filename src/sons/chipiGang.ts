import { telecharger } from '../chemin'
import { contexteAudio } from './notes'

let son: Promise<AudioBuffer | null> | undefined
let enCours: AudioBufferSourceNode | undefined

async function lire() {
  const a = contexteAudio()
  const fichier = a && (await telecharger('sons/sonchipigang.wav'))
  return fichier ? a.decodeAudioData(await fichier.arrayBuffer()) : null
}

/** À appeler une fois le son débloqué, pour que le fichier soit prêt au premier signe. */
export function preparerChipiGang() {
  son ??= lire().catch((e) => {
    console.warn('sonchipigang.wav illisible', e)
    son = undefined
    return null
  })
}

/** Joue le son du gang depuis le début, même s'il n'était pas fini. */
export async function jouerChipiGang() {
  const a = contexteAudio()
  const audio = await son
  if (!a || !audio) return
  enCours?.stop()
  enCours = a.createBufferSource()
  enCours.buffer = audio
  enCours.connect(a.destination)
  enCours.start()
}
