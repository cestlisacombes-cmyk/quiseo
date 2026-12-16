import { Camera, SwitchCamera, Timer, X } from 'lucide-react'
import { useEffect, useEffectEvent, useState, type RefObject } from 'react'
import { dessinerCadres, type Cadre } from '../camera/cadres'
import { partieVisible } from '../camera/geometrie'
import type { Calque } from '../filtres/liste'
import { bip, declic } from '../sons/notes'
import { usePhotos } from './usePhotos'
import Visionneuse from './Visionneuse'
import './AppareilPhoto.css'

const RETARDS = [0, 3, 10]

/** Ce qu'on dessine sur la photo en plus de la vidéo. */
type Dessus = {
  cadres: Cadre[]
  /** Kicéo des gestes, s'il est à l'écran et qu'on le veut sur les photos. */
  kiceo: HTMLCanvasElement | null
  /** L'image avec un filtre, à prendre à la place de la vidéo. */
  filtre: HTMLCanvasElement | null
  calques: Calque[]
}

/** Photographie ce qu'on voit à l'écran, avec les cadres, les filtres et Kicéo mais sans les boutons. */
function photographier(video: HTMLVideoElement, miroir: boolean, { cadres, kiceo, filtre, calques }: Dessus) {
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
  // L'image filtrée a la même taille que la vidéo, on la découpe pareil.
  ctx.drawImage(filtre ?? video, z.x, z.y, z.l, z.h, 0, 0, canvas.width, canvas.height)
  ctx.restore()
  const echelle = canvas.width / video.clientWidth
  for (const c of calques) {
    ctx.save()
    ctx.scale(echelle, echelle)
    ctx.translate(c.x + c.l * c.ox, c.y + c.h * c.oy)
    ctx.rotate(c.angle)
    ctx.drawImage(c.canvas, -c.l * c.ox, -c.h * c.oy, c.l, c.h)
    ctx.restore()
  }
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
  /** L'image filtrée, quand un filtre change les couleurs ou les visages. */
  filtreRef: RefObject<HTMLCanvasElement | null>
  calquesRef: RefObject<Calque[]>
  /** Absent s'il n'y a qu'une caméra. */
  onRetourner?: () => void
}

export default function AppareilPhoto({
  videoRef,
  active,
  miroir,
  cadres,
  kiceoRef,
  filtreRef,
  calquesRef,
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
    const image = await photographier(video, miroir, {
      cadres,
      kiceo: kiceoRef?.current ?? null,
      filtre: filtreRef.current,
      calques: calquesRef.current,
    })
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
