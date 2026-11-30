import { create } from 'zustand'
import { freshParams, DEFAULTS, GROUPS, clone } from '../engine/params'
import { rotateCropCW, rotateCropCCW, mirrorCropH, mirrorCropV } from '../engine/geometry'
import { newId } from '../engine/overlays'

// Références partagées (moteur WebGL principal, canvases) — hors React.
export const studio = { engine: null, glCanvas: null, overlayCanvas: null }

const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)
const swapAspect = (id) => (/^\d+:\d+$/.test(id) ? id.split(':').reverse().join(':') : id)

let toastTimer = 0

export const useEditor = create((set, get) => ({
  image: null,
  params: freshParams(),
  overlays: [],
  selected: null,
  panel: 'transform',
  mode: 'idle', // 'idle' | 'crop'
  tool: null, // null | 'pen' | 'redact'
  brush: { color: '#D2FF00', width: 0.012, mode: 'pen' },
  redact: { mode: 'pixel', shape: 'ellipse', strength: 0.6 },
  view: { zoom: 'fit', x: 0, y: 0 },
  holdCompare: false,
  splitOn: false,
  split: 0.5,
  mask: null, // canvas (alpha = sujet)
  past: [],
  future: [],
  committed: { params: freshParams(), overlays: [] },
  busy: null,
  toast: null,
  sheetOpen: true,

  // ——— image
  setImage(img) {
    const prev = get().image
    if (prev?.url && prev.url !== img?.url) URL.revokeObjectURL(prev.url)
    const params = freshParams()
    set({
      image: img, params, overlays: [], selected: null, past: [], future: [],
      committed: { params, overlays: [] }, mask: null, view: { zoom: 'fit', x: 0, y: 0 },
      mode: 'idle', tool: null, splitOn: false,
    })
  },
  closeImage() {
    const prev = get().image
    if (prev?.url) URL.revokeObjectURL(prev.url)
    set({ image: null, mask: null, overlays: [], selected: null, past: [], future: [] })
  },

  // ——— paramètres & historique
  setParam(k, v) { set((s) => ({ params: { ...s.params, [k]: v } })) },
  setParams(patch) { set((s) => ({ params: { ...s.params, ...patch } })) },
  commit() {
    const s = get()
    const cur = { params: s.params, overlays: s.overlays }
    if (same(s.committed.params, cur.params) && same(s.committed.overlays, cur.overlays)) return
    set({ past: [...s.past.slice(-119), s.committed], future: [], committed: cur })
  },
  apply(patch) { get().setParams(patch); get().commit() },
  undo() {
    const s = get()
    if (!s.past.length) return
    const prev = s.past[s.past.length - 1]
    set({ past: s.past.slice(0, -1), future: [s.committed, ...s.future], params: prev.params, overlays: prev.overlays, committed: prev, selected: null })
  },
  redo() {
    const s = get()
    if (!s.future.length) return
    const next = s.future[0]
    set({ future: s.future.slice(1), past: [...s.past, s.committed], params: next.params, overlays: next.overlays, committed: next, selected: null })
  },
  resetGroup(group) {
    const patch = {}
    for (const k of GROUPS[group] || []) patch[k] = clone(DEFAULTS[k])
    get().apply(patch)
  },
  resetAll() { set({ overlays: [], selected: null }); get().apply(freshParams()) },

  // ——— géométrie
  flipH() { const p = get().params; get().apply({ flipH: !p.flipH, crop: mirrorCropH(p.crop) }) },
  flipV() { const p = get().params; get().apply({ flipV: !p.flipV, crop: mirrorCropV(p.crop) }) },
  rotate(dir = 1) {
    const p = get().params
    const odd = p.flipH !== p.flipV
    const k = (((p.rot90 + (odd ? -dir : dir)) % 4) + 4) % 4
    get().apply({ rot90: k, crop: dir > 0 ? rotateCropCW(p.crop) : rotateCropCCW(p.crop), cropAspect: swapAspect(p.cropAspect) })
  },

  // ——— calques
  addOverlay(o) { set((s) => ({ overlays: [...s.overlays, o], selected: o.id })); get().commit() },
  updateOverlay(id, patch, commit = false) {
    set((s) => ({ overlays: s.overlays.map((o) => (o.id === id ? { ...o, ...patch } : o)) }))
    if (commit) get().commit()
  },
  removeOverlay(id) {
    set((s) => ({ overlays: s.overlays.filter((o) => o.id !== id), selected: s.selected === id ? null : s.selected }))
    get().commit()
  },
  duplicateOverlay(id) {
    const o = get().overlays.find((x) => x.id === id)
    if (!o) return
    const copy = { ...clone(o), id: newId(), x: Math.min(0.95, (o.x ?? 0.5) + 0.03), y: Math.min(0.95, (o.y ?? 0.5) + 0.03) }
    if (o.type === 'path') { copy.dx = (o.dx || 0) + 0.03; copy.dy = (o.dy || 0) + 0.03 }
    get().addOverlay(copy)
  },
  reorderOverlay(id, dir) {
    const list = [...get().overlays]
    const i = list.findIndex((o) => o.id === id)
    const j = Math.min(list.length - 1, Math.max(0, i + dir))
    if (i < 0 || i === j) return
    ;[list[i], list[j]] = [list[j], list[i]]
    set({ overlays: list })
    get().commit()
  },
  clearOverlays() { set({ overlays: [], selected: null }); get().commit() },
  select(id) { set({ selected: id }) },

  // ——— divers
  setMask(canvas) {
    set({ mask: canvas })
    if (canvas) get().apply({ bgMode: 'transparent' })
  },
  setPanel(panel) {
    const s = get()
    const patch = { panel, sheetOpen: true }
    if (s.mode === 'crop' && panel !== 'transform') patch.mode = 'idle'
    if (!['text', 'stickers', 'draw'].includes(panel)) { patch.tool = null; patch.selected = null }
    set(patch)
  },
  setView(v) { set((s) => ({ view: { ...s.view, ...v } })) },
  toastMsg(msg, ms = 2600) {
    clearTimeout(toastTimer)
    set({ toast: msg })
    toastTimer = setTimeout(() => set({ toast: null }), ms)
  },
}))

export const useHist = create(() => ({ data: null }))
