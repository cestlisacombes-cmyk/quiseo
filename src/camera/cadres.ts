import type { Boite } from './geometrie'

export type Cadre = {
  id: number
  /** Position à l'écran, en pixels. */
  boite: Boite
  /** null tant que la reconnaissance n'a pas répondu, le cadre est alors sans étiquette. */
  texte: string | null
  inconnu: boolean
  score?: number
}

/** Trop haut dans l'image, le prénom sortirait de l'écran. On le met alors sous le cadre. */
export const prenomDessous = (boite: Boite) => boite.y < 44

// Les mêmes couleurs et tailles que dans Camera.css.
const ANIS = '#b2cf45'
const FONCE = '#1f2612'

/** Dessine les cadres sur une photo comme on les voit à l'écran. L'échelle passe de l'écran à la photo. */
export function dessinerCadres(ctx: CanvasRenderingContext2D, cadres: Cadre[], echelle: number) {
  ctx.save()
  ctx.scale(echelle, echelle)
  for (const { boite, texte, inconnu } of cadres) {
    const trait = inconnu ? 3 : 4
    ctx.lineWidth = trait
    ctx.strokeStyle = inconnu ? 'rgb(238 243 220 / 0.75)' : ANIS
    ctx.setLineDash(inconnu ? [10, 8] : [])
    ctx.beginPath()
    ctx.roundRect(
      boite.x + trait / 2,
      boite.y + trait / 2,
      Math.max(0, boite.l - trait),
      Math.max(0, boite.h - trait),
      20,
    )
    ctx.stroke()

    if (!texte) continue
    const police = inconnu ? 16 : 19
    const hauteur = police * 1.3 + 10
    const bas = prenomDessous(boite) ? boite.y + boite.h + 7 + hauteur : boite.y - 7
    const etiquette = inconnu ? `${texte} ?` : texte
    ctx.font = `600 ${police}px Fredoka, sans-serif`
    ctx.fillStyle = inconnu ? '#c5cbb3' : ANIS
    ctx.beginPath()
    ctx.roundRect(boite.x, bas - hauteur, ctx.measureText(etiquette).width + 28, hauteur, 14)
    ctx.fill()
    ctx.fillStyle = FONCE
    ctx.textBaseline = 'middle'
    ctx.fillText(etiquette, boite.x + 14, bas - hauteur / 2 + 1)
  }
  ctx.restore()
}
