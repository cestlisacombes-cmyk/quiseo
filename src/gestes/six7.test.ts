import { expect, it } from 'vitest'
import { Detecteur67, type Main } from './six7'

const { PI, sin } = Math

/** Filme 3 secondes à 10 images par seconde, et dit si le 67 a été vu au moins une fois. */
function filmer(mains: (s: number) => Main[]) {
  const d = new Detecteur67()
  return Array.from({ length: 30 }, (_, i) => d.voir(mains(i / 10), i * 100)).some(Boolean)
}

const main = (x: number, y: number): Main => ({ x, y, taille: 100 })
/** Deux mains qui vont à `hz` allers-retours par seconde, `retard` est le décalage entre les deux. */
const duo =
  (hz: number, retard: number, force = 50, x = 300) =>
  (s: number) => [
    main(x, 400 + force * sin(2 * PI * hz * s)),
    main(x + 300, 400 + force * sin(2 * PI * hz * s + retard)),
  ]

it('reconnaît le 67, lent ou rapide', () => {
  expect(filmer(duo(1, PI))).toBe(true)
  expect(filmer(duo(2, PI))).toBe(true)
  expect(filmer(duo(3, PI * 0.8))).toBe(true)
})

it('ignore les mains qui bougent ensemble', () => {
  expect(filmer(duo(2, 0))).toBe(false)
})

it('ignore les mains immobiles ou qui tremblent', () => {
  expect(filmer(duo(2, PI, 8))).toBe(false)
})

it('ignore une seule main qui bouge', () => {
  expect(filmer((s) => [main(300, 400), main(600, 400 + 60 * sin(4 * PI * s))])).toBe(false)
})

it('ignore un seul aller, comme quand on change de position', () => {
  expect(filmer((s) => [main(300, 400 + 40 * s), main(600, 520 - 40 * s)])).toBe(false)
})

it('le voit au milieu d’un groupe, même si les mains arrivent dans le désordre', () => {
  const groupe = (s: number) => {
    const mains = [...duo(2, PI)(s), main(1000, 300), main(1250, 320)]
    return Math.round(s * 10) % 2 ? mains.reverse() : mains
  }
  expect(filmer(groupe)).toBe(true)
})

it('supporte des images où une main est perdue', () => {
  expect(filmer((s) => duo(1.5, PI)(s).slice(Math.round(s * 10) % 4 === 0 ? 1 : 0))).toBe(true)
})
