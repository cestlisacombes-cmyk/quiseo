import { describe, expect, it } from 'vitest'
import { cacher, finie, nouvellePartie, retourner } from './memory'

const images = {
  './cartes/lisa-1.webp': 'l1',
  './cartes/lisa-2.webp': 'l2',
  './cartes/evan-1.webp': 'e1',
  './cartes/evan-2.webp': 'e2',
}
// Sans hasard, les cartes restent à peu près dans l'ordre : on les retrouve par leur image.
const partie = () => nouvellePartie(images, () => 0.99)
const id = (p: ReturnType<typeof partie>, image: string) => p.cartes.find((c) => c.image === image)!.id

describe('memory', () => {
  it('trouve le copain dans le nom du fichier', () => {
    expect(partie().cartes.map((c) => c.copain).sort()).toEqual(['evan', 'evan', 'lisa', 'lisa'])
  })

  it('garde une paire trouvée', () => {
    let p = partie()
    p = retourner(retourner(p, id(p, 'l1')), id(p, 'l2'))
    expect(p.trouves).toEqual(['lisa'])
    expect(p.visibles).toEqual([])
    expect(p.coups).toBe(1)
  })

  it('montre deux cartes différentes, puis les cache', () => {
    let p = partie()
    p = retourner(retourner(p, id(p, 'l1')), id(p, 'e1'))
    expect(p.visibles).toHaveLength(2)
    // Une troisième carte attend qu'on cache les deux autres.
    expect(retourner(p, id(p, 'e2'))).toBe(p)
    expect(cacher(p).visibles).toEqual([])
  })

  it('finit quand toutes les paires sont trouvées', () => {
    let p = partie()
    for (const [a, b] of [['l1', 'l2'], ['e1', 'e2']]) p = retourner(retourner(p, id(p, a)), id(p, b))
    expect(finie(p)).toBe(true)
    expect(p.coups).toBe(2)
  })
})
