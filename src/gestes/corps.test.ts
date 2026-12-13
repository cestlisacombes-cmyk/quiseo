import { describe, expect, it } from 'vitest'
import type { Corps } from './corps'
import { Historique } from './historique'
import { faitScuba } from './scuba'
import { fait67 } from './six7'

const { PI, sin } = Math

/**
 * Une personne face caméra, épaules de 200 pixels, centrée en `x`.
 * Les mains sont données par rapport au milieu des épaules.
 */
function corps(x: number, g: [number, number] | null, d: [number, number] | null, echelle = 1): Corps {
  const p = (dx: number, dy: number) => ({ x: x + dx * echelle, y: 400 + dy * echelle })
  const m = (v: [number, number] | null) => (v ? p(...v) : null)
  return {
    nez: p(0, -150),
    epaules: [p(-100, 0), p(100, 0)],
    poignets: [m(g), m(d)],
    mains: [m(g), m(d)],
    largeur: 200 * echelle,
  }
}

/** Filme 3 secondes à 12 images par seconde, et dit si le geste a été vu au moins une fois. */
function filmer(scene: (s: number) => Corps[], geste: 'scuba' | '67') {
  const h = new Historique()
  return Array.from({ length: 36 }, (_, i) => {
    const personnes = h.voir(scene(i / 12), i * 83)
    return personnes.some((p) => (geste === '67' ? fait67(p) : faitScuba(p)))
  }).some(Boolean)
}

/** Deux mains devant la poitrine qui vont à `hz` allers-retours par seconde. */
const deuxMains =
  (hz: number, decalage: number, force = 40, x = 500, echelle = 1) =>
  (s: number) => [
    corps(
      x,
      [-70, 150 + force * sin(2 * PI * hz * s)],
      [70, 150 + force * sin(2 * PI * hz * s + decalage)],
      echelle,
    ),
  ]

/** Une main au nez, l'autre levée qui fait des vagues de `force` pixels. */
const scuba =
  (force = 40, x = 500) =>
  (s: number) => [corps(x, [-15, -140], [150 + force * sin(2 * PI * 1.5 * s), -120])]

describe('67', () => {
  it('le reconnaît lent ou rapide, de près comme de loin', () => {
    expect(filmer(deuxMains(1, PI), '67')).toBe(true)
    expect(filmer(deuxMains(2.5, PI * 0.8), '67')).toBe(true)
    expect(filmer(deuxMains(1.5, PI, 40, 500, 0.4), '67')).toBe(true)
  })

  it('ignore les mains qui bougent ensemble, ou à peine', () => {
    expect(filmer(deuxMains(2, 0), '67')).toBe(false)
    expect(filmer(deuxMains(2, PI, 8), '67')).toBe(false)
  })

  it('ignore une seule main qui bouge', () => {
    expect(filmer((s) => [corps(500, [-70, 150], [70, 150 + 50 * sin(4 * PI * s)])], '67')).toBe(false)
  })

  it('le voit au milieu du groupe, même quand les personnes arrivent dans le désordre', () => {
    const groupe = (s: number) => {
      const tous = [...deuxMains(2, PI)(s), corps(1200, [-80, 200], [80, 200])]
      return Math.round(s * 12) % 2 ? tous.reverse() : tous
    }
    expect(filmer(groupe, '67')).toBe(true)
  })

  it('supporte une main perdue de temps en temps', () => {
    const ratee = (s: number) => {
      const [c] = deuxMains(1.5, PI)(s)
      if (Math.round(s * 12) % 4 === 0) c.poignets[1] = null
      return [c]
    }
    expect(filmer(ratee, '67')).toBe(true)
  })

  it('ne confond pas avec le scuba', () => {
    expect(filmer(scuba(), '67')).toBe(false)
  })
})

describe('scuba', () => {
  it('le reconnaît d’un côté comme de l’autre', () => {
    expect(filmer(scuba(), 'scuba')).toBe(true)
    const miroir = (s: number) => {
      const [c] = scuba()(s)
      c.mains.reverse()
      c.poignets.reverse()
      return [c]
    }
    expect(filmer(miroir, 'scuba')).toBe(true)
  })

  it('demande que l’autre main fasse des vagues', () => {
    expect(filmer(scuba(3), 'scuba')).toBe(false)
  })

  it('demande une main au nez', () => {
    const sansNez = (s: number) => [corps(500, [-100, 150], [150 + 40 * sin(3 * PI * s), -120])]
    expect(filmer(sansNez, 'scuba')).toBe(false)
  })

  it('ne confond pas avec le 67', () => {
    expect(filmer(deuxMains(2, PI), 'scuba')).toBe(false)
  })
})
