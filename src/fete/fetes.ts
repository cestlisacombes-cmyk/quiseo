import { PREMIER_TEMPS } from '../kiceo/gangnam'
import type { Animation } from '../kiceo/modele'
import { tempsSon, type Son } from '../sons/effets'

export type Numero = {
  son: Son
  animation: Animation
  titre: string
  description: string
  /** Le moment de la musique où commence l'animation, en secondes. */
  decalage: number
}

/** Les danses, par la touche qui les lance avec Ctrl. */
export const FETES = {
  g: {
    son: 'gangnam',
    animation: 'Gangnam',
    titre: 'Oppa Kicéo style',
    description: 'Kicéo danse le Gangnam Style',
    decalage: PREMIER_TEMPS,
  },
  m: {
    son: 'gaou',
    animation: 'Gaou',
    titre: 'Kicéo le gaou',
    description: 'Kicéo danse sur Gaou',
    decalage: 0,
  },
} satisfies Record<string, Numero>

export type Touche = keyof typeof FETES

/** L'horloge qui cale une danse sur sa musique, pour <Kiceo horloge>. */
export const horlogeDe = (son: Son, decalage: number) => () => {
  const t = tempsSon(son)
  return t == null ? null : t - decalage
}
