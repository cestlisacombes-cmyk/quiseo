import { useEffect, useRef, useState } from 'react'

type Etat = { nom: 'ouverture' } | { nom: 'active'; reversible: boolean } | { nom: 'erreur'; message: string }

/** Vrai si l'appareil a une caméra avant et une caméra arrière. */
async function estReversible(piste: MediaStreamTrack) {
  if (!piste.getSettings().facingMode) return false
  const appareils = await navigator.mediaDevices.enumerateDevices()
  return appareils.filter((a) => a.kind === 'videoinput').length > 1
}

function expliquer(e: unknown) {
  const nom = e instanceof DOMException ? e.name : ''
  if (nom === 'NotAllowedError')
    return "La caméra est bloquée. Autorise-la dans les réglages du navigateur, puis réessaie."
  if (nom === 'NotFoundError') return 'Aucune caméra trouvée sur cet appareil.'
  if (nom === 'NotReadableError') return 'La caméra est déjà utilisée par une autre appli.'
  return "La caméra ne s'est pas ouverte."
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [etat, setEtat] = useState<Etat>({ nom: 'ouverture' })
  const [essai, setEssai] = useState(0)
  const [sens, setSens] = useState<'user' | 'environment'>('user')

  useEffect(() => {
    const video = videoRef.current!
    let annule = false
    let flux: MediaStream | undefined
    const fermer = () => flux?.getTracks().forEach((piste) => piste.stop())

    const ouvrir = async () => {
      if (!navigator.mediaDevices) {
        setEtat({ nom: 'erreur', message: "La caméra ne marche qu'en HTTPS ou sur localhost." })
        return
      }
      try {
        flux = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: sens, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (annule) return fermer()
        const [piste] = flux.getVideoTracks()
        piste.addEventListener('ended', () => {
          if (!annule) setEtat({ nom: 'erreur', message: "La caméra s'est arrêtée." })
        })
        video.srcObject = flux
        await video.play()
        const reversible = await estReversible(piste)
        if (!annule) setEtat({ nom: 'active', reversible })
      } catch (e) {
        fermer()
        if (annule) return
        console.error('Caméra', e)
        setEtat({ nom: 'erreur', message: expliquer(e) })
      }
    }
    void ouvrir()

    return () => {
      annule = true
      fermer()
      video.srcObject = null
    }
  }, [essai, sens])

  const reessayer = () => {
    setEtat({ nom: 'ouverture' })
    setEssai((n) => n + 1)
  }
  const retourner = () => {
    setEtat({ nom: 'ouverture' })
    setSens((s) => (s === 'user' ? 'environment' : 'user'))
  }
  return { videoRef, etat, reessayer, retourner, miroir: sens === 'user' }
}
