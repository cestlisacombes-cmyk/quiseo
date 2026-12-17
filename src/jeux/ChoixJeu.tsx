import { Brain, MessageSquareQuote, X, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import './ChoixJeu.css'

export type Jeu = 'qui-a-dit' | 'memory'

type JeuProps = {
  icone: LucideIcon
  titre: string
  texte: string
  /** Pourquoi le jeu n'est pas disponible, s'il ne l'est pas. */
  bloque?: string
  onClick: () => void
}

function Tuile({ icone: Icone, titre, texte, bloque, onClick }: JeuProps) {
  return (
    <button type="button" className="tuile-jeu" onClick={onClick} disabled={!!bloque}>
      <span className="icone">
        <Icone aria-hidden="true" />
      </span>
      <strong>{titre}</strong>
      <span>{bloque ?? texte}</span>
    </button>
  )
}

type Props = {
  /** Il faut que Kicéo reconnaisse les copains pour jouer à "Qui a dit ça ?". */
  reconnaissance: boolean
  onChoix: (jeu: Jeu) => void
  onFermer: () => void
}

/** La fenêtre qui s'ouvre avec le bouton Mini-jeux, pour choisir à quoi jouer. */
export default function ChoixJeu({ reconnaissance, onChoix, onFermer }: Props) {
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    addEventListener('keydown', touche)
    return () => removeEventListener('keydown', touche)
  }, [onFermer])

  return (
    <div className="fond-jeu" onClick={(e) => e.target === e.currentTarget && onFermer()}>
      <section className="choix-jeu" role="dialog" aria-modal="true" aria-labelledby="titre-choix-jeu">
        <header>
          <h2 id="titre-choix-jeu">Les mini-jeux</h2>
          <button type="button" className="fermer" onClick={onFermer} aria-label="Fermer" autoFocus>
            <X />
          </button>
        </header>
        <div className="tuiles-jeux">
          <Tuile
            icone={MessageSquareQuote}
            titre="Qui a dit ça ?"
            texte="Retrouve qui a écrit la phrase"
            bloque={reconnaissance ? undefined : 'Kicéo doit reconnaître les copains'}
            onClick={() => onChoix('qui-a-dit')}
          />
          <Tuile
            icone={Brain}
            titre="Memory"
            texte="Retrouve les deux photos de chaque copain"
            onClick={() => onChoix('memory')}
          />
        </div>
      </section>
    </div>
  )
}
