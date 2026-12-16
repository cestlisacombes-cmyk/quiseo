import { X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import Kiceo from '../kiceo/Kiceo'
import { PREMIER_TEMPS } from '../kiceo/gangnam'
import { arreterSon, jouerSon, preparerSons, quandFini, tempsSon } from '../sons/effets'
import { debloquerSon } from '../sons/notes'
import './Gangnam.css'

const horloge = () => {
  const t = tempsSon('gangnam')
  return t == null ? null : t - PREMIER_TEMPS
}

/** Kicéo en grand au milieu de l'écran, qui danse sur Gangnam Style. */
function Piste({ onFin }: { onFin: () => void }) {
  const [muet, setMuet] = useState(false)

  useEffect(() => {
    let annule = false
    const fin = quandFini('gangnam', onFin)
    ;(async () => {
      if (await debloquerSon()) preparerSons()
      // Si on a fermé pendant que la musique se chargeait, elle ne doit pas partir quand même.
      const duree = await jouerSon('gangnam', () => !annule)
      if (!annule && !duree) setMuet(true)
    })()
    return () => {
      annule = true
      fin()
      arreterSon('gangnam')
    }
  }, [onFin])

  return (
    <div className="gangnam" role="dialog" aria-label="Kicéo danse le Gangnam Style">
      <Kiceo className="danseur" animation="Gangnam" fixe horloge={horloge} />
      <p className="titre-gangnam">Oppa Kicéo style</p>
      {muet && <p className="pastille">La musique n'a pas pu se lancer</p>}
      <button
        type="button"
        className="bouton-rond arreter"
        onClick={onFin}
        aria-label="Arrêter la danse"
      >
        <X />
      </button>
    </div>
  )
}

/** Ctrl + G lance la danse n'importe où dans l'appli. Le refaire, ou Échap, l'arrête. */
export default function Gangnam() {
  const [danse, setDanse] = useState(false)
  const arreter = useCallback(() => setDanse(false), [])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'g') {
        // Sinon le navigateur ouvre sa recherche.
        e.preventDefault()
        if (!e.repeat) setDanse((d) => !d)
      } else if (e.key === 'Escape') setDanse(false)
    }
    addEventListener('keydown', touche)
    return () => removeEventListener('keydown', touche)
  }, [])

  return danse ? <Piste onFin={arreter} /> : null
}
