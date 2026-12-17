import { Images, PartyPopper, Play, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { chargerCopains } from '../camera/copains'
import Kiceo from '../kiceo/Kiceo'
import Logo from '../kiceo/Logo'
import { mouvementReduit } from '../kiceo/scene'
import './Accueil.css'

type BoutonProps = {
  icone: LucideIcon
  titre: string
  sousTitre: string
  principal?: boolean
  /** Sans action, le bouton est grisé avec "Bientôt". */
  onClick?: () => void
}

function Bouton({ icone: Icone, titre, sousTitre, principal, onClick }: BoutonProps) {
  return (
    <button
      type="button"
      className={`carte ${principal ? 'principale' : ''}`}
      onClick={onClick}
      disabled={!onClick}
    >
      <span className="icone">
        <Icone aria-hidden="true" />
      </span>
      <span>
        <span className="titre">{titre}</span>
        <span className="sous-titre">{sousTitre}</span>
      </span>
      {!onClick && <span className="bientot">Bientôt</span>}
    </button>
  )
}

type Props = {
  onCommencer: () => void
  onGalerie: () => void
  onCopains: () => void
  onKiceo: () => void
}

export default function Accueil(props: Props) {
  const [base, setBase] = useState('')
  const [calme] = useState(mouvementReduit)

  useEffect(() => {
    chargerCopains().then(
      (donnees) => {
        if (!donnees) return
        const visages = donnees.copains.reduce((n, c) => n + c.nb_visages, 0)
        setBase(`${donnees.copains.length} copains dans la base · ${visages} visages`)
      },
      (e) => console.error('copains.json illisible', e),
    )
  }, [])

  return (
    <main className="ecran accueil">
      <Logo />
      <Kiceo className="kiceo" animation={calme ? 'Respire' : 'Coucou'} />
      <nav className="menu">
        <p className="emojis" aria-hidden="true">
          😗✌️
        </p>
        <Bouton
          principal
          icone={Play}
          titre="Commencer"
          sousTitre="Lancer la caméra et jouer"
          onClick={props.onCommencer}
        />
        <Bouton
          icone={Images}
          titre="Galerie"
          sousTitre="Toutes les photos prises ensemble"
          onClick={props.onGalerie}
        />
        <Bouton
          icone={PartyPopper}
          titre="Kicéo"
          sousTitre="En pétard Kicéo"
          onClick={props.onKiceo}
        />
        <Bouton
          icone={Users}
          titre="Les copains"
          sousTitre="Le générique de toute la bande"
          onClick={props.onCopains}
        />
        <p className="base">{base}</p>
      </nav>
    </main>
  )
}
