/** Une image dessinée par-dessus la caméra, avec sa place à l'écran pour la remettre sur les photos. */
export type Calque = {
  canvas: HTMLCanvasElement
  x: number
  y: number
  l: number
  h: number
  /** La rotation, autour du point (x + l * ox, y + h * oy). */
  angle: number
  ox: number
  oy: number
}

/** Les filtres de couleur, appliqués à toute l'image. */
export const COULEURS = [
  { id: 'aucun', nom: 'Aucun', apercu: 'linear-gradient(135deg, #8a8f7a, #c9cdb8)' },
  { id: 'noir-blanc', nom: 'Noir et blanc', apercu: 'linear-gradient(135deg, #111, #eee)' },
  {
    id: 'bourre',
    nom: 'Bourré',
    apercu: 'radial-gradient(circle at 35% 40%, #f6d365, #fda085 45%, #8e44ad)',
  },
  {
    id: 'colore',
    nom: 'Coloré',
    apercu: 'linear-gradient(135deg, #ff5f6d, #ffc371, #47e891, #4facfe, #b06ab3)',
  },
  { id: 'vieux', nom: 'Vieux film', apercu: 'linear-gradient(135deg, #3b2a1a, #c8a46e)' },
  { id: 'pop', nom: 'Pop', apercu: 'conic-gradient(#ff2e93, #ffe600, #00e5ff, #ff2e93)' },
  {
    id: 'thermique',
    nom: 'Thermique',
    apercu: 'linear-gradient(135deg, #1a0066, #d6002a, #ffcc00, #fff)',
  },
  { id: 'kiceo', nom: 'Kicéo', apercu: 'linear-gradient(135deg, #22271b, #68714f, #b2cf45)' },
] as const

/** Les filtres qui déforment le visage, pour chaque visage trouvé. */
export const DEFORMATIONS = [
  { id: 'aucune', nom: 'Aucune', dessin: '🙂' },
  { id: 'gros-yeux', nom: 'Gros yeux', dessin: '👀' },
  { id: 'gros-nez', nom: 'Gros nez', dessin: '👃' },
  { id: 'grande-bouche', nom: 'Grande bouche', dessin: '👄' },
  { id: 'mini', nom: 'Mini visage', dessin: '🤏' },
  { id: 'allonge', nom: 'Tête allongée', dessin: '🥚' },
  { id: 'alien', nom: 'Alien', dessin: '👽' },
  { id: 'tourbillon', nom: 'Tourbillon', dessin: '🌀' },
] as const

export type Couleur = (typeof COULEURS)[number]['id']
export type Deformation = (typeof DEFORMATIONS)[number]['id']

/** Ce qui est choisi dans le panneau des filtres. */
export type Choix = {
  couleur: Couleur
  deformation: Deformation
  /** Kicéo accroché aux épaules, qui fait un câlin. */
  calin: boolean
  /** Les cornes, le nez et la collerette de Kicéo sur le visage. */
  cornes: boolean
}

export const SANS_FILTRE: Choix = {
  couleur: 'aucun',
  deformation: 'aucune',
  calin: false,
  cornes: false,
}

export const NUMEROS_COULEURS: Record<Couleur, number> = Object.fromEntries(
  COULEURS.map((c, i) => [c.id, i]),
) as Record<Couleur, number>
