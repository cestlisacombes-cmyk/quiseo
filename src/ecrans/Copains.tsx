import { ArrowLeft } from 'lucide-react'
import { BANDE } from '../copains'
import './Copains.css'

const bande = Object.values(BANDE)

export default function Copains({ onRetour }: { onRetour: () => void }) {
  return (
    <main className="ecran copains">
      <button type="button" className="bouton-rond retour" onClick={onRetour} aria-label="Retour">
        <ArrowLeft />
      </button>
      <div className="generique" style={{ animationDuration: `${12 + bande.length * 2}s` }}>
        <p className="presente">Quiséo présente</p>
        <h1>Les copains</h1>
        <ul>
          {bande.map(({ prenom, phrase }) => (
            <li key={prenom}>
              <h2>{prenom}</h2>
              <p>{phrase}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
