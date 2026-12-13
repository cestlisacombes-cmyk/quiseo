/** La détection rate parfois une image, on ne recommence pas à zéro pour si peu. */
const TROU_MS = 300

type Durees = {
  /** Temps pendant lequel il faut tenir le geste, en millisecondes. */
  tenir: number
  /** Temps sans voir le geste avant de considérer qu'il est fini. */
  relacher: number
}

/** Dit quand une pose commence et finit vraiment, malgré les ratés de la détection. */
export class Declencheur {
  private debut: number | null = null
  private vuLe = -Infinity
  private tenu = false
  private readonly durees: Durees

  constructor(durees: Durees) {
    this.durees = durees
  }

  /** Renvoie true tant que la pose est tenue. */
  voir(present: boolean, t: number) {
    const absence = t - this.vuLe
    if (absence > TROU_MS) this.debut = null
    if (absence > this.durees.relacher) this.tenu = false
    if (present) {
      this.vuLe = t
      this.debut ??= t
      if (t - this.debut >= this.durees.tenir) this.tenu = true
    }
    return this.tenu
  }
}
