import { useEffect, useRef, type RefObject } from 'react'
import type { Visage } from '../camera/detection'
import { tete, versEcran, type Taille } from '../camera/geometrie'
import { chargerCorps, regarderCorps, type Point } from '../gestes/corps'
import Kiceo from '../kiceo/Kiceo'
import { chargerKiceo } from '../kiceo/modele'
import { Cornes, type VisageEcran } from './cornes'
import type { Calque, Choix } from './liste'
import { RenduFiltre } from './rendu'
import { Lissage, operations } from './visage'
import './Filtres.css'

/** Au-delà, les visages trouvés sont trop vieux pour poser quelque chose dessus. */
const VISAGES_MS = 300
/** La taille de Kicéo par rapport aux épaules, pour que ses mains arrivent dessus. */
const CALIN_TAILLE = 1.55
/** Il est accroché sur la poitrine, un peu sous la ligne des épaules. */
const CALIN_DESCENTE = 0.28
/** Le point de son image qui va sous les épaules, là où ses bras commencent. */
const CALIN_EPAULES = 0.49

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  /** Les derniers visages trouvés par la détection, en pixels de la caméra. */
  visagesRef: RefObject<{ visages: Visage[]; t: number }>
  miroir: boolean
  choix: Choix
  /** Rempli avec l'image filtrée, à prendre en photo à la place de la vidéo. */
  imageRef: RefObject<HTMLCanvasElement | null>
  /** Rempli avec ce qui se dessine par-dessus l'image, pour les photos aussi. */
  calquesRef: RefObject<Calque[]>
}

/** Les filtres de la caméra : couleurs, visages déformés et Kicéo sur les gens. */
export default function Filtres({
  videoRef,
  visagesRef,
  miroir,
  choix,
  imageRef,
  calquesRef,
}: Props) {
  const imageCanvas = useRef<HTMLCanvasElement>(null)
  const cornesCanvas = useRef<HTMLCanvasElement>(null)
  const calinRef = useRef<HTMLDivElement>(null)
  const { couleur, deformation, calin, cornes } = choix
  const shader = couleur !== 'aucun' || deformation !== 'aucune'

  useEffect(() => {
    const video = videoRef.current!
    let rendu: RenduFiltre | null = null
    let cornesRendu: Cornes | null = null
    let annule = false
    let image = 0
    const lissage = new Lissage()
    const debut = performance.now()
    let epaules: [Point, Point] | null = null
    let calque: Calque | null = null

    if (shader) {
      try {
        rendu = new RenduFiltre(imageCanvas.current!)
      } catch (e) {
        console.error('Filtres', e)
      }
    }
    if (cornes) {
      chargerKiceo()
        .then((gltf) => {
          if (!annule) cornesRendu = new Cornes(cornesCanvas.current!, gltf)
        })
        .catch((e) => console.error('Cornes', e))
    }
    const corps = calin ? chargerCorps() : null
    let detecteurCorps: Awaited<NonNullable<typeof corps>> | null = null
    corps?.then((d) => (detecteurCorps = d)).catch((e) => console.error('Câlin', e))

    const boucle = () => {
      if (annule) return
      image = requestAnimationFrame(boucle)
      if (!video.videoWidth) return
      const t = performance.now()
      const taille: Taille = { l: video.videoWidth, h: video.videoHeight }
      const ecran: Taille = { l: video.clientWidth, h: video.clientHeight }
      const { visages: bruts, t: vu } = visagesRef.current
      const visages = lissage.lisser(t - vu < VISAGES_MS ? bruts : [])

      const calques: Calque[] = []
      if (rendu) {
        const ops = visages.flatMap((v) => operations(deformation, v, (t - debut) / 1000))
        rendu.dessiner(video, couleur, ops, (t - debut) / 1000)
      }

      const point = (p: Point) => {
        const b = versEcran({ x: p.x, y: p.y, l: 0, h: 0 }, taille, ecran, miroir)
        return { x: b.x, y: b.y }
      }

      if (cornesRendu) {
        cornesRendu.dessiner(
          visages
            .filter((v) => v.points.length >= 3)
            .map((v): VisageEcran => ({
              tete: versEcran(tete(v.boite), taille, ecran, miroir),
              yeux: [point(v.points[0]), point(v.points[1])],
              nez: point(v.points[2]),
            })),
        )
        const c = cornesRendu.canvas
        calques.push({
          canvas: c,
          x: 0,
          y: 0,
          l: c.clientWidth,
          h: c.clientHeight,
          angle: 0,
          ox: 0,
          oy: 0,
        })
      }

      const div = calinRef.current
      if (div && detecteurCorps) {
        // On prend la personne la plus large, c'est souvent la plus proche.
        const [proche] = regarderCorps(detecteurCorps, video).sort((a, b) => b.largeur - a.largeur)
        if (proche) {
          const [a, b] = proche.epaules.map(point)
          const nouvelles: [Point, Point] = a.x < b.x ? [a, b] : [b, a]
          const doux = (x: number, y: number) => (Number.isFinite(x) ? x + (y - x) * 0.4 : y)
          epaules = epaules
            ? [
                { x: doux(epaules[0].x, nouvelles[0].x), y: doux(epaules[0].y, nouvelles[0].y) },
                { x: doux(epaules[1].x, nouvelles[1].x), y: doux(epaules[1].y, nouvelles[1].y) },
              ]
            : nouvelles
        }
        if (epaules) {
          const [g, d] = epaules
          const largeur = Math.hypot(d.x - g.x, d.y - g.y)
          const cote = largeur * CALIN_TAILLE
          const angle = Math.atan2(d.y - g.y, d.x - g.x)
          const x = (g.x + d.x) / 2 - cote / 2
          const y = (g.y + d.y) / 2 + largeur * CALIN_DESCENTE - cote * CALIN_EPAULES
          div.style.cssText = `width:${cote}px;height:${cote}px;transform:translate(${x}px,${y}px) rotate(${angle}rad);opacity:1`
          const canvas = div.querySelector('canvas')
          calque = canvas && { canvas, x, y, l: cote, h: cote, angle, ox: 0.5, oy: CALIN_EPAULES }
        }
        if (calque) calques.push(calque)
      }
      calquesRef.current = calques
    }
    boucle()

    return () => {
      annule = true
      cancelAnimationFrame(image)
      cornesRendu?.liberer()
      calquesRef.current = []
    }
  }, [videoRef, visagesRef, miroir, shader, couleur, deformation, cornes, calin, calquesRef])

  // Pour les photos, on prend l'image filtrée à la place de la vidéo.
  useEffect(() => {
    imageRef.current = shader ? imageCanvas.current : null
    return () => {
      imageRef.current = null
    }
  }, [shader, imageRef])

  return (
    <>
      {shader && <canvas ref={imageCanvas} className={`image-filtree ${miroir ? 'miroir' : ''}`} />}
      {cornes && <canvas ref={cornesCanvas} className="cornes-kiceo" />}
      {calin && (
        <div ref={calinRef} className="calin-kiceo">
          <Kiceo animation="Accroche" fixe />
        </div>
      )}
    </>
  )
}
