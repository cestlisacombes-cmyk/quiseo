import { useEffect, useEffectEvent, useState } from 'react'
import { chemin } from '../chemin'
import { debloquerSon } from '../sons/notes'
import './Ouverture.css'

/**
 * Tout premier écran. Le navigateur refuse de jouer du son avant un clic,
 * donc on en demande un pour que le chargement ait sa musique.
 * Si le son est déjà autorisé, on passe directement à la suite.
 */
export default function Ouverture({ onOuvrir }: { onOuvrir: () => void }) {
  const [bloque, setBloque] = useState(false)
  const ouvrir = useEffectEvent(onOuvrir)

  useEffect(() => {
    let annule = false
    void debloquerSon().then((ok) => {
      if (annule) return
      if (ok) ouvrir()
      else setBloque(true)
    })
    return () => {
      annule = true
    }
  }, [])

  const toucher = async () => {
    await debloquerSon()
    onOuvrir()
  }

  return (
    <main className="ecran">
      {bloque && (
        <button type="button" className="ouverture" onClick={toucher} autoFocus>
          <img src={chemin('favicon.svg')} alt="" />
          Touche l'écran pour réveiller Kicéo
        </button>
      )}
    </main>
  )
}
