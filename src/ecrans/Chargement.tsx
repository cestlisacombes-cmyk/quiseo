import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import { creerTete } from '../kiceo/teteChargement'
import { jouerIntro } from '../sons/notes'
import './Chargement.css'

const DUREE_MIN = 3400

type Props = {
  /** L'écran reste affiché tant que cette promesse n'est pas finie. */
  pret: Promise<unknown>
  texte?: string
  onFini: () => void
}

export default function Chargement({ pret, texte, onFini }: Props) {
  const motRef = useRef<HTMLDivElement>(null)
  const oRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [lance, setLance] = useState(false)
  const finir = useEffectEvent(onFini)

  useEffect(() => {
    let annule = false
    let minuteur = 0
    const tete = creerTete(canvasRef.current!, motRef.current!, oRef.current!)

    const derouler = async () => {
      // Sans la police, le "o" n'a pas la bonne place.
      await document.fonts.load('600 64px Fredoka', 'Quisé').catch(() => {})
      if (annule) return
      setLance(true)
      tete.demarrer()
      jouerIntro()
      await Promise.all([pret, new Promise((r) => (minuteur = window.setTimeout(r, DUREE_MIN)))])
      if (!annule) finir()
    }
    void derouler()

    return () => {
      annule = true
      clearTimeout(minuteur)
      tete.detruire()
    }
  }, [pret])

  return (
    <main className={`ecran chargement ${lance ? 'lance' : ''}`}>
      <div className="mot" ref={motRef} role="img" aria-label="Quiséo">
        {[...'Quisé'].map((lettre, i) => (
          <span key={i} className="lettre" style={{ '--i': i } as CSSProperties}>
            {lettre}
          </span>
        ))}
        <span className="place-o" ref={oRef} />
        <canvas ref={canvasRef} />
      </div>
      <div className="attente" role="status">
        <div className="points">
          <i />
          <i />
          <i />
        </div>
        <p>{texte ?? 'Chargement...'}</p>
      </div>
    </main>
  )
}
