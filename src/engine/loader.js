// Chargement d'une photo : décodage (orientation EXIF appliquée), réduction à la
// taille de travail, lecture des métadonnées.

const MIRRORED_ORIENTATIONS = [2, 4, 5, 7]

export const isMobile = () =>
  typeof navigator !== 'undefined' && (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820)

export function workingMax(maxTex = 8192) {
  return Math.min(maxTex, isMobile() ? 3072 : 4096)
}

async function decode(blob) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(blob, { imageOrientation: 'from-image' })
    } catch { /* on tente l'élément <img> */ }
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
}

// Réduction de bonne qualité (divisions successives par 2)
export function downscale(src, maxDim) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height
  const s = Math.min(1, maxDim / Math.max(w0, h0))
  const W = Math.max(1, Math.round(w0 * s)), H = Math.max(1, Math.round(h0 * s))
  let cur = src, cw = w0, ch = h0
  while (cw / 2 > W && ch / 2 > H) {
    const c = document.createElement('canvas')
    c.width = Math.round(cw / 2); c.height = Math.round(ch / 2)
    const x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(cur, 0, 0, c.width, c.height)
    cur = c; cw = c.width; ch = c.height
  }
  const out = document.createElement('canvas')
  out.width = W; out.height = H
  const x = out.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(cur, 0, 0, W, H)
  return out
}

export async function loadImage(blob, { name = 'photo', maxDim = 4096 } = {}) {
  const type = blob.type || ''
  if (/heic|heif/i.test(type) || /\.(heic|heif)$/i.test(name)) {
    // Safari sait décoder le HEIC ; les autres navigateurs non.
    try { await decode(blob) } catch { throw new Error('HEIC') }
  }
  let bmp
  try {
    bmp = await decode(blob)
  } catch {
    throw new Error('DECODE')
  }
  const fullW = bmp.naturalWidth || bmp.width, fullH = bmp.naturalHeight || bmp.height
  const canvas = downscale(bmp, maxDim)
  bmp.close?.()
  let exif = null
  try {
    const exifr = (await import('exifr')).default
    exif = await exifr.parse(blob, { tiff: true, exif: true, gps: true, ifd0: true, translateValues: false, reviveValues: true })
  } catch { exif = null }
  const orientation = exif?.Orientation || 1
  return {
    canvas,
    width: canvas.width,
    height: canvas.height,
    fullWidth: fullW,
    fullHeight: fullH,
    name: name.replace(/\.[^.]+$/, '') || 'photo',
    fileName: name,
    size: blob.size || 0,
    type: type || 'image',
    exif,
    orientation,
    exifMirrored: MIRRORED_ORIENTATIONS.includes(orientation),
    url: URL.createObjectURL(blob),
  }
}

export async function loadFromUrl(url, name) {
  const res = await fetch(url)
  const blob = await res.blob()
  return { blob, name: name || url.split('/').pop() }
}

export const formatBytes = (b) => {
  if (!b) return '—'
  if (b < 1024) return `${b} o`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} Ko`
  return `${(b / 1024 / 1024).toFixed(1)} Mo`
}
