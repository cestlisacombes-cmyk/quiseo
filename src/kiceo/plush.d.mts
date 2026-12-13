import type * as THREE from 'three'

export const FUR_LAYERS: number
export function makeFurPixels(N?: number): Uint8Array<ArrayBuffer>
export function buildPlush(
  three: typeof THREE,
  opts?: { layers?: number; furTex?: THREE.Texture },
): { root: THREE.Group; body: THREE.Group; head: THREE.Group }
