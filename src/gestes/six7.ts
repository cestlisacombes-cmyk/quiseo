/** Une main sur l'image, en pixels. */
export type Main = { x: number; y: number; taille: number }

/** Durée des mouvements qu'on regarde. */
const MEMOIRE_MS = 2000
/** Distance minimum que chaque main doit parcourir, en tailles de main. */
const AMPLITUDE = 0.35
/** Nombre de fois où la main du haut doit changer, le 67 c'est au moins gauche, droite, gauche, droite. */
const CHANGEMENTS = 3
/** 1 si les mains bougent ensemble, -1 si elles font exactement l'inverse. */
const OPPOSITION = -0.4

type Instant = { t: number; gauche: number; droite: number }
type Duo = { x: number; y: number; instants: Instant[] }

const moyenne = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length
const etendue = (v: number[]) => Math.max(...v) - Math.min(...v)

function correlation(a: number[], b: number[]) {
  const [ma, mb] = [moyenne(a), moyenne(b)]
  let [ab, aa, bb] = [0, 0, 0]
  a.forEach((v, i) => {
    ab += (v - ma) * (b[i] - mb)
    aa += (v - ma) ** 2
    bb += (b[i] - mb) ** 2
  })
  return ab / Math.sqrt(aa * bb)
}

/** Compte combien de fois la main du haut change, en ignorant les petits tremblements. */
function changements(ecarts: number[]) {
  const milieu = (Math.max(...ecarts) + Math.min(...ecarts)) / 2
  const marge = etendue(ecarts) * 0.2
  let sens = 0
  let total = 0
  for (const e of ecarts) {
    const nouveau = e > milieu + marge ? 1 : e < milieu - marge ? -1 : sens
    if (sens && nouveau !== sens) total++
    sens = nouveau
  }
  return total
}

function alterne(instants: Instant[]) {
  if (instants.length < 6) return false
  const gauche = instants.map((i) => i.gauche)
  const droite = instants.map((i) => i.droite)
  return (
    etendue(gauche) >= AMPLITUDE &&
    etendue(droite) >= AMPLITUDE &&
    correlation(gauche, droite) <= OPPOSITION &&
    changements(gauche.map((g, i) => g - droite[i])) >= CHANGEMENTS
  )
}

/** Deux mains de taille proche et assez près l'une de l'autre, sans doute la même personne. */
function ensemble(a: Main, b: Main, taille: number) {
  const dx = Math.abs(a.x - b.x) / taille
  const dy = Math.abs(a.y - b.y) / taille
  const rapport = Math.max(a.taille, b.taille) / Math.min(a.taille, b.taille)
  return rapport < 2 && dx > 0.8 && dx < 8 && dy < 4
}

/** Reconnaît le 67, deux mains qui montent et descendent chacune leur tour. */
export class Detecteur67 {
  private duos: Duo[] = []

  voir(mains: Main[], t: number) {
    const pris = new Set<Duo>()
    for (let i = 0; i < mains.length; i++)
      for (let j = i + 1; j < mains.length; j++) {
        const taille = (mains[i].taille + mains[j].taille) / 2
        if (!ensemble(mains[i], mains[j], taille)) continue
        const [g, d] = mains[i].x < mains[j].x ? [mains[i], mains[j]] : [mains[j], mains[i]]
        const x = (g.x + d.x) / 2
        const y = (g.y + d.y) / 2

        // Le même duo que juste avant, c'est celui dont le milieu a le moins bougé.
        const distance = (duo: Duo) => Math.hypot(duo.x - x, duo.y - y) / taille
        let duo = this.duos
          .filter((c) => !pris.has(c) && distance(c) < 1.5)
          .sort((a, b) => distance(a) - distance(b))[0]
        if (!duo) {
          duo = { x, y, instants: [] }
          this.duos.push(duo)
        }
        pris.add(duo)
        duo.x = x
        duo.y = y
        duo.instants.push({ t, gauche: g.y / taille, droite: d.y / taille })
      }

    for (const duo of this.duos) duo.instants = duo.instants.filter((i) => t - i.t < MEMOIRE_MS)
    this.duos = this.duos.filter((duo) => duo.instants.length)
    // Il faut que les mains soient encore là, pas seulement dans la mémoire.
    return this.duos.some((duo) => pris.has(duo) && alterne(duo.instants))
  }
}
