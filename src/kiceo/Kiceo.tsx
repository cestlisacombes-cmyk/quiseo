import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { chargerKiceo, type Animation } from './modele'
import { creerScene } from './scene'

const FOV = 24
// Boule qui contient Kicéo même bras levé. En la cadrant, rien n'est coupé quand on le tourne.
const CENTRE = new THREE.Vector3(0, 0.62, 0)
const RAYON = 1.13

type Props = {
  animation: Animation
  className?: string
  /** Empêche de le faire tourner, et permet de le copier sur une photo. */
  fixe?: boolean
  /** Arrête de le dessiner quand il n'est pas visible. */
  enPause?: boolean
  /** Pour suivre une musique, le moment de l'animation où il doit être, en secondes. */
  horloge?: () => number | null
}

type Commandes = { jouer: (nom: Animation) => void; animer: (oui: boolean) => void }

/** Kicéo en 3D, qui joue une animation en boucle. On le fait tourner à la souris ou au doigt. */
export default function Kiceo(props: Props) {
  const { animation, className, fixe = false, enPause = false, horloge } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [commandes, setCommandes] = useState<Commandes | null>(null)
  const [erreur, setErreur] = useState(false)
  const horlogeRef = useRef(horloge)
  useEffect(() => {
    horlogeRef.current = horloge
  })

  useEffect(() => {
    const canvas = canvasRef.current!
    const { rendu, scene } = creerScene(canvas, fixe)
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50)
    camera.position.set(0, CENTRE.y + 0.15, 1)

    const controles = new OrbitControls(camera, canvas)
    controles.target.copy(CENTRE)
    controles.enableRotate = !fixe
    controles.enableZoom = false
    controles.enablePan = false
    controles.enableDamping = true
    controles.minPolarAngle = Math.PI * 0.15
    controles.maxPolarAngle = Math.PI * 0.75
    // Sur téléphone, glisser de haut en bas continue de faire défiler la page.
    canvas.style.touchAction = 'pan-y'

    const cadrer = () => {
      const { clientWidth: l, clientHeight: h } = canvas
      if (!l || !h) return
      rendu.setSize(l, h, false)
      camera.aspect = l / h
      camera.updateProjectionMatrix()
      const demiAngle = Math.atan(
        Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * Math.min(1, camera.aspect),
      )
      // On garde l'angle choisi, seule la distance change.
      camera.position.sub(CENTRE).setLength(RAYON / Math.sin(demiAngle)).add(CENTRE)
      controles.update()
    }
    const observateur = new ResizeObserver(cadrer)
    observateur.observe(canvas)
    cadrer()

    let annule = false
    let mixer: THREE.AnimationMixer | undefined
    chargerKiceo()
      .then((gltf) => {
        if (annule) return
        // Chaque Kicéo a sa copie, pour pouvoir en afficher deux en même temps.
        const modele = clone(gltf.scene)
        scene.add(modele)
        const m = new THREE.AnimationMixer(modele)
        mixer = m
        let enCours: THREE.AnimationAction | undefined
        let avant = performance.now()
        const jouer = (nom: Animation) => {
          const clip = gltf.animations.find((a) => a.name === nom)
          if (!clip) return
          const action = m.clipAction(clip)
          if (action === enCours) return
          action.reset().play()
          if (enCours) action.crossFadeFrom(enCours, 0.35, false)
          enCours = action
        }
        const dessiner = () => {
          const t = performance.now()
          // Après un passage en arrière-plan, on évite de sauter d'un coup toute l'animation.
          const musique = horlogeRef.current?.()
          // Le temps avance toujours, sinon le passage depuis l'animation d'avant ne finit jamais.
          m.update(Math.min(0.1, (t - avant) / 1000))
          if (musique != null && enCours) {
            // Calé sur la musique, il ne prend pas de retard même si l'image saccade.
            // L'horloge du son avance par petits sauts : on la rattrape en douceur, sinon il saccade.
            const duree = enCours.getClip().duration
            const ecart = enCours.time - musique
            const avance = ecart - Math.round(ecart / duree) * duree
            const voulu = Math.abs(avance) > 0.2 ? musique : enCours.time - avance * 0.1
            enCours.time = ((voulu % duree) + duree) % duree
            m.update(0)
          }
          avant = t
          controles.update()
          rendu.render(scene, camera)
        }
        // Une première image tout de suite, le plus long est de préparer la fourrure.
        dessiner()
        setCommandes({ jouer, animer: (oui) => rendu.setAnimationLoop(oui ? dessiner : null) })
      })
      .catch((e) => {
        console.error('Kicéo ne se charge pas', e)
        if (!annule) setErreur(true)
      })

    return () => {
      annule = true
      observateur.disconnect()
      controles.dispose()
      rendu.setAnimationLoop(null)
      mixer?.stopAllAction()
      setCommandes(null)
      rendu.dispose()
    }
  }, [fixe])

  useEffect(() => commandes?.jouer(animation), [commandes, animation])
  useEffect(() => commandes?.animer(!enPause), [commandes, enPause])

  return (
    <div className={className}>
      {erreur ? (
        <p role="alert">Kicéo n'a pas réussi à se charger. Recharge la page.</p>
      ) : (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Kicéo, un tricératops en peluche"
          style={{ width: '100%', height: '100%', display: 'block', cursor: fixe ? undefined : 'grab' }}
        />
      )}
    </div>
  )
}
