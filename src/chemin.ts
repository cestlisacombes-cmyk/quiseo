/** Adresse d'un fichier du dossier public, même si l'appli est dans un sous-dossier du site. */
export const chemin = (fichier: string) => import.meta.env.BASE_URL + fichier

/** Télécharge un fichier du dossier public, ou renvoie null s'il n'a pas été ajouté. */
export async function telecharger(fichier: string) {
  const reponse = await fetch(chemin(fichier))
  // Vite répond avec la page d'accueil quand un fichier n'existe pas.
  const absent = reponse.status === 404 || reponse.headers.get('content-type')?.includes('text/html')
  if (absent) return null
  if (!reponse.ok) throw new Error(`${fichier} ne se télécharge pas (${reponse.status})`)
  return reponse
}
