export type Carte = { id: number; copain: string; image: string }

export type Partie = {
  cartes: Carte[]
  /** Les copains dont on a trouvé les deux photos. */
  trouves: string[]
  /** Les cartes retournées en ce moment, deux au plus. */
  visibles: number[]
  coups: number
}

/** Les photos des cartes, rangées par nom : "lisa-1.webp", "lisa-2.webp"... */
export function nouvellePartie(images: Record<string, string>, hasard = Math.random): Partie {
  const cartes = Object.entries(images).map(([fichier, image], id) => ({
    id,
    copain: fichier.split('/').at(-1)!.replace(/-\d+\.\w+$/, ''),
    image,
  }))
  for (let i = cartes.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[cartes[i], cartes[j]] = [cartes[j], cartes[i]]
  }
  return { cartes, trouves: [], visibles: [], coups: 0 }
}

/** Retourne une carte. Deux cartes du même copain restent visibles, sinon il faudra les cacher. */
export function retourner(partie: Partie, id: number): Partie {
  const carte = partie.cartes.find((c) => c.id === id)
  const { visibles, trouves } = partie
  if (!carte || visibles.length === 2 || visibles.includes(id) || trouves.includes(carte.copain))
    return partie
  if (!visibles.length) return { ...partie, visibles: [id] }
  const premiere = partie.cartes.find((c) => c.id === visibles[0])!
  const coups = partie.coups + 1
  if (premiere.copain === carte.copain)
    return { ...partie, coups, visibles: [], trouves: [...trouves, carte.copain] }
  return { ...partie, coups, visibles: [visibles[0], id] }
}

/** Cache les deux cartes qui n'allaient pas ensemble. */
export const cacher = (partie: Partie): Partie => ({ ...partie, visibles: [] })

export const paires = (partie: Partie) => new Set(partie.cartes.map((c) => c.copain)).size

export const finie = (partie: Partie) => partie.trouves.length === paires(partie)
