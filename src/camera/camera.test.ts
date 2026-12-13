import { describe, expect, it } from 'vitest'
import type { CopainsJson } from './copains'
import { carre, partieVisible, versEcran } from './geometrie'
import { comparer, INCONNU, versEntree } from './reconnaissance'
import { Suivi } from './suivi'

const boite = (x: number, l = 100) => ({ x, y: 50, l, h: l })

describe('geometrie', () => {
  it('découpe le même carré que le notebook', () => {
    // max(100, 120) * 1.3 = 156, centré en (60, 70)
    expect(carre({ x: 10, y: 10, l: 100, h: 120 }, 0.15)).toEqual({ x: -18, y: -8, l: 156, h: 156 })
  })

  it('passe à l’écran en miroir', () => {
    const ecran = versEcran({ x: 0, y: 0, l: 10, h: 10 }, { l: 100, h: 50 }, { l: 200, h: 100 }, true)
    expect(ecran).toEqual({ x: 180, y: 0, l: 20, h: 20 })
  })

  it('ne retourne pas la caméra arrière', () => {
    const ecran = versEcran({ x: 0, y: 0, l: 10, h: 10 }, { l: 100, h: 50 }, { l: 200, h: 100 }, false)
    expect(ecran).toEqual({ x: 0, y: 0, l: 20, h: 20 })
  })

  it('prend en photo seulement ce qui est à l’écran', () => {
    const photo = partieVisible({ l: 100, h: 50 }, { l: 50, h: 100 })
    expect(photo).toEqual({ x: 37.5, y: 0, l: 25, h: 50 })
  })

  it('tient compte de ce que la vidéo perd sur les côtés', () => {
    // Écran en portrait, la vidéo fait 200 de large et dépasse de 75 de chaque côté.
    const ecran = versEcran({ x: 45, y: 0, l: 10, h: 10 }, { l: 100, h: 50 }, { l: 50, h: 100 }, true)
    expect(ecran).toEqual({ x: 15, y: 0, l: 20, h: 20 })
  })
})

describe('reconnaissance', () => {
  const donnees = (methode: CopainsJson['methode']): CopainsJson => ({
    entree: { taille: 160, marge: 0.15 },
    methode,
    seuil: 0.6,
    copains: [
      { nom: 'a', nb_visages: 1, centroide: [1, 0], exemples: [[0, 1]] },
      { nom: 'b', nb_visages: 1, centroide: [0, 1], exemples: [[1, 0]] },
    ],
  })
  const e = new Float32Array([1, 0])

  it('suit la méthode choisie par le notebook', () => {
    expect(comparer(e, donnees('centroide')).nom).toBe('a')
    expect(comparer(e, donnees('plus_proche')).nom).toBe('b')
  })

  it('répond inconnu sous le seuil', () => {
    expect(comparer(new Float32Array([0.5, 0.5]), donnees('centroide'))).toEqual({
      nom: INCONNU,
      score: 0.5,
    })
  })

  it('range les couleurs l’une après l’autre', () => {
    const entree = versEntree(new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 255]))
    const [max, min] = [127.5 / 128, -127.5 / 128]
    expect([...entree]).toEqual([max, max, min, min, min, min])
  })
})

describe('suivi', () => {
  it('garde le même visage quand les boîtes changent d’ordre', () => {
    const s = new Suivi()
    s.avancer([boite(0), boite(400)], 0)
    s.avancer([boite(410), boite(10)], 33)
    expect(s.pistes.map((p) => [p.id, p.boite.x])).toEqual([
      [1, 10],
      [2, 410],
    ])
  })

  it('oublie un visage seulement après un moment', () => {
    const s = new Suivi()
    s.avancer([boite(0)], 0)
    s.avancer([], 300)
    expect(s.pistes).toHaveLength(1)
    s.avancer([], 600)
    expect(s.pistes).toHaveLength(0)
  })

  it('ne change pas de prénom pour une seule erreur', () => {
    const s = new Suivi()
    s.avancer([boite(0)], 0)
    const noms = ['a', 'b', 'a', 'b', 'b'].map((nom) => {
      s.voter(1, { nom, score: 1 })
      return s.pistes[0].nom
    })
    expect(noms).toEqual(['a', 'a', 'a', 'a', 'b'])
  })
})
