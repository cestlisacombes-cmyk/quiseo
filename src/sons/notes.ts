import { SORTIE } from '../kiceo/teteChargement'

let ctx: AudioContext | undefined

export const contexteAudio = () => ctx

/**
 * Démarre le son et dit si ça a marché.
 * En général le navigateur refuse tant qu'on n'a pas cliqué ou touché la page.
 */
export async function debloquerSon() {
  try {
    ctx ??= new AudioContext()
    const delai = new Promise((r) => setTimeout(r, 300))
    await Promise.race([ctx.resume(), delai])
  } catch (e) {
    console.warn('Son indisponible', e)
  }
  return ctx?.state === 'running'
}

function note(a: AudioContext, quand: number, frequence: number, duree = 0.5, volume = 0.22) {
  const sortie = a.createGain()
  sortie.connect(a.destination)
  sortie.gain.setValueAtTime(0.0001, quand)
  sortie.gain.exponentialRampToValueAtTime(volume, quand + 0.012)
  sortie.gain.exponentialRampToValueAtTime(0.0001, quand + duree)
  for (const [type, f, force] of [
    ['triangle', frequence, 1],
    ['sine', frequence * 2, 0.25],
  ] as const) {
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = type
    o.frequency.value = f
    g.gain.value = force
    o.connect(g).connect(sortie)
    o.start(quand)
    o.stop(quand + duree + 0.05)
  }
}

function bloup(a: AudioContext, quand: number) {
  const o = a.createOscillator()
  const g = a.createGain()
  o.frequency.setValueAtTime(260, quand)
  o.frequency.exponentialRampToValueAtTime(880, quand + 0.28)
  g.gain.setValueAtTime(0.0001, quand)
  g.gain.exponentialRampToValueAtTime(0.3, quand + 0.03)
  g.gain.exponentialRampToValueAtTime(0.0001, quand + 0.4)
  o.connect(g).connect(a.destination)
  o.start(quand)
  o.stop(quand + 0.45)
}

/** Petit cri de dino, une voix aiguë qui monte puis redescend, avec un roulement au début. */
function rwar(a: AudioContext, quand: number) {
  const fin = quand + 0.62
  const grondement = a.createGain()
  const filtre = a.createBiquadFilter()
  const presence = a.createBiquadFilter()
  const sortie = a.createGain()
  grondement.connect(filtre).connect(presence).connect(sortie).connect(a.destination)

  filtre.type = 'lowpass'
  filtre.Q.value = 5
  filtre.frequency.setValueAtTime(900, quand)
  filtre.frequency.linearRampToValueAtTime(2600, quand + 0.14)
  filtre.frequency.exponentialRampToValueAtTime(1100, quand + 0.55)
  presence.type = 'peaking'
  presence.frequency.value = 1400
  presence.gain.value = 6
  presence.Q.value = 1.5

  const lfo = a.createOscillator()
  const force = a.createGain()
  grondement.gain.value = 0.6
  lfo.frequency.setValueAtTime(32, quand)
  lfo.frequency.linearRampToValueAtTime(18, quand + 0.5)
  force.gain.setValueAtTime(0.45, quand)
  force.gain.linearRampToValueAtTime(0.12, quand + 0.35)
  lfo.connect(force).connect(grondement.gain)
  lfo.start(quand)
  lfo.stop(fin)

  for (const [type, multiple, volume] of [
    ['sawtooth', 1, 0.5],
    ['square', 1.007, 0.18],
    ['triangle', 2, 0.25],
  ] as const) {
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = type
    o.frequency.setValueAtTime(330 * multiple, quand)
    o.frequency.exponentialRampToValueAtTime(620 * multiple, quand + 0.13)
    o.frequency.exponentialRampToValueAtTime(390 * multiple, quand + 0.5)
    g.gain.value = volume
    o.connect(g).connect(grondement)
    o.start(quand)
    o.stop(fin)
  }

  sortie.gain.setValueAtTime(0.0001, quand)
  sortie.gain.exponentialRampToValueAtTime(0.32, quand + 0.035)
  sortie.gain.setValueAtTime(0.3, quand + 0.3)
  sortie.gain.exponentialRampToValueAtTime(0.0001, quand + 0.6)
}

/** Les sons de l'écran de chargement. Ne fait rien tant que le son est bloqué. */
export function jouerIntro() {
  if (ctx?.state !== 'running') return
  const a = ctx
  const t0 = a.currentTime + 0.02
  const gamme = [523.25, 587.33, 659.25, 783.99, 880]
  gamme.forEach((f, i) => note(a, t0 + i * 0.13 + 0.06, f))
  bloup(a, t0 + SORTIE + 0.05)
  rwar(a, t0 + SORTIE + 0.72)
}

/** Le clic de l'appareil photo, deux petits claquements. */
export function declic() {
  if (ctx?.state !== 'running') return
  const a = ctx
  const bruit = a.createBuffer(1, a.sampleRate * 0.03, a.sampleRate)
  const valeurs = bruit.getChannelData(0)
  valeurs.forEach((_, i) => {
    valeurs[i] = (Math.random() * 2 - 1) * (1 - i / valeurs.length) ** 3
  })
  for (const retard of [0, 0.09]) {
    const source = a.createBufferSource()
    const g = a.createGain()
    source.buffer = bruit
    g.gain.value = 0.35
    source.connect(g).connect(a.destination)
    source.start(a.currentTime + retard)
  }
}

/** Le bip du retardateur. */
export function bip() {
  if (ctx?.state === 'running') note(ctx, ctx.currentTime, 880, 0.15, 0.15)
}
