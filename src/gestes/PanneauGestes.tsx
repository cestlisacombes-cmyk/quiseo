import type { ReactNode } from 'react'
import { chemin } from '../chemin'
import './PanneauGestes.css'

type LigneProps = {
  dessin: ReactNode
  titre: string
  detail: string
  actif: boolean
  onChange: (actif: boolean) => void
  bloque?: boolean
}

function Ligne({ dessin, titre, detail, actif, onChange, bloque }: LigneProps) {
  return (
    <label>
      <span className="dessin" aria-hidden="true">
        {dessin}
      </span>
      <span>
        <strong>{titre}</strong>
        {detail}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={actif}
        disabled={bloque}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

type Props = {
  peace: boolean
  onPeace: (actif: boolean) => void
  six7: boolean
  onSix7: (actif: boolean) => void
  kiceoPhoto: boolean
  onKiceoPhoto: (actif: boolean) => void
}

/** La liste des gestes et leurs réglages. */
export default function PanneauGestes(props: Props) {
  const { peace, onPeace, six7, onSix7, kiceoPhoto, onKiceoPhoto } = props
  const aucun = !peace && !six7
  return (
    <section className="panneau-gestes" id="panneau-gestes" aria-label="Les gestes">
      <header>
        <h2>Les gestes</h2>
        <p>Fais-les devant la caméra</p>
      </header>
      <Ligne
        dessin="✌️"
        titre="Le signe du gang"
        detail="Chipi gang, et Kicéo pose avec toi"
        actif={peace}
        onChange={onPeace}
      />
      <Ligne
        dessin="67"
        titre="Le 67"
        detail="Kicéo fait le 67 avec toi"
        actif={six7}
        onChange={onSix7}
      />
      <Ligne
        dessin={<img src={chemin('favicon.svg')} alt="" />}
        titre="Kicéo sur les photos"
        detail="Il est sur la photo s'il est à l'écran"
        actif={!aucun && kiceoPhoto}
        onChange={onKiceoPhoto}
        bloque={aucun}
      />
    </section>
  )
}
