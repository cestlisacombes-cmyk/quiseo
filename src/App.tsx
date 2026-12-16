import { useState } from 'react'
import { chargerDetecteur } from './camera/detection'
import { chargerReconnaissance } from './camera/reconnaissance'
import Accueil from './ecrans/Accueil'
import Camera from './ecrans/Camera'
import Chargement from './ecrans/Chargement'
import Copains from './ecrans/Copains'
import Galerie from './ecrans/Galerie'
import Ouverture from './ecrans/Ouverture'
import Gangnam from './fete/Gangnam'
import { chargerCorps } from './gestes/corps'
import { chargerGestes } from './gestes/detection'
import { chargerKiceo } from './kiceo/modele'
import { preparerSons } from './sons/effets'
import { debloquerSon } from './sons/notes'

type Ecran =
  | { nom: 'ouverture' }
  | { nom: 'chargement'; vers: 'accueil' | 'camera'; pret: Promise<unknown>; texte?: string }
  | { nom: 'accueil' }
  | { nom: 'camera' }
  | { nom: 'copains' }
  | { nom: 'galerie' }

export default function App() {
  const [ecran, setEcran] = useState<Ecran>({ nom: 'ouverture' })
  // Les erreurs de chargement sont affichées par l'écran suivant, d'où les allSettled.
  // Kicéo commence à charger tout de suite, pendant qu'on attend le premier clic.
  const [kiceoPret] = useState(() => Promise.allSettled([chargerKiceo()]))
  const accueil = () => setEcran({ nom: 'accueil' })

  const commencer = async () => {
    const pret = Promise.allSettled([
      chargerDetecteur(),
      chargerReconnaissance(),
      chargerGestes(),
      chargerCorps(),
    ])
    await debloquerSon()
    preparerSons()
    setEcran({ nom: 'chargement', vers: 'camera', pret, texte: 'Kicéo réveille la caméra...' })
  }

  // La danse de Kicéo peut se lancer par-dessus n'importe quel écran.
  return (
    <>
      {afficher()}
      <Gangnam />
    </>
  )

  function afficher() {
    switch (ecran.nom) {
      case 'ouverture':
        return (
          <Ouverture
            onOuvrir={() => setEcran({ nom: 'chargement', vers: 'accueil', pret: kiceoPret })}
          />
        )
      case 'chargement':
        return (
          <Chargement
            key={ecran.vers}
            pret={ecran.pret}
            texte={ecran.texte}
            onFini={() => setEcran({ nom: ecran.vers })}
          />
        )
      case 'accueil':
        return (
          <Accueil
            onCommencer={commencer}
            onGalerie={() => setEcran({ nom: 'galerie' })}
            onCopains={() => setEcran({ nom: 'copains' })}
          />
        )
      case 'camera':
        return <Camera onRetour={accueil} />
      case 'copains':
        return <Copains onRetour={accueil} />
      case 'galerie':
        return <Galerie onRetour={accueil} onCommencer={commencer} />
    }
  }
}
