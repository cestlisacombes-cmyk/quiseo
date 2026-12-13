import * as THREE from 'three'
import { buildPlush, makeFurPixels } from './plush.mjs'
import { creerScene, mouvementReduit } from './scene'

const FOV = 20
const COU = -0.12
/** Moment où la tête commence à sortir, quand les cinq lettres sont posées. */
export const SORTIE = 0.13 * 5 + 0.5

const borner = (x: number) => Math.min(1, Math.max(0, x))
const rebond = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2
const douceur = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)

/**
 * La tête de Kicéo qui sort à la place du "o".
 * Elle est fabriquée par le code de plush.mjs, pour s'afficher sans attendre le gros fichier .glb.
 */
export function creerTete(canvas: HTMLCanvasElement, mot: HTMLElement, o: HTMLElement) {
  const { rendu, scene } = creerScene(canvas)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50)

  const N = 512
  const poils = new THREE.DataTexture(makeFurPixels(N), N, N)
  poils.colorSpace = THREE.SRGBColorSpace
  poils.magFilter = THREE.LinearFilter
  poils.minFilter = THREE.LinearMipmapLinearFilter
  poils.generateMipmaps = true
  poils.needsUpdate = true

  const tete = buildPlush(THREE, { furTex: poils }).head
  tete.removeFromParent()
  tete.position.set(0, COU, 0)
  const pivot = new THREE.Group()
  pivot.add(tete)
  scene.add(pivot)
  const yeux = ['oeil_droit', 'oeil_gauche'].map((n) => tete.getObjectByName(n)!)

  let yFin = 0
  let yDebut = -1
  let decoupe = ''

  // La tête finit centrée dans le trou du o, à la taille d'une lettre.
  function placer() {
    const rm = mot.getBoundingClientRect()
    const ro = o.getBoundingClientRect()
    const taille = ro.height
    if (!taille) return
    const dessous = taille * 0.6
    const l = Math.round(taille * 3.4)
    const h = Math.round(taille * 3 + dessous)
    Object.assign(canvas.style, {
      left: `${ro.left - rm.left + ro.width / 2 - l / 2}px`,
      top: `${ro.bottom - rm.top - (h - dessous)}px`,
      width: `${l}px`,
      height: `${h}px`,
    })
    rendu.setSize(l, h, false)
    camera.aspect = l / h
    const pixelsParUnite = (taille * 1.25) / 0.66
    const distance = h / pixelsParUnite / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    const base = h - dessous
    yFin = -(base - taille / 2 - h / 2) / pixelsParUnite + COU
    yDebut = yFin - (taille * 1.25) / pixelsParUnite
    decoupe = `inset(0 0 ${dessous}px 0)`
  }

  function poser(t: number) {
    const montee = borner((t - SORTIE) / 0.75)
    pivot.position.y = yDebut + (yFin - yDebut) * rebond(montee)
    const etire = montee < 0.5 ? Math.sin(montee * Math.PI) * (1 - montee * 2) : 0
    const ecrase = montee >= 0.45 ? Math.sin(((montee - 0.45) / 0.55) * Math.PI) * 0.12 : 0
    pivot.scale.set(1 - 0.18 * etire + ecrase, 1 + 0.3 * etire - ecrase, 1)
    // Pendant la montée, rien ne dépasse sous la ligne des lettres.
    canvas.style.clipPath = t > SORTIE + 0.6 ? 'none' : decoupe

    const penche = borner((t - SORTIE - 0.85) / 0.45)
    const retour = borner((t - SORTIE - 2.6) / 0.5)
    const s = rebond(penche) * (1 - douceur(retour) * 0.35)
    const repos = t > SORTIE + 1.3 ? Math.sin((t - SORTIE - 1.3) * 2.2) : 0
    pivot.rotation.set(0.04 * repos, 0.22 * s + 0.04 * repos, -0.32 * s + 0.02 * repos)

    const sourire = borner((t - SORTIE - 0.95) / 0.2) * (1 - borner((t - SORTIE - 2.4) / 0.25))
    yeux.forEach((oeil) => oeil.scale.set(1 + 0.2 * sourire, 1 - 0.7 * sourire, 1))
  }

  const observateur = new ResizeObserver(placer)

  return {
    demarrer() {
      placer()
      observateur.observe(mot)
      const debut = performance.now() - (mouvementReduit() ? 10_000 : 0)
      rendu.setAnimationLoop(() => {
        poser((performance.now() - debut) / 1000)
        rendu.render(scene, camera)
      })
    },
    detruire() {
      observateur.disconnect()
      rendu.setAnimationLoop(null)
      tete.traverse((objet) => {
        if (objet instanceof THREE.Mesh) objet.geometry.dispose()
      })
      poils.dispose()
      rendu.dispose()
    },
  }
}
