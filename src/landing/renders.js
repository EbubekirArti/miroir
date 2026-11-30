import { Engine } from '../engine/Engine'
import { freshParams, resolveParams } from '../engine/params'
import { computeGeometry } from '../engine/geometry'
import { downscale } from '../engine/loader'
import { drawOverlays } from '../engine/overlays'

const cache = new Map()

export async function loadBitmap(src) {
  if (cache.has(src)) return cache.get(src)
  const p = (async () => {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    await img.decode()
    return img
  })()
  cache.set(src, p)
  return p
}

// Rend plusieurs variantes d'une même photo avec le vrai moteur MIROIR (hors écran).
// variants : [{ key, params: {...}, overlays?: [] }] → { key: dataURL }
export async function renderVariants(src, variants, { maxDim = 900, quality = 0.86 } = {}) {
  const img = await loadBitmap(src)
  const canvas = document.createElement('canvas')
  let eng
  try { eng = new Engine(canvas, { preserve: false }) } catch { return {} }
  const out = {}
  try {
    const small = downscale(img, maxDim)
    eng.setImage(small)
    for (const v of variants) {
      const p = resolveParams({ ...freshParams(), ...v.params })
      eng.setParams(p)
      const g = computeGeometry(p, small.width, small.height)
      const c = eng.toCanvas(g.outW, g.outH)
      if (v.overlays?.length) drawOverlays(c.getContext('2d'), v.overlays, { W: g.outW, H: g.outH, x0: 0, y0: 0, s: 1, base: c })
      out[v.key] = c.toDataURL('image/jpeg', quality)
      await new Promise((r) => setTimeout(r))
    }
  } finally {
    eng.dispose()
  }
  return out
}
