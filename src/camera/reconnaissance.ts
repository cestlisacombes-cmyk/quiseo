import type { InferenceSession, Tensor } from 'onnxruntime-web/webgpu'
import { telecharger } from '../chemin'
import { chargerCopains, type CopainsJson } from './copains'
import { carre, type Boite } from './geometrie'

export const INCONNU = 'Inconnu'

/**
 * MediaPipe cadre plus serré que MTCNN, qui a servi pour les photos.
 * Pour trouver la bonne valeur, ouvrir l'appli avec ?reglage dans l'adresse.
 */
export const AGRANDISSEMENT = 1.15

export type Resultat = { nom: string; score: number }

const produit = (a: number[], b: Float32Array) => a.reduce((s, v, i) => s + v * b[i], 0)

export function comparer(empreinte: Float32Array, donnees: CopainsJson): Resultat {
  let meilleur: Resultat = { nom: INCONNU, score: -1 }
  for (const c of donnees.copains) {
    const score =
      donnees.methode === 'centroide'
        ? produit(c.centroide, empreinte)
        : Math.max(...c.exemples.map((x) => produit(x, empreinte)))
    if (score > meilleur.score) meilleur = { nom: c.nom, score }
  }
  return meilleur.score >= donnees.seuil ? meilleur : { nom: INCONNU, score: meilleur.score }
}

/** Pixels RGBA du canvas vers le format du modèle, tout le rouge puis le vert puis le bleu. */
export function versEntree(pixels: Uint8ClampedArray) {
  const n = pixels.length / 4
  const entree = new Float32Array(n * 3)
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) entree[c * n + i] = (pixels[i * 4 + c] - 127.5) / 128
  return entree
}

export class Reconnaissance {
  private readonly ctx: CanvasRenderingContext2D
  private readonly session: InferenceSession
  private readonly Tenseur: typeof Tensor
  private readonly donnees: CopainsJson

  constructor(session: InferenceSession, Tenseur: typeof Tensor, donnees: CopainsJson) {
    this.session = session
    this.Tenseur = Tenseur
    this.donnees = donnees
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = donnees.entree.taille
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!
    this.ctx.imageSmoothingQuality = 'high'
  }

  /** À faire tout de suite sur l'image en cours, le calcul de l'empreinte peut venir après. */
  decouper(video: HTMLVideoElement, boite: Boite, agrandissement: number) {
    const { taille, marge } = this.donnees.entree
    const c = carre(boite, marge, agrandissement)
    // Ce qui dépasse de l'image reste noir, comme dans le notebook.
    this.ctx.fillStyle = '#000'
    this.ctx.fillRect(0, 0, taille, taille)
    this.ctx.drawImage(video, c.x, c.y, c.l, c.h, 0, 0, taille, taille)
    return versEntree(this.ctx.getImageData(0, 0, taille, taille).data)
  }

  async reconnaitre(entree: Float32Array): Promise<Resultat> {
    const { taille } = this.donnees.entree
    const visage = new this.Tenseur('float32', entree, [1, 3, taille, taille])
    const { empreinte } = await this.session.run({ visage })
    return comparer(empreinte.data as Float32Array, this.donnees)
  }
}

async function creer(): Promise<Reconnaissance | null> {
  const [donnees, modele] = await Promise.all([chargerCopains(), telecharger('modeles/kiceo_visage.onnx')])
  if (!donnees || !modele) return null
  const [ort, { default: wasm }, octets] = await Promise.all([
    import('onnxruntime-web/webgpu'),
    import('onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'),
    modele.arrayBuffer(),
  ])
  ort.env.wasm.wasmPaths = { wasm }
  const session = await ort.InferenceSession.create(octets, {
    executionProviders: ['webgpu', 'wasm'],
  })
  const reconnaissance = new Reconnaissance(session, ort.Tensor, donnees)
  // Le premier calcul est lent, autant le faire pendant l'écran de chargement.
  await reconnaissance.reconnaitre(new Float32Array(3 * donnees.entree.taille ** 2))
  return reconnaissance
}

let reconnaissance: Promise<Reconnaissance | null> | undefined

/** Renvoie null si les deux fichiers du Drive ne sont pas dans public/modeles. */
export function chargerReconnaissance() {
  reconnaissance ??= creer().catch((e) => {
    reconnaissance = undefined
    throw e
  })
  return reconnaissance
}
