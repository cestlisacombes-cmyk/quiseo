import { RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { chemin } from '../chemin'
import { prenom } from '../copains'
import { cacher, finie, nouvellePartie, paires, retourner } from './memory'
import './ChoixJeu.css'
import './Memory.css'

/** Les cartes faites par scripts/cartes-memory.py, à partir des photos de jeux/images. */
const IMAGES = import.meta.glob<string>('./cartes/*.webp', { eager: true, import: 'default' })
/** Le temps pour regarder deux cartes qui ne vont pas ensemble, avant qu'elles se cachent. */
const REGARDER_MS = 1000

/** Le memory : il faut retrouver les deux photos de chaque copain. */
export default function Memory({ onFermer }: { onFermer: () => void }) {
  const [partie, setPartie] = useState(() => nouvellePartie(IMAGES))
  const total = paires(partie)
  const gagne = finie(partie)
  const rate = partie.visibles.length === 2

  useEffect(() => {
    if (!rate) return
    const minuteur = setTimeout(() => setPartie(cacher), REGARDER_MS)
    return () => clearTimeout(minuteur)
  }, [rate])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    addEventListener('keydown', touche)
    return () => removeEventListener('keydown', touche)
  }, [onFermer])

  return (
    <div className="fond-jeu">
      <section className="memory" role="dialog" aria-modal="true" aria-labelledby="titre-memory">
        <header>
          <h2 id="titre-memory">Memory</h2>
          <p className="compteur" aria-live="polite">
            {partie.trouves.length} / {total} paires · {partie.coups} {partie.coups > 1 ? 'coups' : 'coup'}
          </p>
          <button type="button" className="fermer" onClick={onFermer} aria-label="Arrêter le memory">
            <X />
          </button>
        </header>

        <div className="plateau">
          {partie.cartes.map((carte) => {
            const trouvee = partie.trouves.includes(carte.copain)
            const visible = trouvee || partie.visibles.includes(carte.id)
            return (
              <button
                key={carte.id}
                type="button"
                className={`carte-memory ${visible ? 'retournee' : ''} ${trouvee ? 'trouvee' : ''}`}
                onClick={() => setPartie((p) => retourner(p, carte.id))}
                disabled={trouvee}
                aria-label={visible ? `Photo de ${prenom(carte.copain)}` : 'Carte cachée'}
              >
                <span className="dos" aria-hidden="true">
                  <img src={chemin('favicon.svg')} alt="" />
                </span>
                <span className="face" aria-hidden="true">
                  <img src={carte.image} alt="" draggable={false} />
                  {trouvee && <span className="prenom">{prenom(carte.copain)}</span>}
                </span>
              </button>
            )
          })}
        </div>

        {gagne && (
          <div className="bravo" role="status">
            <p>
              Bravo ! Toutes les paires en <strong>{partie.coups} coups</strong>
            </p>
            <button
              type="button"
              className="bouton-anis"
              onClick={() => setPartie(nouvellePartie(IMAGES))}
              autoFocus
            >
              <RotateCcw aria-hidden="true" /> Rejouer
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
