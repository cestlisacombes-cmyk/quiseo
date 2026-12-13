import { useEffect, useRef, useState, type RefObject } from 'react'
import Kiceo from '../kiceo/Kiceo'
import type { Animation } from '../kiceo/modele'
import { jouerChipiGang } from '../sons/chipiGang'
import { Declencheur } from './declencheur'
import { chargerGestes, regarderMains } from './detection'
import './Gestes.css'
import { Detecteur67 } from './six7'

/** Pause entre deux recherches de geste, pour laisser du temps au reste de l'appli. */
const PAUSE_MS = 120
/** Avec deux mains à l'écran on regarde plus souvent, le 67 va vite. */
const PAUSE_DEUX_MAINS_MS = 45

export type Geste = 'peace' | '67'

const ANIMATIONS: Record<Geste, Animation> = { peace: 'Peace', '67': '67' }

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  /** Les gestes qu'on n'a pas coupés. */
  actifs: Record<Geste, boolean>
  /** Rempli avec l'image de Kicéo quand il est à l'écran, pour le mettre sur les photos. */
  kiceoRef: RefObject<HTMLCanvasElement | null>
}

/** Cherche les gestes devant la caméra. Kicéo les fait aussi, tant qu'on continue. */
export default function Gestes({ videoRef, actifs, kiceoRef }: Props) {
  const coinRef = useRef<HTMLDivElement>(null)
  const [geste, setGeste] = useState<Geste | null>(null)
  // Quand Kicéo s'en va, il garde son dernier geste jusqu'à ce qu'on ne le voie plus.
  const [dernier, setDernier] = useState<Geste>('peace')
  if (geste && geste !== dernier) setDernier(geste)

  const { peace, '67': six7 } = actifs

  useEffect(() => {
    const detecteur67 = new Detecteur67()
    const posePeace = new Declencheur({ tenir: 400, relacher: 700 })
    // Le détecteur demande déjà plusieurs allers-retours, pas besoin d'attendre en plus.
    const pose67 = new Declencheur({ tenir: 0, relacher: 800 })
    let annule = false
    let minuteur = 0

    const chercher = async () => {
      const reconnaisseur = await chargerGestes()
      const boucle = () => {
        if (annule) return
        const video = videoRef.current
        let pause = PAUSE_MS
        if (video?.videoWidth) {
          const t = performance.now()
          const vu = regarderMains(reconnaisseur, video)
          const tenus: Record<Geste, boolean> = {
            peace: posePeace.voir(peace && vu.peace, t),
            '67': pose67.voir(six7 && detecteur67.voir(vu.mains, t), t),
          }
          // Le geste en cours reste prioritaire jusqu'à ce qu'il s'arrête.
          setGeste((avant) =>
            avant && tenus[avant] ? avant : tenus.peace ? 'peace' : tenus['67'] ? '67' : null,
          )
          if (six7 && vu.mains.length > 1) pause = PAUSE_DEUX_MAINS_MS
        }
        minuteur = window.setTimeout(boucle, pause)
      }
      boucle()
    }
    chercher().catch((e) => console.error('Gestes', e))

    return () => {
      annule = true
      clearTimeout(minuteur)
      setGeste(null)
    }
  }, [videoRef, peace, six7])

  useEffect(() => {
    if (!geste) return
    if (geste === 'peace') void jouerChipiGang()
    kiceoRef.current = coinRef.current!.querySelector('canvas')
    return () => {
      kiceoRef.current = null
    }
  }, [geste, kiceoRef])

  return (
    <div ref={coinRef} className={`coin-kiceo ${geste ? 'visible' : ''}`} aria-hidden={!geste}>
      <Kiceo animation={ANIMATIONS[geste ?? dernier]} fixe enPause={!geste} />
    </div>
  )
}
