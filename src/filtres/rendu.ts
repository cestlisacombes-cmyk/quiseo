import { NUMEROS_COULEURS, type Couleur } from './liste'
import type { Operation } from './visage'

/** Assez pour trois déformations sur cinq visages. */
const OPERATIONS_MAX = 16
const TYPES = { loupe: 0, tourbillon: 1, etirer: 2 }

const SOMMETS = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  // Le haut de l'image est la ligne 0 de la texture, comme dans les pixels de la caméra.
  vUv = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`

const PIXELS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform vec2 taille;
uniform float temps;
uniform int couleur;
uniform int nombre;
uniform vec4 operations[${OPERATIONS_MAX}];
uniform float types[${OPERATIONS_MAX}];

// Déforme le point p (en pixels) en passant par toutes les opérations.
vec2 deformer(vec2 p) {
  for (int i = 0; i < ${OPERATIONS_MAX}; i++) {
    if (i >= nombre) break;
    vec4 o = operations[i];
    vec2 d = p - o.xy;
    float t = length(d) / o.z;
    if (t >= 1.0) continue;
    float k = (1.0 - t * t) * (1.0 - t * t);
    if (types[i] < 0.5) {
      // Loupe : on va chercher plus près du centre pour grossir, plus loin pour rapetisser.
      p = o.xy + d * (1.0 - o.w * k);
    } else if (types[i] < 1.5) {
      float a = o.w * k;
      p = o.xy + mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
    } else {
      p = o.xy + vec2(d.x, d.y * (1.0 - o.w * k));
    }
  }
  return p;
}

vec3 lire(vec2 p) {
  return texture2D(image, clamp(p / taille, 0.0, 1.0)).rgb;
}

float gris(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 teinte(vec3 c, float a) {
  // Tourne les couleurs autour de l'axe des gris.
  const vec3 k = vec3(0.57735);
  float co = cos(a);
  return c * co + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - co);
}

float hasard(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 p = vUv * taille;
  vec2 uv = vUv;
  if (couleur == 2) {
    // Bourré : l'image tangue doucement.
    p += vec2(sin(temps * 1.3 + uv.y * 4.0), cos(temps * 1.1 + uv.x * 3.0)) * taille.y * 0.012;
  }
  p = deformer(p);
  vec3 c = lire(p);
  float l = gris(c);

  if (couleur == 1) {
    c = vec3(smoothstep(0.05, 0.95, l));
  } else if (couleur == 2) {
    // On voit double, avec un peu de flou et des couleurs qui bavent.
    vec2 ecart = vec2(sin(temps * 0.9), cos(temps * 0.7)) * taille.y * 0.025;
    vec3 bis = lire(p + ecart);
    vec3 flou = (lire(p + vec2(3.0, 0.0)) + lire(p - vec2(3.0, 0.0)) + lire(p + vec2(0.0, 3.0)) + lire(p - vec2(0.0, 3.0))) * 0.25;
    c = mix(mix(c, flou, 0.6), bis, 0.4);
    c = teinte(c, sin(temps * 0.5) * 0.35);
    float bord = length(uv - 0.5);
    c *= 1.0 - smoothstep(0.35, 0.8, bord) * 0.6;
  } else if (couleur == 3) {
    c = teinte(mix(vec3(l), c, 1.9), temps * 0.8 + uv.x * 2.0);
  } else if (couleur == 4) {
    vec3 sepia = vec3(l * 1.07, l * 0.87, l * 0.62);
    float grain = (hasard(uv * taille + temps) - 0.5) * 0.12;
    float clignote = 0.95 + 0.05 * sin(temps * 23.0);
    float bord = length(uv - 0.5);
    c = (sepia + grain) * clignote * (1.0 - smoothstep(0.3, 0.75, bord) * 0.7);
  } else if (couleur == 5) {
    vec3 sature = clamp(mix(vec3(l), c, 2.2), 0.0, 1.0);
    c = floor(sature * 4.0 + 0.5) / 4.0;
  } else if (couleur == 6) {
    vec3 froid = vec3(0.1, 0.0, 0.4);
    vec3 tiede = vec3(0.85, 0.0, 0.17);
    vec3 chaud = vec3(1.0, 0.8, 0.0);
    c = l < 0.5 ? mix(froid, tiede, l * 2.0) : mix(tiede, chaud, l * 2.0 - 1.0);
    c = mix(c, vec3(1.0), smoothstep(0.85, 1.0, l));
  } else if (couleur == 7) {
    vec3 fonce = vec3(0.13, 0.15, 0.10);
    vec3 olive = vec3(0.41, 0.44, 0.31);
    vec3 anis = vec3(0.80, 0.90, 0.40);
    c = l < 0.5 ? mix(fonce, olive, l * 2.0) : mix(olive, anis, l * 2.0 - 1.0);
  }
  gl_FragColor = vec4(c, 1.0);
}`

function compiler(gl: WebGLRenderingContext, type: number, source: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, source)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
  return s
}

/** Redessine l'image de la caméra avec un filtre de couleur et des déformations. */
export class RenduFiltre {
  private gl: WebGLRenderingContext
  private uniformes: Record<string, WebGLUniformLocation | null>
  readonly canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    // preserveDrawingBuffer permet de copier l'image sur une photo.
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, alpha: false })
    if (!gl) throw new Error('WebGL indisponible')
    this.gl = gl
    const programme = gl.createProgram()!
    gl.attachShader(programme, compiler(gl, gl.VERTEX_SHADER, SOMMETS))
    gl.attachShader(programme, compiler(gl, gl.FRAGMENT_SHADER, PIXELS))
    gl.linkProgram(programme)
    if (!gl.getProgramParameter(programme, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(programme) ?? 'programme')
    gl.useProgram(programme)

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(programme, 'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    this.uniformes = Object.fromEntries(
      ['taille', 'temps', 'couleur', 'nombre', 'operations', 'types'].map((n) => [
        n,
        gl.getUniformLocation(programme, n),
      ]),
    )
  }

  dessiner(video: HTMLVideoElement, couleur: Couleur, operations: Operation[], temps: number) {
    const { gl, canvas, uniformes: u } = this
    const { videoWidth: l, videoHeight: h } = video
    if (canvas.width !== l || canvas.height !== h) {
      canvas.width = l
      canvas.height = h
    }
    gl.viewport(0, 0, l, h)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)

    const ops = operations.slice(0, OPERATIONS_MAX)
    const valeurs = new Float32Array(OPERATIONS_MAX * 4)
    const types = new Float32Array(OPERATIONS_MAX)
    ops.forEach((o, i) => {
      valeurs.set([o.x, o.y, o.rayon, o.force], i * 4)
      types[i] = TYPES[o.type]
    })
    gl.uniform2f(u.taille, l, h)
    gl.uniform1f(u.temps, temps)
    gl.uniform1i(u.couleur, NUMEROS_COULEURS[couleur])
    gl.uniform1i(u.nombre, ops.length)
    gl.uniform4fv(u.operations, valeurs)
    gl.uniform1fv(u.types, types)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}
