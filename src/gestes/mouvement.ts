export const moyenne = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length
export const etendue = (v: number[]) => Math.max(...v) - Math.min(...v)

/** 1 si les deux suites bougent ensemble, -1 si elles font exactement l'inverse. */
export function correlation(a: number[], b: number[]) {
  const [ma, mb] = [moyenne(a), moyenne(b)]
  let [ab, aa, bb] = [0, 0, 0]
  a.forEach((v, i) => {
    ab += (v - ma) * (b[i] - mb)
    aa += (v - ma) ** 2
    bb += (b[i] - mb) ** 2
  })
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0
}

/** Compte les allers-retours d'une suite de positions, en ignorant les petits tremblements. */
export function changements(valeurs: number[]) {
  const milieu = (Math.max(...valeurs) + Math.min(...valeurs)) / 2
  const marge = etendue(valeurs) * 0.2
  let sens = 0
  let total = 0
  for (const v of valeurs) {
    const nouveau = v > milieu + marge ? 1 : v < milieu - marge ? -1 : sens
    if (sens && nouveau !== sens) total++
    sens = nouveau
  }
  return total
}
