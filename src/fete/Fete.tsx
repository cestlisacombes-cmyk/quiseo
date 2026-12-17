import { X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import Kiceo from '../kiceo/Kiceo'
import { arreterSon, jouerSon, preparerSons, quandFini } from '../sons/effets'
import { debloquerSon } from '../sons/notes'
import './Fete.css'
import { FETES, horlogeDe, type Numero, type Touche } from './fetes'

/** Kicéo en grand au milieu de l'écran, qui danse sur sa musique. */
function Piste({ numero, onFin }: { numero: Numero; onFin: () => void }) {
  const [muet, setMuet] = useState(false)
  const { son, animation, titre, description, decalage } = numero
  const [horloge] = useState(() => horlogeDe(son, decalage))

  useEffect(() => {
    let annule = false
    const fin = quandFini(son, onFin)
    ;(async () => {
      if (await debloquerSon()) preparerSons()
      // Si on a fermé pendant que la musique se chargeait, elle ne doit pas partir quand même.
      const duree = await jouerSon(son, () => !annule)
      if (!annule && !duree) setMuet(true)
    })()
    return () => {
      annule = true
      fin()
      arreterSon(son)
    }
  }, [son, onFin])

  return (
    <div className="fete" role="dialog" aria-label={description}>
      <Kiceo className="danseur" animation={animation} fixe horloge={horloge} />
      <p className="titre-fete">{titre}</p>
      {muet && <p className="pastille">La musique n'a pas pu se lancer</p>}
      <button type="button" className="bouton-rond arreter" onClick={onFin} aria-label="Arrêter la danse">
        <X />
      </button>
    </div>
  )
}

/**
 * Ctrl + G lance le Gangnam Style, Ctrl + M Gaou, n'importe où dans l'appli.
 * Refaire la même touche, ou Échap, arrête la danse.
 */
export default function Fete() {
  const [danse, setDanse] = useState<Touche | null>(null)
  const arreter = useCallback(() => setDanse(null), [])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const cle = e.key.toLowerCase()
      if (e.ctrlKey && cle in FETES) {
        // Sinon le navigateur lance son propre raccourci.
        e.preventDefault()
        if (!e.repeat) setDanse((d) => (d === cle ? null : (cle as Touche)))
      } else if (e.key === 'Escape') setDanse(null)
    }
    addEventListener('keydown', touche)
    return () => removeEventListener('keydown', touche)
  }, [])

  return danse ? <Piste key={danse} numero={FETES[danse]} onFin={arreter} /> : null
}
