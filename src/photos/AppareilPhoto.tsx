import { Camera, SwitchCamera, Timer, X } from 'lucide-react'
import { useEffect, useEffectEvent, useState, type RefObject } from 'react'
import { dessinerCadres, type Cadre } from '../camera/cadres'
import { partieVisible } from '../camera/geometrie'
import { bip, declic } from '../sons/notes'
import { usePhotos } from './usePhotos'
import Visionneuse from './Visionneuse'
import './AppareilPhoto.css'

const RETARDS = [0, 3, 10]

/** Photographie ce qu'on voit à l'écran, avec les cadres et Kicéo mais sans les boutons. */
function photographier(
  video: HTMLVideoElement,
  miroir: boolean,
  cadres: Cadre[],
  kiceo: HTMLCanvasElement | null,
) {
  const z = partieVisible(
    { l: video.videoWidth, h: video.videoHeight },
    { l: video.clientWidth, h: video.clientHeight },
  )
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(z.l)
  canvas.height = Math.round(z.h)
  const ctx = canvas.getContext('2d')!
  ctx.save()
  if (miroir) {
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, z.x, z.y, z.l, z.h, 0, 0, canvas.width, canvas.height)
  ctx.restore()
  const echelle = canvas.width / video.clientWidth
  dessinerCadres(ctx, cadres, echelle)
  if (kiceo) {
    const { x, y, width, height } = kiceo.getBoundingClientRect()
    ctx.drawImage(kiceo, x * echelle, y * echelle, width * echelle, height * echelle)
  }
  // canvas.toBlob attend que la page soit au repos, et avec la caméra ça prend plus d'une seconde.
  return fetch(canvas.toDataURL('image/jpeg', 0.92)).then((r) => r.blob())
}

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  active: boolean
  miroir: boolean
  cadres: Cadre[]
  /** Kicéo quand il est à l'écran. Absent si on ne le veut pas sur les photos. */
  kiceoRef?: RefObject<HTMLCanvasElement | null>
  /** Absent s'il n'y a qu'une caméra. */
  onRetourner?: () => void
}

export default function AppareilPhoto({
  videoRef,
  active,
  miroir,
  cadres,
  kiceoRef,
  onRetourner,
}: Props) {
  const { photos, erreur, ajouter, supprimer } = usePhotos()
  const [retard, setRetard] = useState(0)
  /** Secondes restantes du retardateur, null s'il n'est pas lancé. */
  const [compte, setCompte] = useState<number | null>(null)
  const [flash, setFlash] = useState(0)
  const [ouverte, setOuverte] = useState(false)

  const prendre = async () => {
    const video = videoRef.current
    if (!active || !video?.videoWidth) return
    setFlash((n) => n + 1)
    declic()
    const noms = cadres.flatMap((c) => (c.texte && !c.inconnu ? [c.texte] : []))
    const image = await photographier(video, miroir, cadres, kiceoRef?.current ?? null)
    await ajouter(image, [...new Set(noms)])
  }

  const decompter = useEffectEvent(() => {
    if (compte === null) return
    if (compte > 1) {
      setCompte(compte - 1)
    } else {
      setCompte(null)
      void prendre()
    }
  })

  useEffect(() => {
    if (compte === null) return
    bip()
    const minuteur = setTimeout(decompter, 1000)
    return () => clearTimeout(minuteur)
  }, [compte])

  const declencher = () => {
    if (compte !== null) setCompte(null)
    else if (retard) setCompte(retard)
    else void prendre()
  }

  return (
    <>
      {flash > 0 && <div key={`flash-${flash}`} className="flash" />}
      {compte !== null && (
        <div key={`compte-${compte}`} className="compte" role="status">
          {compte}
        </div>
      )}

      <div className="appareil">
        <div className="cote">
          {photos.length > 0 && (
            <button
              type="button"
              className="miniature"
              onClick={() => setOuverte(true)}
              aria-label="Voir les photos prises"
            >
              <img key={photos[0].date} src={photos[0].url} alt="" />
            </button>
          )}
        </div>
        <button
          type="button"
          className="declencheur"
          onClick={declencher}
          disabled={!active}
          aria-label={compte === null ? 'Prendre une photo' : 'Annuler le retardateur'}
        >
          <span>{compte === null ? <Camera size={32} /> : <X size={32} />}</span>
        </button>
        <div className="cote droite">
          <button
            type="button"
            className={`bouton-rond ${retard ? 'choisi' : ''}`}
            onClick={() => setRetard(RETARDS[(RETARDS.indexOf(retard) + 1) % RETARDS.length])}
            disabled={compte !== null}
            aria-label={retard ? `Retardateur de ${retard} secondes` : 'Sans retardateur'}
          >
            {retard ? `${retard}s` : <Timer />}
          </button>
          {onRetourner && (
            <button
              type="button"
              className="bouton-rond"
              onClick={onRetourner}
              disabled={compte !== null}
              aria-label="Changer de caméra"
            >
              <SwitchCamera />
            </button>
          )}
        </div>
      </div>

      {erreur && (
        <p className="pastille erreur-photo" role="alert">
          {erreur}
        </p>
      )}
      {ouverte && photos.length > 0 && (
        <Visionneuse photos={photos} onSupprimer={supprimer} onFermer={() => setOuverte(false)} />
      )}
    </>
  )
}
