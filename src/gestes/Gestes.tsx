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
/** Temps pendant lequel la bannière reste affichée. */
const BANNIERE_MS = 3500
/** Si la musique ne se lance pas, Kicéo fait quand même son geste un moment. */
const SANS_MUSIQUE_MS = 6000

const REGLAGE = new URLSearchParams(location.search).has('reglage')

export type Geste = 'peace' | '67' | 'scuba'

const ANIMATIONS: Record<Geste, Animation> = { peace: 'Peace', '67': '67', scuba: 'Scuba' }

/** Les gestes qui lancent leur musique jusqu'au bout, avec Kicéo en grand au milieu. */
type Fete = { geste: '67' | 'scuba'; nom: string | null; fin: number }

const TEXTES = {
  '67': {
    titre: '67 !',
    avecNom: (nom: string) => `${nom} lance un 67`,
    sansNom: "C'est parti pour le 67",
    pastille: '67 en cours',
  },
  scuba: {
    titre: 'SCUBA !',
    avecNom: (nom: string) => `${nom} lance le scuba`,
    sansNom: "C'est parti pour le scuba",
    pastille: 'Scuba en cours',
  },
}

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
  const [fete, setFete] = useState<Fete | null>(null)
  const feteRef = useRef<Fete | null>(null)
  const [banniere, setBanniere] = useState(false)
  const [mesures, setMesures] = useState('')

  const { peace, '67': six7, scuba: scubaActif } = actifs

  useEffect(() => {
    const historique = new Historique()
    const tenus = {
      peace: new Declencheur({ tenir: 400, relacher: 700 }),
      // Ces deux-là demandent déjà plusieurs allers-retours, pas besoin d'attendre en plus.
      '67': new Declencheur({ tenir: 0, relacher: 300 }),
      scuba: new Declencheur({ tenir: 0, relacher: 300 }),
    }
    const avant = { peace: false, '67': false, scuba: false }
    let peaceVu = false
    let tour = 0
    let annule = false
    let minuteur = 0

    const lancer = async (geste: Fete['geste'], nez: Point) => {
      const debut = performance.now()
      const nouvelle = { geste, nom: nomDe(nez), fin: debut + SANS_MUSIQUE_MS }
      feteRef.current = nouvelle
      setFete(nouvelle)
      setBanniere(true)
      arreterSon('peace')
      const duree = await jouerSon(geste, () => feteRef.current === nouvelle)
      if (duree && feteRef.current === nouvelle) {
        const avecMusique = { ...nouvelle, fin: debut + duree * 1000 }
        feteRef.current = avecMusique
        setFete(avecMusique)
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
        const nez67 = six7 ? personnes.find(fait67)?.at(-1)?.nez : null

        const maintenant = {
          peace: tenus.peace.voir(peaceVu, t),
          '67': tenus['67'].voir(!!nez67, t),
          scuba: tenus.scuba.voir(!!nezScuba, t),
        }
        const enFete = !!feteRef.current && t < feteRef.current.fin
        if (feteRef.current && !enFete) {
          feteRef.current = null
          setFete(null)
        }
        // Pendant une musique, les autres gestes ne coupent pas la fête.
        if (!enFete) {
          if (maintenant.scuba && !avant.scuba) void lancer('scuba', nezScuba!)
          else if (maintenant['67'] && !avant['67']) void lancer('67', nez67!)
          else if (maintenant.peace && !avant.peace) void jouerSon('peace')
        }
        Object.assign(avant, maintenant)

        setGeste(feteRef.current?.geste ?? (maintenant.peace ? 'peace' : null))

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
  useEffect(
    () => () => {
      arreterSon('scuba')
      arreterSon('67')
    },
    [],
  )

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

  const arreterFete = () => {
    if (fete) arreterSon(fete.geste)
    feteRef.current = null
    setFete(null)
    setBanniere(false)
  }
  const textes = fete && TEXTES[fete.geste]
  // Le ✌️ reste discret dans le coin, le 67 et le scuba prennent toute la place.
  const auCentre = (geste ?? dernier) !== 'peace'

  return (
    <>
      <div
        ref={coinRef}
        className={`coin-kiceo ${auCentre ? 'au-centre' : ''} ${geste ? 'visible' : ''}`}
        aria-hidden={!geste}
      >
        <Kiceo animation={ANIMATIONS[geste ?? dernier]} fixe enPause={!geste} />
      </div>
      {banniere && fete && textes && (
        <div className="banniere" role="status">
          <strong>{textes.titre}</strong>
          {fete.nom ? textes.avecNom(fete.nom) : textes.sansNom}
        </div>
      )}
      {fete && textes && (
        <button type="button" className="pastille musique" onClick={arreterFete}>
          <Music aria-hidden="true" /> {textes.pastille} <X aria-label="Arrêter la musique" />
        </button>
      )}
      {REGLAGE && <p className="pastille mesures">{mesures}</p>}
    </>
  )
}
