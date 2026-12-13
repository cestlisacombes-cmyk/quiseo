/** Un rectangle, avec son coin en haut à gauche. */
export type Boite = { x: number; y: number; l: number; h: number }
export type Taille = { l: number; h: number }

/** Carré à découper autour d'un visage, calculé comme dans le notebook. */
export function carre(b: Boite, marge: number, agrandissement = 1): Boite {
  const cote = Math.max(b.l, b.h) * agrandissement * (1 + 2 * marge)
  return { x: b.x + b.l / 2 - cote / 2, y: b.y + b.h / 2 - cote / 2, l: cote, h: cote }
}

/** MediaPipe encadre juste le visage, on élargit surtout vers le haut pour prendre les cheveux. */
export function tete(b: Boite): Boite {
  return { x: b.x - b.l * 0.15, y: b.y - b.h * 0.42, l: b.l * 1.3, h: b.h * 1.55 }
}

// La vidéo remplit tout l'écran, quitte à dépasser sur les côtés (object-fit: cover).
const agrandir = (video: Taille, ecran: Taille) => Math.max(ecran.l / video.l, ecran.h / video.h)

/** La partie de l'image de la caméra qu'on voit vraiment à l'écran. */
export function partieVisible(video: Taille, ecran: Taille): Boite {
  const echelle = agrandir(video, ecran)
  const l = ecran.l / echelle
  const h = ecran.h / echelle
  return { x: (video.l - l) / 2, y: (video.h - h) / 2, l, h }
}

/** Passe de l'image de la caméra à l'écran, en miroir avec la caméra avant. */
export function versEcran(b: Boite, video: Taille, ecran: Taille, miroir: boolean): Boite {
  const echelle = agrandir(video, ecran)
  const l = b.l * echelle
  const gauche = (ecran.l - video.l * echelle) / 2 + b.x * echelle
  return {
    x: miroir ? ecran.l - gauche - l : gauche,
    y: (ecran.h - video.h * echelle) / 2 + b.y * echelle,
    l,
    h: b.h * echelle,
  }
}
