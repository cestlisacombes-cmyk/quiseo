import { chemin } from '../chemin'
import '../gestes/PanneauGestes.css'
import { COULEURS, DEFORMATIONS, type Choix } from './liste'
import './PanneauFiltres.css'

type Props = { choix: Choix; onChoix: (choix: Choix) => void }

/** Les filtres, rangés par catégorie. On en prend un par catégorie, et on peut les mélanger. */
export default function PanneauFiltres({ choix, onChoix }: Props) {
  const changer = (modif: Partial<Choix>) => onChoix({ ...choix, ...modif })
  return (
    <section
      className="panneau-gestes panneau-filtres"
      id="panneau-filtres"
      aria-label="Les filtres"
    >
      <header>
        <h2>Les filtres</h2>
        <p>Ils sont aussi sur les photos</p>
      </header>

      <h3>Couleurs</h3>
      <div className="tuiles">
        {COULEURS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={choix.couleur === c.id}
            onClick={() => changer({ couleur: c.id })}
          >
            <span className="apercu" style={{ background: c.apercu }} />
            {c.nom}
          </button>
        ))}
      </div>

      <h3>Visage rigolo</h3>
      <div className="tuiles">
        {DEFORMATIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={choix.deformation === d.id}
            onClick={() => changer({ deformation: d.id })}
          >
            <span className="apercu emoji" aria-hidden="true">
              {d.dessin}
            </span>
            {d.nom}
          </button>
        ))}
      </div>

      <h3>Kicéo</h3>
      <div className="tuiles larges">
        <button
          type="button"
          aria-pressed={choix.calin}
          onClick={() => changer({ calin: !choix.calin })}
        >
          <span className="apercu emoji" aria-hidden="true">
            🫂
          </span>
          Câlin sur les épaules
        </button>
        <button
          type="button"
          aria-pressed={choix.cornes}
          onClick={() => changer({ cornes: !choix.cornes })}
        >
          <span className="apercu emoji" aria-hidden="true">
            <img src={chemin('kiceo/tete.png')} alt="" />
          </span>
          Cornes et collerette
        </button>
      </div>
    </section>
  )
}
