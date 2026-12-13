import { ChevronLeft, ChevronRight, Download, Share2, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PhotoAffichee } from './usePhotos'
import './Visionneuse.css'

type Props = {
  photos: PhotoAffichee[]
  /** Numéro de la première photo à montrer. */
  depart?: number
  onSupprimer: (date: number) => Promise<void>
  onFermer: () => void
}

function nomFichier(date: number) {
  const d = new Date(date)
  const deux = (n: number) => String(n).padStart(2, '0')
  const jour = [d.getFullYear(), deux(d.getMonth() + 1), deux(d.getDate())].join('-')
  return `quiseo-${jour}-${[d.getHours(), d.getMinutes(), d.getSeconds()].map(deux).join('')}.jpg`
}

export default function Visionneuse({ photos, depart = 0, onSupprimer, onFermer }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [choisie, setChoisie] = useState(depart)
  const [confirmer, setConfirmer] = useState(false)

  useEffect(() => dialogRef.current!.showModal(), [])

  // Après une suppression, il peut y avoir moins de photos que le numéro choisi.
  const numero = Math.min(choisie, photos.length - 1)
  const photo = photos[numero]
  const { fichier, partageable } = useMemo(() => {
    const fichier = new File([photo.image], nomFichier(photo.date), { type: 'image/jpeg' })
    return { fichier, partageable: navigator.canShare?.({ files: [fichier] }) ?? false }
  }, [photo])

  const aller = (n: number) => {
    if (n < 0 || n >= photos.length) return
    setChoisie(n)
    setConfirmer(false)
  }

  const partager = () =>
    navigator.share({ files: [fichier] }).catch((e: DOMException) => {
      // AbortError, c'est juste la personne qui a fermé la fenêtre de partage.
      if (e.name !== 'AbortError') console.error('Partage', e)
    })

  const supprimer = () => {
    if (!confirmer) return setConfirmer(true)
    setConfirmer(false)
    void onSupprimer(photo.date)
  }

  return (
    <dialog
      ref={dialogRef}
      className="visionneuse"
      aria-label="Photos prises"
      onClose={onFermer}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') aller(numero - 1)
        if (e.key === 'ArrowRight') aller(numero + 1)
      }}
    >
      <header>
        <button
          type="button"
          className="bouton-rond"
          onClick={() => dialogRef.current!.close()}
          aria-label="Fermer"
        >
          <X />
        </button>
        <p>
          {numero + 1} sur {photos.length}
        </p>
      </header>
      <div className="vue">
        <img
          src={photo.url}
          alt={`Photo du ${new Date(photo.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}`}
        />
        {numero > 0 && (
          <button
            type="button"
            className="bouton-rond avant"
            onClick={() => aller(numero - 1)}
            aria-label="Photo plus récente"
          >
            <ChevronLeft />
          </button>
        )}
        {numero < photos.length - 1 && (
          <button
            type="button"
            className="bouton-rond apres"
            onClick={() => aller(numero + 1)}
            aria-label="Photo plus ancienne"
          >
            <ChevronRight />
          </button>
        )}
      </div>
      <footer>
        {partageable && (
          <button type="button" onClick={partager}>
            <Share2 /> Partager
          </button>
        )}
        <a href={photo.url} download={fichier.name}>
          <Download /> Enregistrer
        </a>
        <button type="button" className={confirmer ? 'danger' : ''} onClick={supprimer}>
          <Trash2 /> {confirmer ? 'Vraiment ?' : 'Supprimer'}
        </button>
      </footer>
    </dialog>
  )
}
