import { Camera, PenLine, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { prenom } from '../copains'
import { bip } from '../sons/notes'
import { bonPrenom, juger, Pioche, type Phrase, type Verdict } from './phrases'
import './QuiADit.css'

/** Le temps pour mettre seulement l'auteur devant la caméra. */
const SECONDES = 5

type Etape =
  | { nom: 'question' }
  | { nom: 'camera'; reste: number }
  | { nom: 'ecrire' }
  | { nom: 'reponse'; bon: boolean; message: string }

type Props = {
  /** Les copains reconnus en ce moment devant la caméra, par leur nom de copains.json. */
  reconnus: () => string[]
  onFermer: () => void
}

function expliquer(verdict: Verdict, phrase: Phrase, vus: string[]) {
  const auteur = prenom(phrase.auteur)
  const noms = vus.map(prenom).join(' et ')
  switch (verdict) {
    case 'gagne':
      return `Bravo, c'était bien ${auteur} !`
    case 'trop':
      return `C'était ${auteur}, mais il fallait le montrer seul : Kicéo a vu ${noms}.`
    case 'faux':
      return `Raté, Kicéo a vu ${noms}. C'était ${auteur} !`
    case 'personne':
      return `Kicéo n'a reconnu personne. C'était ${auteur} !`
  }
}

/** Le mini-jeu "Qui a dit ça ?" : une phrase de la bande, il faut trouver qui l'a écrite. */
export default function QuiADit({ reconnus, onFermer }: Props) {
  const [pioche] = useState(() => new Pioche())
  const [phrase, setPhrase] = useState(() => pioche.tirer())
  const [etape, setEtape] = useState<Etape>({ nom: 'question' })
  const [score, setScore] = useState({ bons: 0, joues: 0 })
  const [ecrit, setEcrit] = useState('')
  const reconnusRef = useRef(reconnus)
  useEffect(() => {
    reconnusRef.current = reconnus
  })

  const repondre = (bon: boolean, message: string) => {
    setScore((s) => ({ bons: s.bons + (bon ? 1 : 0), joues: s.joues + 1 }))
    setEtape({ nom: 'reponse', bon, message })
  }

  // Le compte à rebours, puis on regarde qui est devant la caméra.
  const enCamera = etape.nom === 'camera'
  useEffect(() => {
    if (!enCamera) return
    const debut = performance.now()
    let affiche = SECONDES
    bip()
    const minuteur = setInterval(() => {
      const reste = SECONDES - Math.floor((performance.now() - debut) / 1000)
      if (reste > 0) {
        if (reste !== affiche) {
          affiche = reste
          bip()
          setEtape({ nom: 'camera', reste })
        }
        return
      }
      clearInterval(minuteur)
      const vus = [...new Set(reconnusRef.current())]
      const verdict = juger(vus, phrase.auteur)
      repondre(verdict === 'gagne', expliquer(verdict, phrase, vus))
    }, 100)
    return () => clearInterval(minuteur)
  }, [enCamera, phrase])

  const suivante = () => {
    setPhrase(pioche.tirer())
    setEcrit('')
    setEtape({ nom: 'question' })
  }

  return (
    <section className={`qui-a-dit etape-${etape.nom}`} aria-label="Qui a dit ça ?">
      <header>
        <h2>Qui a dit ça ?</h2>
        {score.joues > 0 && (
          <p className="score">
            {score.bons} / {score.joues}
          </p>
        )}
        <button type="button" className="fermer" onClick={onFermer} aria-label="Arrêter le jeu">
          <X />
        </button>
      </header>

      <blockquote>« {phrase.texte} »</blockquote>

      {etape.nom === 'question' && (
        <div className="choix">
          <button
            type="button"
            className="bouton-anis"
            onClick={() => setEtape({ nom: 'camera', reste: SECONDES })}
          >
            <Camera aria-hidden="true" />
            Afficher le copain
          </button>
          <button type="button" className="bouton-clair" onClick={() => setEtape({ nom: 'ecrire' })}>
            <PenLine aria-hidden="true" />
            Écrire la réponse
          </button>
        </div>
      )}

      {etape.nom === 'camera' && (
        <div className="compte" role="status">
          <span className="chiffre" key={etape.reste}>
            {etape.reste}
          </span>
          Montrez seulement celui ou celle qui l'a dit
        </div>
      )}

      {etape.nom === 'ecrire' && (
        <form
          className="choix"
          onSubmit={(e) => {
            e.preventDefault()
            const bon = bonPrenom(ecrit, phrase.auteur)
            const auteur = prenom(phrase.auteur)
            repondre(bon, bon ? `Bravo, c'était bien ${auteur} !` : `Raté, c'était ${auteur} !`)
          }}
        >
          <input
            autoFocus
            value={ecrit}
            onChange={(e) => setEcrit(e.target.value)}
            placeholder="Le prénom"
            aria-label="Le prénom de celui ou celle qui l'a dit"
            autoComplete="off"
            enterKeyHint="done"
          />
          <button type="submit" className="bouton-anis" disabled={!ecrit.trim()}>
            Valider
          </button>
        </form>
      )}

      {etape.nom === 'reponse' && (
        <div className="choix">
          <p className={`resultat ${etape.bon ? 'bon' : 'rate'}`} role="status">
            {etape.message}
          </p>
          <button type="button" className="bouton-anis" autoFocus onClick={suivante}>
            Phrase suivante
          </button>
        </div>
      )}
    </section>
  )
}
