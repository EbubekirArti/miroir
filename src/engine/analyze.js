// Analyse de l'image : amélioration automatique & palette dominante.

function sample(canvas, size = 192) {
  const s = Math.min(1, size / Math.max(canvas.width, canvas.height))
  const w = Math.max(1, Math.round(canvas.width * s)), h = Math.max(1, Math.round(canvas.height * s))
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(canvas, 0, 0, w, h)
  return x.getImageData(0, 0, w, h).data
}

const toLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const round = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d

export function autoEnhance(canvas) {
  const d = sample(canvas)
  const lum = []
  let nr = 0, ng = 0, nb = 0, nn = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) continue
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
    lum.push(l)
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
    if (mx - mn < 0.18 && l > 0.15 && l < 0.92) { nr += r; ng += g; nb += b; nn++ }
  }
  if (!lum.length) return {}
  lum.sort((a, b) => a - b)
  const q = (p) => lum[Math.min(lum.length - 1, Math.floor(p * lum.length))]
  const p1 = q(0.005), p99 = q(0.995), med = q(0.5)
  const mean = lum.reduce((a, b) => a + b, 0) / lum.length
  const std = Math.sqrt(lum.reduce((a, b) => a + (b - mean) ** 2, 0) / lum.length)
  const hiFrac = lum.filter((l) => l > 0.95).length / lum.length
  const loFrac = lum.filter((l) => l < 0.08).length / lum.length

  const out = {}
  const ev = Math.log2(toLin(0.47) / Math.max(1e-3, toLin(med)))
  out.exposure = round(clamp(ev * 0.6, -1.5, 1.5), 2)
  out.whites = p99 < 0.93 ? round(clamp((0.97 - p99) * 220, 0, 55)) : 0
  out.blacks = p1 > 0.05 ? round(clamp(-(p1 - 0.02) * 320, -45, 0)) : p1 < 0.005 && loFrac > 0.08 ? 10 : 0
  out.contrast = std < 0.2 ? round(clamp((0.21 - std) * 220, 0, 28)) : 0
  out.highlights = hiFrac > 0.015 ? round(clamp(-hiFrac * 900, -55, -10)) : -8
  out.shadows = loFrac > 0.06 ? round(clamp(loFrac * 220, 8, 45)) : 6
  if (nn > 40) {
    const r = nr / nn, g = ng / nn, b = nb / nn
    out.temperature = round(clamp((b - r) * 260, -35, 35))
    out.tint = round(clamp((g - (r + b) / 2) * 320, -30, 30))
  }
  out.vibrance = 16
  out.clarity = 8
  return out
}

// Palette dominante par k-moyennes
export function palette(canvas, k = 6) {
  const d = sample(canvas, 72)
  const pts = []
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) pts.push([d[i], d[i + 1], d[i + 2]])
  if (!pts.length) return []
  let cent = Array.from({ length: k }, (_, i) => pts[Math.floor(((i + 0.5) / k) * pts.length)].slice())
  // tri des points par luminance pour une initialisation étalée
  pts.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]))
  cent = Array.from({ length: k }, (_, i) => pts[Math.floor(((i + 0.5) / k) * pts.length)].slice())
  let assign = new Array(pts.length).fill(0)
  for (let it = 0; it < 10; it++) {
    const sum = cent.map(() => [0, 0, 0, 0])
    for (let p = 0; p < pts.length; p++) {
      let best = 0, bd = Infinity
      for (let c = 0; c < k; c++) {
        const dr = pts[p][0] - cent[c][0], dg = pts[p][1] - cent[c][1], db = pts[p][2] - cent[c][2]
        const dd = dr * dr + dg * dg + db * db
        if (dd < bd) { bd = dd; best = c }
      }
      assign[p] = best
      sum[best][0] += pts[p][0]; sum[best][1] += pts[p][1]; sum[best][2] += pts[p][2]; sum[best][3]++
    }
    cent = sum.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cent[i]))
    cent.counts = sum.map((s) => s[3])
  }
  const counts = cent.counts || []
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()
  return cent
    .map((c, i) => ({ hex: hex(c), share: (counts[i] || 0) / pts.length }))
    .filter((c) => c.share > 0.01)
    .sort((a, b) => b.share - a.share)
}
