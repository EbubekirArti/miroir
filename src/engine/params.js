import { IDENTITY } from './curves'
import { LOOKS_BY_ID } from './presets'

export const HSL_BANDS = [
  { id: 'red', label: 'Rouges', color: '#FF3B30' },
  { id: 'orange', label: 'Oranges', color: '#FF9500' },
  { id: 'yellow', label: 'Jaunes', color: '#FFD60A' },
  { id: 'green', label: 'Verts', color: '#34C759' },
  { id: 'aqua', label: 'Cyans', color: '#32D2E6' },
  { id: 'blue', label: 'Bleus', color: '#0A6CFF' },
  { id: 'purple', label: 'Violets', color: '#8E44FF' },
  { id: 'magenta', label: 'Magentas', color: '#FF2D92' },
]

const zeros = () => [0, 0, 0, 0, 0, 0, 0, 0]

export const DEFAULTS = Object.freeze({
  // Géométrie
  flipH: false, flipV: false, rot90: 0, angle: 0, perspV: 0, perspH: 0, distortion: 0,
  crop: { x: 0, y: 0, w: 1, h: 1 }, cropAspect: 'free',
  // Lumière
  exposure: 0, brightness: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0,
  // Couleur
  temperature: 0, tint: 0, vibrance: 0, saturation: 0, hue: 0,
  hslH: zeros(), hslS: zeros(), hslL: zeros(),
  mono: 0, monoR: 0, monoG: 0, monoB: 0,
  // Courbes
  curves: { rgb: IDENTITY, r: IDENTITY, g: IDENTITY, b: IDENTITY },
  // Étalonnage
  gradeSh: { h: 210, s: 0 }, gradeMid: { h: 30, s: 0 }, gradeHi: { h: 45, s: 0 }, gradeBalance: 0,
  // Détails
  sharpen: 0, clarity: 0, texture: 0, dehaze: 0, denoise: 0,
  // Optique
  vignette: 0, vignetteMid: 50, vignetteFeather: 50, vignetteRound: 0,
  bloom: 0, blur: 0, tilt: 0, tiltPos: 50, tiltWidth: 22, chroma: 0,
  // Film
  grain: 0, grainSize: 30, fade: 0, lightLeak: 0, scanlines: 0, glitch: 0, seed: 7,
  // Artistique
  oil: 0, edges: 0, sketch: 0, emboss: 0, halftone: 0, posterize: 0, solarize: 0, sepia: 0, invert: 0,
  duotone: 0, duoA: '#101400', duoB: '#D2FF00',
  // Déformations
  swirl: 0, bulge: 0, symmetry: 'none', kaleido: 0, pixelate: 0,
  // Cadre
  border: 0, borderColor: '#F4F4F1', radius: 0,
  // Arrière-plan (après détourage IA)
  bgMode: 'none', bgColor: '#D2FF00', bgBlur: 55,
  // Filtre (look)
  look: null,
})

export const RANGES = {
  angle: [-45, 45], perspV: [-100, 100], perspH: [-100, 100], distortion: [-100, 100],
  exposure: [-4, 4], brightness: [-100, 100], contrast: [-100, 100], highlights: [-100, 100],
  shadows: [-100, 100], whites: [-100, 100], blacks: [-100, 100],
  temperature: [-100, 100], tint: [-100, 100], vibrance: [-100, 100], saturation: [-100, 100], hue: [-180, 180],
  mono: [0, 100], monoR: [-100, 100], monoG: [-100, 100], monoB: [-100, 100],
  gradeBalance: [-100, 100],
  sharpen: [0, 100], clarity: [-100, 100], texture: [-100, 100], dehaze: [-100, 100], denoise: [0, 100],
  vignette: [-100, 100], vignetteMid: [0, 100], vignetteFeather: [0, 100], vignetteRound: [-100, 100],
  bloom: [0, 100], blur: [0, 100], tilt: [0, 100], tiltPos: [0, 100], tiltWidth: [0, 100], chroma: [0, 100],
  grain: [0, 100], grainSize: [0, 100], fade: [0, 100], lightLeak: [0, 100], scanlines: [0, 100], glitch: [0, 100],
  oil: [0, 100], edges: [0, 100], sketch: [0, 100], emboss: [0, 100], halftone: [0, 100], posterize: [0, 100],
  solarize: [0, 100], sepia: [0, 100], invert: [0, 100], duotone: [0, 100],
  swirl: [-100, 100], bulge: [-100, 100], kaleido: [0, 12], pixelate: [0, 100],
  border: [0, 100], radius: [0, 100], bgBlur: [0, 100],
}

export const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)))
export const freshParams = () => clone(DEFAULTS)
const clampR = (v, r) => (r ? Math.min(r[1], Math.max(r[0], v)) : v)

// Paramètres effectifs = réglages de l'utilisateur + filtre (look) dosé.
export function resolveParams(p) {
  const look = p.look && LOOKS_BY_ID[p.look.id]
  const a = look ? (p.look.amount ?? 100) / 100 : 0
  if (!look || a === 0) return { ...p, _presetCurves: null, _presetAmount: 0 }
  const out = { ...p }
  for (const [k, v] of Object.entries(look.values)) {
    if (k === 'curves') continue
    const def = DEFAULTS[k]
    if (typeof v === 'number') out[k] = clampR(p[k] + (v - def) * a, RANGES[k])
    else if (Array.isArray(v)) out[k] = p[k].map((x, i) => clampR(x + (v[i] || 0) * a, [-100, 100]))
    else if (v && typeof v === 'object' && 'h' in v) out[k] = { h: p[k].s > 0 ? p[k].h : v.h, s: clampR(p[k].s + v.s * a, [0, 100]) }
    else if (typeof v === 'string' && a > 0) out[k] = v
  }
  out._presetCurves = look.values.curves || null
  out._presetAmount = a
  return out
}

// Groupes de réglages (pour « réinitialiser la section »)
export const GROUPS = {
  transform: ['flipH', 'flipV', 'rot90', 'angle', 'perspV', 'perspH', 'distortion', 'crop', 'cropAspect'],
  light: ['exposure', 'brightness', 'contrast', 'highlights', 'shadows', 'whites', 'blacks'],
  color: ['temperature', 'tint', 'vibrance', 'saturation', 'hue', 'hslH', 'hslS', 'hslL', 'mono', 'monoR', 'monoG', 'monoB'],
  curves: ['curves'],
  grading: ['gradeSh', 'gradeMid', 'gradeHi', 'gradeBalance'],
  detail: ['sharpen', 'clarity', 'texture', 'dehaze', 'denoise'],
  effects: ['vignette', 'vignetteMid', 'vignetteFeather', 'vignetteRound', 'bloom', 'blur', 'tilt', 'tiltPos', 'tiltWidth', 'chroma',
    'grain', 'grainSize', 'fade', 'lightLeak', 'scanlines', 'glitch', 'oil', 'edges', 'sketch', 'emboss', 'halftone', 'posterize',
    'solarize', 'sepia', 'invert', 'duotone', 'duoA', 'duoB', 'swirl', 'bulge', 'symmetry', 'kaleido', 'pixelate', 'border', 'borderColor', 'radius'],
  filters: ['look'],
  ai: ['bgMode', 'bgColor', 'bgBlur'],
}

// Nombre de réglages modifiés (affiché dans la barre d'outils)
export function countChanges(p) {
  let n = 0
  for (const k of Object.keys(DEFAULTS)) {
    if (k === 'cropAspect' || k === 'seed') continue
    if (JSON.stringify(p[k]) !== JSON.stringify(DEFAULTS[k])) n++
  }
  return n
}
