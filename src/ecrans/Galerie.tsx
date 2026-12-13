import { ArrowLeft, Camera } from 'lucide-react'
import { useState } from 'react'
import { usePhotos, type PhotoAffichee } from '../photos/usePhotos'
import Visionneuse from '../photos/Visionneuse'
import './Galerie.css'

const jour = (date: number) =>
  new Date(date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

type Props = { onRetour: () => void; onCommencer: () => void }

/** Toutes les photos prises avec l'appli, rangées par jour. */
export default function Galerie({ onRetour, onCommencer }: Props) {
  const { photos, chargees, erreur, supprimer } = usePhotos()
  const [ouverte, setOuverte] = useState<number | null>(null)
  const [personne, setPersonne] = useState<string | null>(null)

  const nombres = new Map<string, number>()
  for (const { noms = [] } of photos)
    for (const nom of noms) nombres.set(nom, (nombres.get(nom) ?? 0) + 1)
  const personnes = [...nombres].sort((a, b) => b[1] - a[1])
  // Si on supprime sa dernière photo, on revient à toutes les photos.
  const choisie = personne && nombres.has(personne) ? personne : null
  const visibles = choisie ? photos.filter((p) => p.noms?.includes(choisie)) : photos

  const jours = new Map<string, { photo: PhotoAffichee; numero: number }[]>()
  visibles.forEach((photo, numero) => {
    const titre = jour(photo.date)
    jours.set(titre, [...(jours.get(titre) ?? []), { photo, numero }])
  })

  return (
    <main className="ecran mur">
      <header>
        <button type="button" className="bouton-rond" onClick={onRetour} aria-label="Retour">
          <ArrowLeft />
        </button>
        <div>
          <h1>Galerie</h1>
          {photos.length > 0 && (
            <p>{photos.length > 1 ? `${photos.length} photos prises` : '1 photo prise'}</p>
          )}
        </div>
      </header>

      {erreur && <p role="alert">{erreur}</p>}
      {chargees && !erreur && photos.length === 0 && (
        <div className="vide">
          <p>Aucune photo pour l'instant. Réunis les copains et lance la caméra.</p>
          <button type="button" className="bouton-anis" onClick={onCommencer}>
            <Camera aria-hidden="true" /> Prendre une photo
          </button>
        </div>
      )}

      {personnes.length > 0 && (
        <nav className="personnes" aria-label="Trier par personne">
          {[[null, photos.length] as const, ...personnes].map(([nom, nombre]) => (
            <button
              key={nom ?? ''}
              type="button"
              aria-pressed={nom === choisie}
              onClick={() => setPersonne(nom)}
            >
              {nom ?? 'Tous'} <small>{nombre}</small>
            </button>
          ))}
        </nav>
      )}

      {[...jours].map(([titre, duJour]) => (
        <section key={titre}>
          <h2>{titre}</h2>
          <ul>
            {duJour.map(({ photo, numero }) => (
              <li key={photo.date}>
                <button
                  type="button"
                  onClick={() => setOuverte(numero)}
                  aria-label={`Ouvrir la photo ${numero + 1}`}
                >
                  <img src={photo.url} alt="" loading="lazy" decoding="async" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {ouverte !== null && visibles.length > 0 && (
        <Visionneuse
          photos={visibles}
          depart={ouverte}
          onSupprimer={supprimer}
          onFermer={() => setOuverte(null)}
        />
      )}
    </main>
  )
}
