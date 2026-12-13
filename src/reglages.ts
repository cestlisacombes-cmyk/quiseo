import { useState } from 'react'

/** Un réglage oui ou non, gardé dans le navigateur d'une fois sur l'autre. */
export function useReglage(nom: string) {
  const cle = `quiseo-${nom}`
  const [actif, setActif] = useState(() => localStorage.getItem(cle) !== 'non')
  const changer = (valeur: boolean) => {
    localStorage.setItem(cle, valeur ? 'oui' : 'non')
    setActif(valeur)
  }
  return [actif, changer] as const
}
