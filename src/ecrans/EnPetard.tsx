import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import Kiceo from '../kiceo/Kiceo'
import { FETES, horlogeDe } from '../fete/fetes'
import type { Animation } from '../kiceo/modele'
import { arreterSon, jouerSon, preparerSons, type Son } from '../sons/effets'
import { debloquerSon } from '../sons/notes'
import './EnPetard.css'

type Numero = { animation: Animation; nom: string; son?: Son; horloge?: () => number | null }

const NUMEROS: Numero[] = [
  { animation: 'Coucou', nom: 'Coucou' },
  { animation: 'Danse', nom: 'Danse' },
  { animation: 'Gangnam', nom: 'Gangnam Style', son: 'gangnam', horloge: horlogeDe('gangnam', FETES.g.decalage) },
  { animation: 'Gaou', nom: 'Gaou', son: 'gaou', horloge: horlogeDe('gaou', FETES.m.decalage) },
  { animation: 'Peace', nom: 'Peace ✌️', son: 'peace' },
  { animation: '67', nom: 'Six seven', son: '67' },
  { animation: 'Scuba', nom: 'Scuba', son: 'scuba' },
  { animation: 'Saut', nom: 'Saut' },
  { animation: 'Calin', nom: 'Câlin' },
  { animation: 'Oui', nom: 'Oui' },
  { animation: 'Non', nom: 'Non' },
  { animation: 'Respire', nom: 'Respire' },
  { animation: 'Accroche', nom: 'Sur les épaules' },
]

/** Kicéo en grand, qu'on fait tourner, et l'onglet à droite pour choisir son animation. */
export default function EnPetard({ onRetour }: { onRetour: () => void }) {
  const [numero, setNumero] = useState(0)
  const [ouvert, setOuvert] = useState(true)
  const { animation, son, horloge } = NUMEROS[numero]
  const aller = (pas: number) => setNumero((n) => (n + pas + NUMEROS.length) % NUMEROS.length)

  // Le son de l'animation, s'il y en a un, coupé quand on passe à la suivante.
  useEffect(() => {
    if (!son) return
    let annule = false
    ;(async () => {
      if (await debloquerSon()) preparerSons()
      await jouerSon(son, () => !annule)
    })()
    return () => {
      annule = true
      arreterSon(son)
    }
  }, [son])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') aller(1)
      else if (e.key === 'ArrowUp') aller(-1)
    }
    addEventListener('keydown', touche)
    return () => removeEventListener('keydown', touche)
  }, [])

  return (
    <main className={`ecran en-petard ${ouvert ? 'ouvert' : ''}`}>
      <button type="button" className="bouton-rond retour" onClick={onRetour} aria-label="Retour">
        <ArrowLeft />
      </button>

      <Kiceo
        className="scene"
        animation={animation}
        horloge={horloge}
      />

      <aside className="onglet">
        <button
          type="button"
          className="poignee"
          onClick={() => setOuvert(!ouvert)}
          aria-expanded={ouvert}
          aria-controls="animations"
          aria-label={ouvert ? 'Ranger les animations' : 'Choisir une animation'}
        >
          {ouvert ? <ChevronRight /> : <ChevronLeft />}
        </button>
        <section id="animations" aria-label="Les animations" hidden={!ouvert}>
          <h2>Animations</h2>
          <ul>
            {NUMEROS.map((n, i) => (
              <li key={n.animation}>
                <button type="button" aria-pressed={i === numero} onClick={() => setNumero(i)}>
                  {n.nom}
                  {n.son && <span aria-label="avec musique"> ♪</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </main>
  )
}
