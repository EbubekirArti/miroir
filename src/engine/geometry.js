// Géométrie : on construit une homographie 3×3 qui envoie un point de l'image
// de sortie (uv 0..1) vers la photo source (uv 0..1).
// Ordre (sortie → source) : recadrage → miroirs → redressement / perspective → rotation 90°.
// Matrices en ligne (row-major), appliquées à des vecteurs colonnes [x, y, 1].

export const mul = (A, B) => {
  const C = new Array(9)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      C[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]
  return C
}

export const apply = (M, x, y) => {
  const X = M[0] * x + M[1] * y + M[2]
  const Y = M[3] * x + M[4] * y + M[5]
  const Z = M[6] * x + M[7] * y + M[8]
  return [X / Z, Y / Z]
}

export const invert = (m) => {
  const [a, b, c, d, e, f, g, h, i] = m
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g
  const det = a * A + b * B + c * C
  if (Math.abs(det) < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const s = 1 / det
  return [
    A * s, -(b * i - c * h) * s, (b * f - c * e) * s,
    B * s, (a * i - c * g) * s, -(a * f - c * d) * s,
    C * s, -(a * h - b * g) * s, (a * e - b * d) * s,
  ]
}

// Pour WebGL (uniformMatrix3fv attend du column-major)
export const toGL = (m) => new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]])

export const frameSize = (p, W, H) => (p.rot90 % 2 ? [H, W] : [W, H])

const rot90Matrix = (k) => {
  switch (((k % 4) + 4) % 4) {
    case 1: return [0, 1, 0, -1, 0, 1, 0, 0, 1]
    case 2: return [-1, 0, 1, 0, -1, 1, 0, 0, 1]
    case 3: return [0, -1, 1, 1, 0, 0, 0, 0, 1]
    default: return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  }
}

// g (uv du cadre) → r (uv de la photo tournée de k×90°)
function straighten(p, Wf, Hf, z) {
  const A = [Wf, 0, -Wf / 2, 0, Hf, -Hf / 2, 0, 0, 1]
  const Z = [1 / z, 0, 0, 0, 1 / z, 0, 0, 0, 1]
  const t = ((p.angle || 0) * Math.PI) / 180
  const c = Math.cos(t), s = Math.sin(t)
  const R = [c, s, 0, -s, c, 0, 0, 0, 1]
  const kh = ((p.perspH || 0) / 100) * 0.38
  const kv = (-(p.perspV || 0) / 100) * 0.38
  const K = [1, 0, 0, 0, 1, 0, (2 * kh) / Wf, (2 * kv) / Hf, 1]
  const Ai = [1 / Wf, 0, 0.5, 0, 1 / Hf, 0.5, 0, 0, 1]
  return mul(Ai, mul(K, mul(R, mul(Z, A))))
}

const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]]
function fits(G) {
  const e = 1e-4
  for (const [x, y] of CORNERS) {
    const [u, v] = apply(G, x, y)
    if (!(u >= -e && u <= 1 + e && v >= -e && v <= 1 + e)) return false
  }
  return true
}

// Zoom minimal pour qu'aucun coin vide n'apparaisse (redressement / perspective)
function autoZoom(p, Wf, Hf) {
  if (!p.angle && !p.perspH && !p.perspV) return 1
  if (fits(straighten(p, Wf, Hf, 1))) return 1
  let lo = 1, hi = 1.5
  while (!fits(straighten(p, Wf, Hf, hi)) && hi < 64) { lo = hi; hi *= 1.5 }
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2
    if (fits(straighten(p, Wf, Hf, mid))) hi = mid
    else lo = mid
  }
  return hi
}

const FULL = { x: 0, y: 0, w: 1, h: 1 }

export function computeGeometry(p, W, H, { ignoreCrop = false } = {}) {
  const [Wf, Hf] = frameSize(p, W, H)
  const z = autoZoom(p, Wf, Hf)
  const G = straighten(p, Wf, Hf, z)
  const R90 = rot90Matrix(p.rot90 || 0)
  const F = [p.flipH ? -1 : 1, 0, p.flipH ? 1 : 0, 0, p.flipV ? -1 : 1, p.flipV ? 1 : 0, 0, 0, 1]
  const c = ignoreCrop ? FULL : p.crop || FULL
  const C = [c.w, 0, c.x, 0, c.h, c.y, 0, 0, 1]
  const M = mul(R90, mul(G, mul(F, C)))
  const outW = Math.max(1, Math.round((c.w * Wf) / z))
  const outH = Math.max(1, Math.round((c.h * Hf) / z))
  return { M, outW, outH, Wf, Hf, z, frameW: Wf / z, frameH: Hf / z }
}

// Rotation 90° du rectangle de recadrage quand on tourne l'image (sens horaire)
export const rotateCropCW = (c) => ({ x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w })
export const rotateCropCCW = (c) => ({ x: c.y, y: 1 - c.x - c.w, w: c.h, h: c.w })
export const mirrorCropH = (c) => ({ ...c, x: 1 - c.x - c.w })
export const mirrorCropV = (c) => ({ ...c, y: 1 - c.y - c.h })

// Rectangle de recadrage le plus grand possible pour un ratio donné (en pixels)
export function cropForAspect(ratio, frameW, frameH, prev) {
  if (!ratio) return prev || { ...FULL }
  // ratio = largeur / hauteur en pixels ; w*frameW / (h*frameH) = ratio
  let w = 1, h = (frameW / frameH) / ratio
  if (h > 1) { h = 1; w = (ratio * frameH) / frameW }
  const cx = prev ? prev.x + prev.w / 2 : 0.5
  const cy = prev ? prev.y + prev.h / 2 : 0.5
  let x = Math.min(Math.max(cx - w / 2, 0), 1 - w)
  let y = Math.min(Math.max(cy - h / 2, 0), 1 - h)
  return { x, y, w, h }
}

export const ASPECTS = [
  { id: 'free', label: 'Libre', ratio: null },
  { id: 'original', label: 'Original', ratio: 'original' },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '5:4', label: '5:4', ratio: 5 / 4 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '2:3', label: '2:3', ratio: 2 / 3 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '21:9', label: '21:9', ratio: 21 / 9 },
]
