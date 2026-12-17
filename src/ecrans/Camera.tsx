import { ArrowLeft, Gamepad2, Hand, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { prenomDessous, type Cadre } from '../camera/cadres'
import { chargerDetecteur, trouverVisages, type Visage } from '../camera/detection'
import { tete, versEcran, type Boite } from '../camera/geometrie'
import { AGRANDISSEMENT, chargerReconnaissance, INCONNU } from '../camera/reconnaissance'
import { Suivi } from '../camera/suivi'
import { useCamera } from '../camera/useCamera'
import { prenom } from '../copains'
import Filtres from '../filtres/Filtres'
import { SANS_FILTRE, type Calque, type Choix } from '../filtres/liste'
import PanneauFiltres from '../filtres/PanneauFiltres'
import Gestes from '../gestes/Gestes'
import PanneauGestes from '../gestes/PanneauGestes'
import ChoixJeu, { type Jeu } from '../jeux/ChoixJeu'
import Memory from '../jeux/Memory'
import QuiADit from '../jeux/QuiADit'
import AppareilPhoto from '../photos/AppareilPhoto'
import { useReglage } from '../reglages'
import './Camera.css'

/** Temps entre deux calculs d'empreintes. */
const RECONNAITRE_MS = 400
/** Au-delà, un visage est considéré comme perdu de vue. */
const VISIBLE_MS = 150

const REGLAGE = new URLSearchParams(location.search).has('reglage')

type EtatReconnaissance = 'chargement' | 'active' | 'absente' | 'erreur'

const ASTUCES: Record<EtatReconnaissance, string> = {
  chargement: 'Kicéo cherche ses lunettes...',
  active: '',
  absente: 'Kicéo ne connaît encore personne, il manque les fichiers du Drive dans public/modeles',
  erreur: "La reconnaissance n'a pas réussi à se lancer",
}

function Visage({ boite, texte, inconnu, score }: Cadre) {
  const { x, y, l, h } = boite
  return (
    <div
      className={`visage ${inconnu ? 'inconnu' : ''}`}
      style={{ transform: `translate(${x}px, ${y}px)`, width: l, height: h }}
    >
      {texte && (
        <span className={`etiquette ${prenomDessous(boite) ? 'dessous' : ''}`}>
          {texte}
          {inconnu && <small>?</small>}
          {REGLAGE && score !== undefined && <small>{score.toFixed(2)}</small>}
        </span>
      )}
    </div>
  )
}

export default function Camera({ onRetour }: { onRetour: () => void }) {
  const { videoRef, etat, reessayer, retourner, miroir } = useCamera()
  const [cadres, setCadres] = useState<Cadre[]>([])
  const [erreurDetection, setErreurDetection] = useState(false)
  const [reconnaissance, setReconnaissance] = useState<EtatReconnaissance>('chargement')
  const [agrandissement, setAgrandissement] = useState(AGRANDISSEMENT)
  const agrandissementRef = useRef(AGRANDISSEMENT)
  const [peace, setPeace] = useReglage('peace')
  const [six7, setSix7] = useReglage('67')
  const [scuba, setScuba] = useReglage('scuba')
  const [kiceoPhoto, setKiceoPhoto] = useReglage('kiceo-photo')
  const kiceoRef = useRef<HTMLCanvasElement>(null)
  const suiviRef = useRef<Suivi>(null)

  // Le visage qui contient ce nez, ou à défaut le plus proche, s'il n'est pas trop loin.
  const nomDe = useCallback(({ x, y }: { x: number; y: number }) => {
    const ecart = (b: Boite) => Math.hypot(b.x + b.l / 2 - x, b.y + b.h / 2 - y) / b.l
    const [piste] = (suiviRef.current?.pistes ?? [])
      .filter((p) => p.nom && p.nom !== INCONNU && ecart(p.boite) < 0.9)
      .sort((a, b) => ecart(a.boite) - ecart(b.boite))
    return piste ? prenom(piste.nom!) : null
  }, [])
  // Les copains reconnus en ce moment, pour le mini-jeu.
  const reconnusMaintenant = useCallback(() => {
    const t = performance.now()
    return (suiviRef.current?.pistes ?? [])
      .filter((p) => t - p.vuLe < VISIBLE_MS && p.nom && p.nom !== INCONNU)
      .map((p) => p.nom!)
  }, [])
  const [jeu, setJeu] = useState<Jeu | 'choix' | null>(null)
  const fermerJeu = useCallback(() => setJeu(null), [])
  const [panneau, setPanneau] = useState<'gestes' | 'filtres' | null>(null)
  const [filtres, setFiltres] = useState<Choix>(SANS_FILTRE)
  const visagesRef = useRef<{ visages: Visage[]; t: number }>({ visages: [], t: 0 })
  const filtreRef = useRef<HTMLCanvasElement>(null)
  const calquesRef = useRef<Calque[]>([])
  const avecFiltre = Object.entries(filtres).some(([cle, v]) => v !== SANS_FILTRE[cle as keyof Choix])
  const basculer = (nom: 'gestes' | 'filtres') => setPanneau(panneau === nom ? null : nom)
  const active = etat.nom === 'active'

  useEffect(() => {
    if (!active) return
    const video = videoRef.current!
    const suivi = new Suivi()
    suiviRef.current = suivi
    let annule = false
    // Sans reconnaissance, tout le monde est inconnu.
    let tousInconnus = false
    let image = 0

    const detecter = async () => {
      const detecteur = await chargerDetecteur()
      let derniere = -1
      const boucle = () => {
        if (annule) return
        image = requestAnimationFrame(boucle)
        if (video.currentTime === derniere || !video.videoWidth) return
        derniere = video.currentTime
        const visages = trouverVisages(detecteur, video)
        visagesRef.current = { visages, t: performance.now() }
        suivi.avancer(
          visages.map((v) => v.boite),
          performance.now(),
        )
        const taille = { l: video.videoWidth, h: video.videoHeight }
        const ecran = { l: video.clientWidth, h: video.clientHeight }
        setCadres(
          suivi.pistes.map((p) => {
            const inconnu = tousInconnus || p.nom === INCONNU
            return {
              id: p.id,
              boite: versEcran(tete(p.affichee), taille, ecran, miroir),
              texte: inconnu ? INCONNU : p.nom && prenom(p.nom),
              inconnu,
              score: p.votes.at(-1)?.score,
            }
          }),
        )
      }
      boucle()
    }

    const reconnaitre = async () => {
      const r = await chargerReconnaissance()
      if (annule) return
      tousInconnus = !r
      setReconnaissance(r ? 'active' : 'absente')
      while (r && !annule) {
        const debut = performance.now()
        // On saute les visages perdus, leur boîte ne correspond plus à l'image.
        const visages = suivi.pistes
          .filter((p) => debut - p.vuLe < VISIBLE_MS)
          .map((p) => ({
            id: p.id,
            entree: r.decouper(video, p.boite, agrandissementRef.current),
          }))
        for (const { id, entree } of visages) suivi.voter(id, await r.reconnaitre(entree))
        const reste = RECONNAITRE_MS - (performance.now() - debut)
        await new Promise((suite) => setTimeout(suite, Math.max(50, reste)))
      }
    }

    detecter().catch((e) => {
      console.error('Détection', e)
      if (!annule) setErreurDetection(true)
    })
    reconnaitre().catch((e) => {
      console.error('Reconnaissance', e)
      tousInconnus = true
      if (!annule) setReconnaissance('erreur')
    })

    return () => {
      annule = true
      cancelAnimationFrame(image)
      setCadres([])
    }
  }, [active, miroir, videoRef])

  const reconnus = cadres.filter((c) => c.texte && !c.inconnu).length
  const astuce = erreurDetection ? "La détection des visages n'a pas démarré" : ASTUCES[reconnaissance]

  return (
    <main className="camera">
      <video ref={videoRef} className={miroir ? 'miroir' : ''} playsInline muted />
      {active && avecFiltre && (
        <Filtres
          videoRef={videoRef}
          visagesRef={visagesRef}
          miroir={miroir}
          choix={filtres}
          imageRef={filtreRef}
          calquesRef={calquesRef}
        />
      )}
      {cadres.map((c) => (
        <Visage key={c.id} {...c} />
      ))}

      <header>
        <button type="button" className="bouton-rond" onClick={onRetour} aria-label="Retour">
          <ArrowLeft />
        </button>
        {active && (
          <p className="pastille direct">
            En direct · {reconnus} {reconnus > 1 ? 'copains reconnus' : 'copain reconnu'}
          </p>
        )}
        <div className="actions">
          <button
            type="button"
            className={panneau === 'gestes' ? 'ouvert' : ''}
            onClick={() => basculer('gestes')}
            aria-expanded={panneau === 'gestes'}
            aria-controls="panneau-gestes"
          >
            <span className="bouton-rond">
              <Hand aria-hidden="true" />
            </span>
            Gestes
          </button>
          <button
            type="button"
            className={panneau === 'filtres' || avecFiltre ? 'ouvert' : ''}
            onClick={() => basculer('filtres')}
            aria-expanded={panneau === 'filtres'}
            aria-controls="panneau-filtres"
          >
            <span className="bouton-rond">
              <Sparkles aria-hidden="true" />
            </span>
            Filtres
          </button>
          <button
            type="button"
            className={jeu ? 'ouvert' : ''}
            onClick={() => {
              setJeu(jeu ? null : 'choix')
              setPanneau(null)
            }}
            aria-haspopup="dialog"
          >
            <span className="bouton-rond">
              <Gamepad2 aria-hidden="true" />
            </span>
            Mini-jeux
          </button>
        </div>
      </header>

      {etat.nom === 'ouverture' && <p className="message">Autorise la caméra pour commencer</p>}
      {etat.nom === 'erreur' && (
        <div className="message" role="alert">
          <p>{etat.message}</p>
          <button type="button" className="bouton-anis" onClick={reessayer}>
            Réessayer
          </button>
        </div>
      )}
      {active && (peace || six7 || scuba) && (
        <Gestes
          videoRef={videoRef}
          actifs={{ peace, '67': six7, scuba }}
          kiceoRef={kiceoRef}
          nomDe={nomDe}
        />
      )}
      <AppareilPhoto
        videoRef={videoRef}
        active={active}
        miroir={miroir}
        cadres={cadres}
        kiceoRef={kiceoPhoto ? kiceoRef : undefined}
        filtreRef={filtreRef}
        calquesRef={calquesRef}
        onRetourner={etat.nom === 'active' && etat.reversible ? retourner : undefined}
      />
      {panneau === 'filtres' && <PanneauFiltres choix={filtres} onChoix={setFiltres} />}
      {panneau === 'gestes' && (
        <PanneauGestes
          peace={peace}
          onPeace={setPeace}
          six7={six7}
          onSix7={setSix7}
          scuba={scuba}
          onScuba={setScuba}
          kiceoPhoto={kiceoPhoto}
          onKiceoPhoto={setKiceoPhoto}
        />
      )}
      {jeu === 'choix' && (
        <ChoixJeu reconnaissance={active && reconnaissance === 'active'} onChoix={setJeu} onFermer={fermerJeu} />
      )}
      {active && jeu === 'qui-a-dit' && <QuiADit reconnus={reconnusMaintenant} onFermer={fermerJeu} />}
      {jeu === 'memory' && <Memory onFermer={fermerJeu} />}
      {active && astuce && !jeu && <p className="pastille astuce">{astuce}</p>}
      {REGLAGE && (
        <label className="pastille reglage">
          Agrandissement {agrandissement.toFixed(2)}
          <input
            type="range"
            min="1"
            max="1.3"
            step="0.05"
            value={agrandissement}
            onChange={(e) => {
              agrandissementRef.current = e.target.valueAsNumber
              setAgrandissement(e.target.valueAsNumber)
            }}
          />
        </label>
      )}
    </main>
  )
}
