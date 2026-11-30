// Courbes de tonalité : spline cubique monotone (Fritsch–Carlson), sans dépassement.

export const IDENTITY = [[0, 0], [1, 1]]

export function isIdentity(pts) {
  if (!pts || pts.length !== 2) return false
  return pts[0][0] === 0 && pts[0][1] === 0 && pts[1][0] === 1 && pts[1][1] === 1
}

export function makeSpline(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0])
  const n = pts.length
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  if (n < 2) return () => ys[0] ?? 0
  const d = [], m = new Array(n)
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]))
  m[0] = d[0]; m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i] }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h
    const t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  }
}

const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Construit la LUT 256×1 RGBA : canal(maître(x)), avec une éventuelle courbe de filtre
// (preset) appliquée avant, dosée par `amount`.
export function buildLUT(curves, presetCurves, amount = 1) {
  const data = new Uint8Array(256 * 4)
  const user = {
    rgb: makeSpline(curves.rgb), r: makeSpline(curves.r), g: makeSpline(curves.g), b: makeSpline(curves.b),
  }
  const pre = presetCurves
    ? {
        rgb: makeSpline(presetCurves.rgb || IDENTITY), r: makeSpline(presetCurves.r || IDENTITY),
        g: makeSpline(presetCurves.g || IDENTITY), b: makeSpline(presetCurves.b || IDENTITY),
      }
    : null
  for (let i = 0; i < 256; i++) {
    const x = i / 255
    let r = x, g = x, b = x
    if (pre) {
      const mr = pre.r(pre.rgb(x)), mg = pre.g(pre.rgb(x)), mb = pre.b(pre.rgb(x))
      r = x + (mr - x) * amount; g = x + (mg - x) * amount; b = x + (mb - x) * amount
    }
    data[i * 4] = Math.round(clamp01(user.r(user.rgb(clamp01(r)))) * 255)
    data[i * 4 + 1] = Math.round(clamp01(user.g(user.rgb(clamp01(g)))) * 255)
    data[i * 4 + 2] = Math.round(clamp01(user.b(user.rgb(clamp01(b)))) * 255)
    data[i * 4 + 3] = 255
  }
  return data
}

export const CURVE_PRESETS = [
  { id: 'linear', label: 'Linéaire', pts: [[0, 0], [1, 1]] },
  { id: 'soft', label: 'Contraste doux', pts: [[0, 0], [0.25, 0.21], [0.75, 0.8], [1, 1]] },
  { id: 'strong', label: 'Contraste fort', pts: [[0, 0], [0.25, 0.16], [0.75, 0.86], [1, 1]] },
  { id: 'matte', label: 'Mat', pts: [[0, 0.1], [0.3, 0.3], [0.75, 0.78], [1, 0.95]] },
  { id: 'bright', label: 'Éclaircir', pts: [[0, 0], [0.4, 0.52], [1, 1]] },
  { id: 'dark', label: 'Assombrir', pts: [[0, 0], [0.6, 0.48], [1, 1]] },
  { id: 'invert', label: 'Négatif', pts: [[0, 1], [1, 0]] },
]
