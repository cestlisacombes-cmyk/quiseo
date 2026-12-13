export type Photo = {
  /** Date de prise de vue en millisecondes, elle sert aussi d'identifiant. */
  date: number
  image: Blob
  /** Les copains reconnus dessus. Absent sur les toutes premières photos. */
  noms?: string[]
}

let base: Promise<IDBDatabase> | undefined

function attendre<T>(requete: IDBRequest<T>) {
  return new Promise<T>((ok, erreur) => {
    requete.onsuccess = () => ok(requete.result)
    requete.onerror = () => erreur(requete.error)
  })
}

function ouvrir() {
  if (!base) {
    const requete = indexedDB.open('quiseo', 1)
    requete.onupgradeneeded = () => requete.result.createObjectStore('photos', { keyPath: 'date' })
    base = attendre(requete).catch((e) => {
      base = undefined
      throw e
    })
  }
  return base
}

async function photos(mode: IDBTransactionMode) {
  return (await ouvrir()).transaction('photos', mode).objectStore('photos')
}

/** Les photos restent sur l'appareil, dans le navigateur. La plus récente en premier. */
export async function lirePhotos(): Promise<Photo[]> {
  return (await attendre<Photo[]>((await photos('readonly')).getAll())).reverse()
}

/** Attend la fin de l'écriture, c'est là qu'on sait s'il restait de la place. */
async function ecrire(action: (p: IDBObjectStore) => void) {
  const p = await photos('readwrite')
  action(p)
  await new Promise<void>((ok, erreur) => {
    p.transaction.oncomplete = () => ok()
    p.transaction.onabort = () => erreur(p.transaction.error)
  })
}

export const garderPhoto = (photo: Photo) => ecrire((p) => p.put(photo))
export const supprimerPhoto = (date: number) => ecrire((p) => p.delete(date))
