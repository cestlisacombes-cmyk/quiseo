import { expect, it } from 'vitest'
import { Declencheur } from './declencheur'

/** Joue des images espacées de 100 ms, "x" quand le geste est vu, et renvoie "#" quand il compte. */
function jouer(images: string) {
  const d = new Declencheur({ tenir: 400, relacher: 700 })
  return [...images].map((c, i) => (d.voir(c === 'x', i * 100) ? '#' : '.')).join('')
}

it('attend que le geste soit tenu', () => {
  expect(jouer('xxx......')).toBe('.........')
  expect(jouer('xxxxx')).toBe('....#')
})

it('supporte une image ratée', () => {
  expect(jouer('xx.xx')).toBe('....#')
})

it('dure tant qu’on garde la pose, même si la détection la perd un instant', () => {
  expect(jouer('xxxxxxxx.....xxxx')).toBe('....#############')
})

it('s’arrête quand on baisse la main, puis se relance', () => {
  expect(jouer('xxxxx.........xxxxx')).toBe('....########......#')
})
