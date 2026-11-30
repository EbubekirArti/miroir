import { useEditor, studio } from '../store/editor'
import { computeGeometry } from '../engine/geometry'
import { resolveParams } from '../engine/params'
import { drawOverlays, ensureFonts } from '../engine/overlays'

export const FORMATS = [
  { mime: 'image/jpeg', label: 'JPEG', ext: 'jpg', lossy: true, alpha: false },
  { mime: 'image/png', label: 'PNG', ext: 'png', lossy: false, alpha: true },
  { mime: 'image/webp', label: 'WebP', ext: 'webp', lossy: true, alpha: true },
  { mime: 'image/avif', label: 'AVIF', ext: 'avif', lossy: true, alpha: true },
]

const support = {}
export function canEncode(mime) {
  if (mime in support) return support[mime]
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 2
    support[mime] = c.toDataURL(mime).startsWith(`data:${mime}`)
  } catch { support[mime] = false }
  return support[mime]
}

export function outputSize(scale = 1) {
  const st = useEditor.getState()
  if (!st.image) return { w: 0, h: 0 }
  const g = computeGeometry(st.params, st.image.width, st.image.height)
  const max = studio.engine?.maxTex || 8192
  let w = Math.round(g.outW * scale), h = Math.round(g.outH * scale)
  const k = Math.min(1, Math.min(max, 8192) / Math.max(w, h))
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
}

// Rend l'image finale (moteur + calques) dans un canvas 2D
export async function renderFinal(scale = 1) {
  const st = useEditor.getState()
  const e = studio.engine
  if (!st.image || !e) throw new Error('NO_IMAGE')
  const { w, h } = outputSize(scale)
  e.setParams(resolveParams(st.params))
  const c = e.toCanvas(w, h)
  await ensureFonts(st.overlays)
  const ctx = c.getContext('2d')
  drawOverlays(ctx, st.overlays, { W: w, H: h, x0: 0, y0: 0, s: 1, base: c })
  e.requestRender()
  return c
}

export async function encode(canvas, mime, quality, bg = '#FFFFFF') {
  let c = canvas
  const fmt = FORMATS.find((f) => f.mime === mime)
  if (fmt && !fmt.alpha) {
    c = document.createElement('canvas')
    c.width = canvas.width
    c.height = canvas.height
    const x = c.getContext('2d')
    x.fillStyle = bg
    x.fillRect(0, 0, c.width, c.height)
    x.drawImage(canvas, 0, 0)
  }
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('ENCODE'))), mime, quality))
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export async function quickExport() {
  const st = useEditor.getState()
  if (!st.image) return
  const mime = st.exportFormat || 'image/jpeg'
  const fmt = FORMATS.find((f) => f.mime === mime)
  const c = await renderFinal(1)
  const blob = await encode(c, mime, 0.92)
  download(blob, `${st.image.name}-miroir.${fmt.ext}`)
  st.toastMsg('Photo exportée — métadonnées retirées')
}
