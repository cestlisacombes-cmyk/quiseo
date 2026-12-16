import type { Visage } from '../camera/detection'
import type { Deformation } from './liste'

/** Une déformation de l'image autour d'un point, en pixels de la caméra. */
export type Operation = {
  type: 'loupe' | 'tourbillon' | 'etirer'
  x: number
  y: number
  rayon: number
  /** Positif pour grossir, négatif pour rapetisser. Pour le tourbillon, l'angle au centre. */
  force: number
}

/** Les déformations à appliquer sur un visage, d'après ses yeux, son nez et sa bouche. */
export function operations(
  deformation: Deformation,
  { points }: Visage,
  temps: number,
): Operation[] {
  const [oeilD, oeilG, nez, bouche] = points
  if (!oeilD || !oeilG || !nez || !bouche) return []
  // L'écart entre les yeux sert d'unité, pour que ça marche de près comme de loin.
  const e = Math.hypot(oeilG.x - oeilD.x, oeilG.y - oeilD.y)
  const milieu = {
    x: (oeilD.x + oeilG.x + nez.x + bouche.x) / 4,
    y: (oeilD.y + oeilG.y + nez.y + bouche.y) / 4,
  }
  const ici = (
    p: { x: number; y: number },
    type: Operation['type'],
    rayon: number,
    force: number,
  ) => ({
    type,
    x: p.x,
    y: p.y,
    rayon: rayon * e,
    force,
  })
  switch (deformation) {
    case 'gros-yeux':
      return [ici(oeilD, 'loupe', 0.6, 0.6), ici(oeilG, 'loupe', 0.6, 0.6)]
    case 'gros-nez':
      return [ici(nez, 'loupe', 0.75, 0.65)]
    case 'grande-bouche':
      return [ici(bouche, 'loupe', 1.05, 0.75)]
    case 'mini':
      return [ici(milieu, 'loupe', 2.1, -0.7)]
    case 'allonge':
      return [ici(milieu, 'etirer', 2.6, 0.65)]
    case 'alien': {
      const menton = {
        x: bouche.x + (bouche.x - nez.x) * 0.8,
        y: bouche.y + (bouche.y - nez.y) * 0.8,
      }
      return [
        ici(menton, 'loupe', 1.2, -0.6),
        ici(oeilD, 'loupe', 0.65, 0.55),
        ici(oeilG, 'loupe', 0.65, 0.55),
      ]
    }
    case 'tourbillon':
      // Le tourbillon tourne dans un sens puis dans l'autre.
      return [ici(nez, 'tourbillon', 1.7, 2.6 * Math.sin(temps * 1.4))]
    case 'aucune':
      return []
  }
}

/** Adoucit les points des visages d'une image à l'autre, sinon les déformations tremblent. */
export class Lissage {
  private avant: Visage[] = []

  lisser(visages: Visage[], part = 0.5): Visage[] {
    const resultat = visages.map((v) => {
      const centre = v.boite.x + v.boite.l / 2
      const proche = this.avant.find(
        (a) =>
          Math.abs(a.boite.x + a.boite.l / 2 - centre) < v.boite.l * 0.5 &&
          a.points.length === v.points.length,
      )
      if (!proche) return v
      const mix = (a: number, b: number) => a + (b - a) * part
      return {
        boite: {
          x: mix(proche.boite.x, v.boite.x),
          y: mix(proche.boite.y, v.boite.y),
          l: mix(proche.boite.l, v.boite.l),
          h: mix(proche.boite.h, v.boite.h),
        },
        points: v.points.map((p, i) => ({
          x: mix(proche.points[i].x, p.x),
          y: mix(proche.points[i].y, p.y),
        })),
      }
    })
    this.avant = resultat
    return resultat
  }
}
