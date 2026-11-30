// Calques au-dessus de la photo : textes, stickers, formes, dessins, zones floutées.
// Positions en uv de l'image de sortie (0..1), tailles relatives → indépendantes de la résolution.

export const FONTS = [
  { family: 'Inter Tight Variable', label: 'Inter Tight', weights: [400, 600, 800, 900] },
  { family: 'Instrument Serif', label: 'Instrument Serif', weights: [400] },
  { family: 'Playfair Display Variable', label: 'Playfair', weights: [400, 700, 900] },
  { family: 'Space Grotesk Variable', label: 'Space Grotesk', weights: [400, 700] },
  { family: 'JetBrains Mono Variable', label: 'JetBrains Mono', weights: [400, 700] },
  { family: 'Bebas Neue', label: 'Bebas Neue', weights: [400] },
  { family: 'Anton', label: 'Anton', weights: [400] },
  { family: 'Permanent Marker', label: 'Marker', weights: [400] },
  { family: 'Caveat Variable', label: 'Caveat', weights: [400, 700] },
  { family: 'Pacifico', label: 'Pacifico', weights: [400] },
  { family: 'Georgia', label: 'Georgia', weights: [400, 700] },
  { family: 'Impact', label: 'Impact', weights: [400] },
]

export const TEXT_STYLES = [
  { id: 'title', label: 'Titre', patch: { font: 'Inter Tight Variable', weight: 900, upper: true, spacing: -0.03, color: '#F4F4F1', stroke: 0, bg: null, glow: 0, shadow: 0.4, italic: false } },
  { id: 'serif', label: 'Éditorial', patch: { font: 'Instrument Serif', weight: 400, upper: false, italic: true, spacing: 0, color: '#F4F4F1', stroke: 0, bg: null, glow: 0, shadow: 0.3 } },
  { id: 'label', label: 'Étiquette', patch: { font: 'Inter Tight Variable', weight: 800, upper: true, spacing: 0.08, color: '#0A0A0A', bg: '#D2FF00', stroke: 0, glow: 0, shadow: 0, italic: false } },
  { id: 'outline', label: 'Contour', patch: { font: 'Anton', weight: 400, upper: true, spacing: 0.02, color: '#F4F4F1', stroke: 0.08, strokeColor: '#0A0A0A', bg: null, glow: 0, shadow: 0, italic: false } },
  { id: 'neon', label: 'Néon', patch: { font: 'Pacifico', weight: 400, upper: false, spacing: 0, color: '#FFF3FB', glow: 1, glowColor: '#FF2D92', stroke: 0, bg: null, shadow: 0, italic: false } },
  { id: 'mono', label: 'Machine', patch: { font: 'JetBrains Mono Variable', weight: 700, upper: true, spacing: 0.12, color: '#F4F4F1', bg: '#0A0A0A', stroke: 0, glow: 0, shadow: 0, italic: false } },
  { id: 'hand', label: 'Manuscrit', patch: { font: 'Caveat Variable', weight: 700, upper: false, spacing: 0, color: '#D2FF00', stroke: 0, bg: null, glow: 0, shadow: 0.5, italic: false } },
  { id: 'meme', label: 'Mème', patch: { font: 'Impact', weight: 400, upper: true, spacing: 0, color: '#FFFFFF', stroke: 0.1, strokeColor: '#000000', bg: null, glow: 0, shadow: 0, italic: false } },
]

export const EMOJIS = ['😀', '😂', '🥹', '😍', '😎', '🤩', '🥳', '😴', '🤯', '😈', '👀', '🔥', '✨', '💯', '❤️', '💚', '👍', '🙌', '👏', '✌️', '🎉', '⭐', '🌈', '☀️', '🌙', '⚡', '💥', '🎈', '🎂', '🍕', '☕', '📸', '🌸', '🍀', '🐶', '🐱', '🦋', '👑', '💎', '🚀', '🏁', '🎧', '📍', '💬', '❗', '❓', '➡️', '✅']

export const SHAPES = [
  { id: 'rect', label: 'Rectangle' },
  { id: 'ellipse', label: 'Ellipse' },
  { id: 'arrow', label: 'Flèche' },
  { id: 'line', label: 'Ligne' },
  { id: 'star', label: 'Étoile' },
  { id: 'heart', label: 'Cœur' },
]

let uid = 0
export const newId = () => `o${Date.now().toString(36)}${(uid++).toString(36)}`

export function makeText(patch = {}) {
  return {
    id: newId(), type: 'text', x: 0.5, y: 0.5, rot: 0, size: 0.09, text: 'À l’endroit',
    font: 'Inter Tight Variable', weight: 900, italic: false, upper: true, align: 'center', spacing: -0.02, lineHeight: 1.02,
    color: '#F4F4F1', stroke: 0, strokeColor: '#0A0A0A', shadow: 0.35, glow: 0, glowColor: '#D2FF00', bg: null, opacity: 1,
    ...patch,
  }
}
export const makeEmoji = (char) => ({ id: newId(), type: 'emoji', x: 0.5, y: 0.5, rot: 0, size: 0.16, char, opacity: 1 })
export const makeShape = (shape, patch = {}) => ({
  id: newId(), type: 'shape', shape, x: 0.5, y: 0.5, w: shape === 'line' || shape === 'arrow' ? 0.4 : 0.3, h: shape === 'line' || shape === 'arrow' ? 0.08 : 0.3,
  rot: 0, fill: shape === 'star' || shape === 'heart' ? '#D2FF00' : null, stroke: '#D2FF00', strokeW: 0.008, radius: 0.1, opacity: 1, ...patch,
})

// ——— Mise en page (pour la sélection / le déplacement), en pixels de sortie
const LAYOUT = new Map()
let measureCtx = null
const mctx = () => (measureCtx ||= document.createElement('canvas').getContext('2d'))

const fontString = (it, px) => `${it.italic ? 'italic ' : ''}${it.weight || 400} ${px}px "${it.font}", "Inter Tight Variable", sans-serif`

export function textMetrics(it, H) {
  const fs = it.size * H
  const c = mctx()
  c.font = fontString(it, fs)
  if ('letterSpacing' in c) c.letterSpacing = `${(it.spacing || 0) * fs}px`
  const lines = (it.upper ? it.text.toUpperCase() : it.text).split('\n')
  const widths = lines.map((l) => c.measureText(l || ' ').width)
  const lh = fs * (it.lineHeight || 1.05)
  const pad = it.bg ? fs * 0.3 : fs * 0.06
  return { fs, lines, widths, lh, bw: Math.max(...widths, 1), bh: lines.length * lh, pad }
}

export function layoutOf(it, W, H) {
  const cx = it.x * W, cy = it.y * H, rot = ((it.rot || 0) * Math.PI) / 180
  if (it.type === 'text') {
    const m = textMetrics(it, H)
    return { cx, cy, hw: m.bw / 2 + m.pad, hh: m.bh / 2 + m.pad, rot }
  }
  if (it.type === 'emoji') { const s = it.size * H; return { cx, cy, hw: s * 0.6, hh: s * 0.6, rot } }
  if (it.type === 'shape' || it.type === 'redact') return { cx, cy, hw: (it.w * W) / 2, hh: (it.h * H) / 2, rot: it.type === 'redact' ? 0 : rot }
  if (it.type === 'path') {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const [u, v] of it.points) { x0 = Math.min(x0, u); y0 = Math.min(y0, v); x1 = Math.max(x1, u); y1 = Math.max(y1, v) }
    const pad = (it.width * Math.min(W, H)) / 2
    return { cx: ((x0 + x1) / 2) * W + (it.dx || 0) * W, cy: ((y0 + y1) / 2) * H + (it.dy || 0) * H, hw: ((x1 - x0) / 2) * W + pad, hh: ((y1 - y0) / 2) * H + pad, rot: 0 }
  }
  return LAYOUT.get(it.id) || { cx, cy, hw: 10, hh: 10, rot: 0 }
}

// Point (px de sortie) dans le repère local de l'objet
export function toLocal(L, x, y) {
  const dx = x - L.cx, dy = y - L.cy
  const c = Math.cos(-L.rot), s = Math.sin(-L.rot)
  return [dx * c - dy * s, dx * s + dy * c]
}

export function hitTest(list, x, y, W, H) {
  for (let i = list.length - 1; i >= 0; i--) {
    const it = list[i]
    const L = layoutOf(it, W, H)
    const [lx, ly] = toLocal(L, x, y)
    const tol = Math.max(6, Math.min(W, H) * 0.01)
    if (Math.abs(lx) <= L.hw + tol && Math.abs(ly) <= L.hh + tol) return it
  }
  return null
}

// ——— Rendu
function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawText(ctx, it, W, H, s) {
  const m = textMetrics(it, H)
  const fs = m.fs * s
  ctx.font = fontString(it, fs)
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(it.spacing || 0) * fs}px`
  const bw = m.bw * s, bh = m.bh * s, lh = m.lh * s, pad = m.pad * s
  if (it.bg) {
    ctx.save()
    ctx.fillStyle = it.bg
    roundRectPath(ctx, -bw / 2 - pad, -bh / 2 - pad * 0.8, bw + pad * 2, bh + pad * 1.6, fs * 0.22)
    ctx.fill()
    ctx.restore()
  }
  ctx.textBaseline = 'middle'
  ctx.textAlign = it.align || 'center'
  const ax = it.align === 'left' ? -bw / 2 : it.align === 'right' ? bw / 2 : 0
  m.lines.forEach((line, i) => {
    const y = -bh / 2 + lh * (i + 0.5) + fs * 0.04
    if (it.stroke > 0) {
      ctx.save()
      ctx.lineJoin = 'round'
      ctx.miterLimit = 2
      ctx.lineWidth = it.stroke * fs * 2
      ctx.strokeStyle = it.strokeColor || '#000'
      ctx.strokeText(line, ax, y)
      ctx.restore()
    }
    ctx.save()
    if (it.glow > 0) {
      ctx.shadowColor = it.glowColor || it.color
      ctx.shadowBlur = fs * 0.55 * it.glow
      ctx.fillStyle = it.color
      ctx.fillText(line, ax, y)
      ctx.shadowBlur = fs * 0.2 * it.glow
      ctx.fillText(line, ax, y)
    } else if (it.shadow > 0 && !it.bg) {
      ctx.shadowColor = `rgba(0,0,0,${0.35 + 0.35 * it.shadow})`
      ctx.shadowBlur = fs * 0.18 * it.shadow
      ctx.shadowOffsetY = fs * 0.05 * it.shadow
    }
    ctx.fillStyle = it.color
    ctx.fillText(line, ax, y)
    ctx.restore()
  })
}

function shapePath(ctx, shape, w, h, radius) {
  const x = -w / 2, y = -h / 2
  ctx.beginPath()
  if (shape === 'rect') roundRectPath(ctx, x, y, w, h, Math.min(w, h) * radius)
  else if (shape === 'ellipse') ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
  else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 1
      const px = Math.cos(a) * r * (w / 2), py = Math.sin(a) * r * (h / 2) + h * 0.05
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
    }
    ctx.closePath()
  } else if (shape === 'heart') {
    ctx.moveTo(0, h * 0.35)
    ctx.bezierCurveTo(-w * 0.62, -h * 0.05, -w * 0.32, -h * 0.62, 0, -h * 0.22)
    ctx.bezierCurveTo(w * 0.32, -h * 0.62, w * 0.62, -h * 0.05, 0, h * 0.35)
    ctx.closePath()
  }
}

function drawShape(ctx, it, W, H, s) {
  const w = it.w * W * s, h = it.h * H * s
  const lw = Math.max(1, it.strokeW * Math.min(W, H) * s)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (it.shape === 'line' || it.shape === 'arrow') {
    ctx.strokeStyle = it.stroke || '#fff'
    ctx.lineWidth = lw
    ctx.beginPath()
    ctx.moveTo(-w / 2, 0)
    ctx.lineTo(w / 2, 0)
    if (it.shape === 'arrow') {
      const hs = Math.min(Math.max(lw * 3.2, h * 0.5), w * 0.4)
      ctx.moveTo(w / 2 - hs, -hs * 0.75)
      ctx.lineTo(w / 2, 0)
      ctx.lineTo(w / 2 - hs, hs * 0.75)
    }
    ctx.stroke()
    return
  }
  shapePath(ctx, it.shape, w, h, it.radius || 0)
  if (it.fill) { ctx.fillStyle = it.fill; ctx.fill() }
  if (it.stroke && it.strokeW > 0) { ctx.strokeStyle = it.stroke; ctx.lineWidth = lw; ctx.stroke() }
}

function drawPath(ctx, it, W, H, s, x0, y0) {
  const pts = it.points
  if (!pts.length) return
  const lw = Math.max(1, it.width * Math.min(W, H) * s)
  const P = (p) => [x0 + (p[0] + (it.dx || 0)) * W * s, y0 + (p[1] + (it.dy || 0)) * H * s]
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalAlpha *= it.mode === 'marker' ? 0.42 : 1
  const stroke = (color, width) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    const [ax, ay] = P(pts[0])
    ctx.moveTo(ax, ay)
    if (pts.length === 1) ctx.lineTo(ax + 0.01, ay)
    for (let i = 1; i < pts.length - 1; i++) {
      const [bx, by] = P(pts[i]), [cx, cy] = P(pts[i + 1])
      ctx.quadraticCurveTo(bx, by, (bx + cx) / 2, (by + cy) / 2)
    }
    if (pts.length > 1) { const [ex, ey] = P(pts[pts.length - 1]); ctx.lineTo(ex, ey) }
    ctx.stroke()
  }
  if (it.mode === 'neon') {
    ctx.shadowColor = it.color
    ctx.shadowBlur = lw * 2.5
    stroke(it.color, lw)
    ctx.shadowBlur = lw
    stroke('#ffffff', lw * 0.38)
  } else stroke(it.color, it.mode === 'marker' ? lw * 2.6 : lw)
  ctx.restore()
}

let tmpA = null, tmpB = null
const tmp = (which) => (which ? (tmpB ||= document.createElement('canvas')) : (tmpA ||= document.createElement('canvas')))
const supportsFilter = () => typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype

function drawRedact(ctx, it, W, H, s, x0, y0, base) {
  const w = it.w * W * s, h = it.h * H * s
  const x = x0 + it.x * W * s - w / 2, y = y0 + it.y * H * s - h / 2
  if (w < 2 || h < 2) return
  ctx.save()
  ctx.beginPath()
  if (it.shape === 'ellipse') ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
  else ctx.rect(x, y, w, h)
  ctx.clip()
  const str = it.strength ?? 0.6
  if (it.mode === 'black' || !base) {
    ctx.fillStyle = it.mode === 'black' ? '#0A0A0A' : 'rgba(10,10,10,.5)'
    ctx.fillRect(x, y, w, h)
  } else if (it.mode === 'pixel') {
    const block = Math.max(3, Math.min(w, h) * (0.04 + str * 0.18))
    const t = tmp(0)
    t.width = Math.max(1, Math.ceil(w / block)); t.height = Math.max(1, Math.ceil(h / block))
    const tc = t.getContext('2d')
    tc.imageSmoothingEnabled = true
    tc.drawImage(base, x, y, w, h, 0, 0, t.width, t.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(t, 0, 0, t.width, t.height, x, y, t.width * block, t.height * block)
    ctx.imageSmoothingEnabled = true
  } else {
    const r = Math.max(2, Math.min(w, h) * (0.03 + str * 0.12))
    if (supportsFilter()) {
      const pad = r * 3
      const t = tmp(0)
      t.width = Math.ceil(w + pad * 2); t.height = Math.ceil(h + pad * 2)
      const tc = t.getContext('2d')
      tc.clearRect(0, 0, t.width, t.height)
      tc.drawImage(base, x - pad, y - pad, t.width, t.height, 0, 0, t.width, t.height)
      ctx.filter = `blur(${r}px)`
      ctx.drawImage(t, x - pad, y - pad)
      ctx.filter = 'none'
    } else {
      const f = Math.max(2, r / 2)
      const a = tmp(0), b = tmp(1)
      a.width = Math.max(1, Math.round(w / f)); a.height = Math.max(1, Math.round(h / f))
      b.width = Math.max(1, Math.round(a.width / 2)); b.height = Math.max(1, Math.round(a.height / 2))
      a.getContext('2d').drawImage(base, x, y, w, h, 0, 0, a.width, a.height)
      b.getContext('2d').drawImage(a, 0, 0, b.width, b.height)
      ctx.drawImage(b, x, y, w, h)
    }
  }
  ctx.restore()
}

// o = { W, H (px de sortie), x0, y0 (coin de l'image dans ctx), s (échelle sortie→ctx), base (canvas source pour le floutage) }
export function drawOverlays(ctx, list, o) {
  const { W, H, x0, y0, s, base } = o
  for (const it of list) if (it.type === 'redact') drawRedact(ctx, it, W, H, s, x0, y0, base)
  for (const it of list) {
    if (it.type === 'redact' || it.hidden) continue
    ctx.save()
    ctx.globalAlpha = it.opacity ?? 1
    if (it.type === 'path') { drawPath(ctx, it, W, H, s, x0, y0); ctx.restore(); continue }
    ctx.translate(x0 + it.x * W * s, y0 + it.y * H * s)
    ctx.rotate(((it.rot || 0) * Math.PI) / 180)
    if (it.type === 'text') drawText(ctx, it, W, H, s)
    else if (it.type === 'emoji') {
      const fs = it.size * H * s
      ctx.font = `${fs}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(it.char, 0, fs * 0.05)
    } else if (it.type === 'shape') drawShape(ctx, it, W, H, s)
    ctx.restore()
  }
}

// Cadre de sélection (affichage uniquement)
export function drawSelection(ctx, it, o, dpr = 1) {
  const { W, H, x0, y0, s } = o
  const L = layoutOf(it, W, H)
  ctx.save()
  ctx.translate(x0 + L.cx * s, y0 + L.cy * s)
  ctx.rotate(L.rot)
  const hw = L.hw * s, hh = L.hh * s
  ctx.strokeStyle = '#D2FF00'
  ctx.lineWidth = 1.5 * dpr
  ctx.setLineDash([6 * dpr, 4 * dpr])
  ctx.strokeRect(-hw, -hh, hw * 2, hh * 2)
  ctx.setLineDash([])
  const hs = 5 * dpr
  ctx.fillStyle = '#0A0A0A'
  for (const [hx, hy] of [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]]) {
    ctx.beginPath(); ctx.rect(hx - hs, hy - hs, hs * 2, hs * 2); ctx.fill(); ctx.stroke()
  }
  if (it.type !== 'path' && it.type !== 'redact') {
    ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(0, -hh - 22 * dpr); ctx.stroke()
    ctx.beginPath(); ctx.arc(0, -hh - 28 * dpr, 6 * dpr, 0, Math.PI * 2)
    ctx.fillStyle = '#D2FF00'; ctx.fill()
  }
  ctx.restore()
}

// Poignées : 'rotate' | 'scale' | null — x,y en px de sortie, sc = px écran par px de sortie
export function handleAt(it, x, y, W, H, sc) {
  const L = layoutOf(it, W, H)
  const [lx, ly] = toLocal(L, x, y)
  const tol = 12 / sc
  if (it.type !== 'path' && it.type !== 'redact' && Math.hypot(lx, ly + L.hh + 28 / sc) < tol) return 'rotate'
  for (const [hx, hy] of [[-L.hw, -L.hh], [L.hw, -L.hh], [-L.hw, L.hh], [L.hw, L.hh]]) {
    if (Math.abs(lx - hx) < tol && Math.abs(ly - hy) < tol) return 'scale'
  }
  return null
}

export async function ensureFonts(list) {
  if (!document.fonts) return
  const need = new Set()
  for (const it of list) if (it.type === 'text') need.add(`${it.italic ? 'italic ' : ''}${it.weight || 400} 40px "${it.font}"`)
  await Promise.all([...need].map((f) => document.fonts.load(f).catch(() => null)))
}
