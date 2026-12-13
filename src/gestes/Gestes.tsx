import { Music, X } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import Kiceo from '../kiceo/Kiceo'
import type { Animation } from '../kiceo/modele'
import { arreterSon, jouerSon } from '../sons/effets'
import { chargerCorps, regarderCorps, type Point } from './corps'
import { Declencheur } from './declencheur'
import { chargerGestes, voitPeace } from './detection'
import './Gestes.css'
import { Historique } from './historique'
import { faitScuba } from './scuba'
import { fait67, mesurer67 } from './six7'

/** Pause entre deux regards sur l'image, pour laisser du temps au reste de l'appli. */
const PAUSE_MS = 50
/** Le ✌️ ne bouge pas, on peut le chercher moins souvent que les gestes qui bougent. */
const PEACE_TOUS_LES = 3
/** Temps pendant lequel la bannière du scuba reste affichée. */
const BANNIERE_MS = 3500
/** Si la musique ne se lance pas, Kicéo fait quand même le scuba un moment. */
const SCUBA_SANS_MUSIQUE_MS = 6000

const REGLAGE = new URLSearchParams(location.search).has('reglage')

export type Geste = 'peace' | '67' | 'scuba'

const ANIMATIONS: Record<Geste, Animation> = { peace: 'Peace', '67': '67', scuba: 'Scuba' }

type Scuba = { nom: string | null; fin: number }

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  /** Les gestes qu'on n'a pas coupés. */
  actifs: Record<Geste, boolean>
  /** Rempli avec l'image de Kicéo quand il est à l'écran, pour le mettre sur les photos. */
  kiceoRef: RefObject<HTMLCanvasElement | null>
  /** Le prénom de la personne dont le nez est à cet endroit de l'image, s'il est reconnu. */
  nomDe: (nez: Point) => string | null
}

/** Cherche les gestes devant la caméra. Kicéo les fait aussi, tant qu'on continue. */
export default function Gestes({ videoRef, actifs, kiceoRef, nomDe }: Props) {
  const coinRef = useRef<HTMLDivElement>(null)
  const [geste, setGeste] = useState<Geste | null>(null)
  // Quand Kicéo s'en va, il garde son dernier geste jusqu'à ce qu'on ne le voie plus.
  const [dernier, setDernier] = useState<Geste>('peace')
  if (geste && geste !== dernier) setDernier(geste)
  const [scuba, setScuba] = useState<Scuba | null>(null)
  const scubaRef = useRef<Scuba | null>(null)
  const [banniere, setBanniere] = useState(false)
  const [mesures, setMesures] = useState('')

  const { peace, '67': six7, scuba: scubaActif } = actifs

  useEffect(() => {
    const historique = new Historique()
    const tenus = {
      peace: new Declencheur({ tenir: 400, relacher: 700 }),
      // Ces deux-là demandent déjà plusieurs allers-retours, pas besoin d'attendre en plus.
      '67': new Declencheur({ tenir: 0, relacher: 800 }),
      scuba: new Declencheur({ tenir: 0, relacher: 300 }),
    }
    const avant = { peace: false, '67': false, scuba: false }
    let peaceVu = false
    let tour = 0
    let annule = false
    let minuteur = 0

    const lancerScuba = async (nez: Point) => {
      const debut = performance.now()
      const nouveau = { nom: nomDe(nez), fin: debut + SCUBA_SANS_MUSIQUE_MS }
      scubaRef.current = nouveau
      setScuba(nouveau)
      setBanniere(true)
      arreterSon('peace')
      arreterSon('67')
      const duree = await jouerSon('scuba')
      if (duree && scubaRef.current === nouveau) {
        const avecMusique = { ...nouveau, fin: debut + duree * 1000 }
        scubaRef.current = avecMusique
        setScuba(avecMusique)
      }
    }

    const chercher = async () => {
      const [mains, corps] = await Promise.all([
        peace ? chargerGestes() : null,
        six7 || scubaActif ? chargerCorps() : null,
      ])
      const boucle = () => {
        if (annule) return
        minuteur = window.setTimeout(boucle, PAUSE_MS)
        const video = videoRef.current
        if (!video?.videoWidth) return
        const t = performance.now()
        if (mains && tour++ % PEACE_TOUS_LES === 0) peaceVu = voitPeace(mains, video)
        const personnes = historique.voir(corps ? regarderCorps(corps, video) : [], t)
        const nezScuba = scubaActif ? personnes.map(faitScuba).find(Boolean) : null

        const maintenant = {
          peace: tenus.peace.voir(peaceVu, t),
          '67': tenus['67'].voir(six7 && personnes.some(fait67), t),
          scuba: tenus.scuba.voir(!!nezScuba, t),
        }
        const enScuba = !!scubaRef.current && t < scubaRef.current.fin
        if (scubaRef.current && !enScuba) {
          scubaRef.current = null
          setScuba(null)
        }
        // Pendant la musique du scuba, les autres gestes ne coupent pas la fête.
        if (maintenant.scuba && !avant.scuba && !enScuba) void lancerScuba(nezScuba!)
        else if (!enScuba) {
          if (maintenant.peace && !avant.peace) void jouerSon('peace')
          if (maintenant['67'] && !avant['67']) void jouerSon('67')
        }
        Object.assign(avant, maintenant)

        setGeste((actuel) => {
          if (scubaRef.current) return 'scuba'
          if (actuel && actuel !== 'scuba' && maintenant[actuel]) return actuel
          return maintenant.peace ? 'peace' : maintenant['67'] ? '67' : null
        })

        if (REGLAGE) {
          const m = personnes.map(mesurer67).find(Boolean)
          setMesures(
            `${personnes.length} corps · 67 : ` +
              (m
                ? `mouvement ${m.amplitudes.map((a) => a.toFixed(2)).join(' et ')}, ` +
                  `opposition ${m.opposition.toFixed(2)}, changements ${m.changements}`
                : 'pas les deux mains'),
          )
        }
      }
      boucle()
    }
    chercher().catch((e) => console.error('Gestes', e))

    return () => {
      annule = true
      clearTimeout(minuteur)
      setGeste(null)
    }
  }, [videoRef, peace, six7, scubaActif, nomDe])

  // En quittant la caméra, la musique s'arrête aussi.
  useEffect(() => () => arreterSon('scuba'), [])

  useEffect(() => {
    if (!banniere) return
    const minuteur = setTimeout(() => setBanniere(false), BANNIERE_MS)
    return () => clearTimeout(minuteur)
  }, [banniere])

  useEffect(() => {
    if (!geste) return
    kiceoRef.current = coinRef.current!.querySelector('canvas')
    return () => {
      kiceoRef.current = null
    }
  }, [geste, kiceoRef])

  const arreterScuba = () => {
    arreterSon('scuba')
    scubaRef.current = null
    setScuba(null)
    setBanniere(false)
  }

  return (
    <>
      <div ref={coinRef} className={`coin-kiceo ${geste ? 'visible' : ''}`} aria-hidden={!geste}>
        <Kiceo animation={ANIMATIONS[geste ?? dernier]} fixe enPause={!geste} />
      </div>
      {banniere && scuba && (
        <div className="banniere" role="status">
          <strong>SCUBA !</strong>
          {scuba.nom ? `${scuba.nom} a lancé le scuba` : "C'est parti pour le scuba"}
        </div>
      )}
      {scuba && (
        <button type="button" className="pastille musique" onClick={arreterScuba}>
          <Music aria-hidden="true" /> Scuba en cours <X aria-label="Arrêter la musique" />
        </button>
      )}
      {REGLAGE && <p className="pastille mesures">{mesures}</p>}
    </>
  )
}
