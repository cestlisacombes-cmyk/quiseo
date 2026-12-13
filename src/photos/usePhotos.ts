import { useEffect, useRef, useState } from 'react'
import { garderPhoto, lirePhotos, supprimerPhoto, type Photo } from './stockage'

export type PhotoAffichee = Photo & { url: string }

export function usePhotos() {
  const [photos, setPhotos] = useState<PhotoAffichee[]>([])
  const [chargees, setChargees] = useState(false)
  const [erreur, setErreur] = useState('')
  const urls = useRef(new Map<number, string>())

  const afficher = (photo: Photo): PhotoAffichee => {
    const url = URL.createObjectURL(photo.image)
    urls.current.set(photo.date, url)
    return { ...photo, url }
  }

  useEffect(() => {
    const enCours = urls.current
    let annule = false
    lirePhotos().then(
      (lues) => {
        if (annule) return
        const anciennes = lues.filter((p) => !enCours.has(p.date)).map(afficher)
        setPhotos((recentes) => [...recentes, ...anciennes])
        setChargees(true)
      },
      (e) => {
        console.error('Photos illisibles', e)
        if (!annule) setErreur("Les photos déjà prises n'ont pas pu être lues")
      },
    )
    return () => {
      annule = true
      enCours.forEach((url) => URL.revokeObjectURL(url))
      enCours.clear()
      setPhotos([])
    }
  }, [])

  const ajouter = async (image: Blob, noms: string[]) => {
    const photo = { date: Date.now(), image, noms }
    const affichee = afficher(photo)
    setPhotos((p) => [affichee, ...p])
    try {
      await garderPhoto(photo)
      setErreur('')
    } catch (e) {
      console.error('Photo pas gardée', e)
      setErreur("La photo n'a pas pu être gardée dans l'appli, pense à l'enregistrer")
    }
  }

  const supprimer = async (date: number) => {
    try {
      await supprimerPhoto(date)
    } catch (e) {
      console.error('Photo pas supprimée', e)
      setErreur("La photo n'a pas pu être supprimée")
      return
    }
    setPhotos((p) => p.filter((photo) => photo.date !== date))
    URL.revokeObjectURL(urls.current.get(date) ?? '')
    urls.current.delete(date)
  }

  return { photos, chargees, erreur, ajouter, supprimer }
}
