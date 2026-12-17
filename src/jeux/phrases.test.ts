import { describe, expect, it } from 'vitest'
import { bonPrenom, juger, Pioche, PHRASES } from './phrases'

describe('qui a dit ça', () => {
  it('accepte le prénom sans accent ni majuscule', () => {
    expect(bonPrenom('  maël ', 'mael')).toBe(true)
    expect(bonPrenom('JEREMIE', 'jeremie')).toBe(true)
    expect(bonPrenom('Mélanie', 'lisa')).toBe(false)
    expect(bonPrenom('', 'lisa')).toBe(false)
  })

  it("veut l'auteur seul devant la caméra", () => {
    expect(juger(['lisa'], 'lisa')).toBe('gagne')
    expect(juger(['lisa', 'evan'], 'lisa')).toBe('trop')
    expect(juger(['evan'], 'lisa')).toBe('faux')
    expect(juger([], 'lisa')).toBe('personne')
  })

  it('montre toutes les phrases avant de recommencer', () => {
    const pioche = new Pioche()
    const vues = new Set(PHRASES.map(() => pioche.tirer()))
    expect(vues.size).toBe(PHRASES.length)
  })
})
