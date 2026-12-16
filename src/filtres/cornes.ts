import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Boite } from '../camera/geometrie'
import { creerScene } from '../kiceo/scene'

type Point = { x: number; y: number }

/** Un visage vu à l'écran, déjà passé en miroir si besoin. */
export type VisageEcran = { tete: Boite; yeux: [Point, Point]; nez: Point }

// Sur Kicéo, le milieu des yeux, et l'écart entre eux.
const YEUX = new THREE.Vector3(0, 0.374, 0.291)
const ECART_YEUX = 0.318

/** Les morceaux de la tête de Kicéo à poser sur un visage, et où les décaler. */
const MORCEAUX = [
  // Les cornes remontent sur le front, plus haut que sur Kicéo, et en plus grand.
  { noms: ['corne_gauche', 'corne_droite'], decalage: [0, 0.17, 0.12], taille: 1.8, ecarter: 1.3 },
  // La corne du nez descend sur le bout du nez.
  { noms: ['corne_nez'], decalage: [0, -0.2, 0.05], taille: 1.1, ecarter: 1 },
  // La collerette passe derrière la tête, en plus grand.
  { noms: ['collerette'], decalage: [0, 0.27, -0.25], taille: 1.35, ecarter: 1 },
] as const

/** Les cornes, le nez et la collerette de Kicéo, dessinés sur chaque visage. */
export class Cornes {
  private rendu: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 20000)
  private modele: THREE.Group
  private poses: { tete: THREE.Group; cache: THREE.Mesh }[] = []
  readonly canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement, { scene }: GLTF) {
    this.canvas = canvas
    ;({ rendu: this.rendu, scene: this.scene } = creerScene(canvas, true))
    this.camera.position.z = 10000
    const tete = scene.getObjectByName('tete')!
    this.modele = new THREE.Group()
    for (const { noms, decalage, taille, ecarter } of MORCEAUX) {
      for (const nom of noms) {
        const original = tete.getObjectByName(nom)!
        const morceau = clone(original)
        // On garde sa place sur la tête de Kicéo, avec les yeux comme origine.
        morceau.position.sub(YEUX).add(new THREE.Vector3(...decalage))
        morceau.position.x *= ecarter
        morceau.scale.multiplyScalar(taille)
        this.modele.add(morceau)
      }
    }
  }

  /** Une tête de plus, avec la forme qui cache la collerette derrière le visage. */
  private ajouter() {
    const tete = this.modele.clone()
    const cache = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.MeshBasicMaterial({ colorWrite: false }),
    )
    // Dessinée en premier, elle remplit la profondeur sans rien colorer.
    cache.renderOrder = -1
    this.scene.add(tete, cache)
    this.poses.push({ tete, cache })
  }

  dessiner(visages: VisageEcran[]) {
    const { canvas, camera } = this
    const l = canvas.clientWidth
    const h = canvas.clientHeight
    if (!l || !h) return
    this.rendu.setSize(l, h, false)
    camera.right = l
    camera.bottom = -h
    camera.updateProjectionMatrix()

    while (this.poses.length < visages.length) this.ajouter()
    this.poses.forEach(({ tete, cache }, i) => {
      const v = visages[i]
      tete.visible = cache.visible = !!v
      if (!v) return
      const [a, b] = v.yeux[0].x < v.yeux[1].x ? v.yeux : [v.yeux[1], v.yeux[0]]
      const ecart = Math.hypot(b.x - a.x, b.y - a.y)
      const echelle = ecart / ECART_YEUX
      const milieu = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      // La tête penche comme la ligne des yeux, et tourne selon où est le nez entre les yeux.
      const penche = Math.atan2(b.y - a.y, b.x - a.x)
      const tourne = THREE.MathUtils.clamp(((v.nez.x - milieu.x) / ecart) * 1.6, -0.7, 0.7)
      tete.position.set(milieu.x, -milieu.y, 0)
      tete.rotation.set(0, tourne, -penche, 'ZYX')
      tete.scale.setScalar(echelle)
      // Le cache suit la tête avec les cheveux, entre les cornes et la collerette.
      const { x, y, l: lt, h: ht } = v.tete
      cache.position.set(x + lt / 2, -(y + ht / 2), -0.3 * echelle)
      cache.rotation.z = -penche
      cache.scale.set(lt / 2, ht / 2, 1)
    })
    this.rendu.render(this.scene, camera)
  }

  vider() {
    this.rendu.clear()
  }

  liberer() {
    this.rendu.dispose()
  }
}
