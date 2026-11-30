import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Engine } from '../engine/Engine'
import { computeGeometry, cropForAspect, ASPECTS } from '../engine/geometry'
import { resolveParams } from '../engine/params'
import { drawOverlays, drawSelection, hitTest, handleAt, layoutOf, newId, ensureFonts } from '../engine/overlays'
import { useEditor, studio, useHist } from '../store/editor'

const PAD = 28
const MIN_CROP = 0.04
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export default function Viewport() {
  const wrap = useRef(null)
  const glRef = useRef(null)
  const ovRef = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [glError, setGlError] = useState(null)
  const [draft, setDraft] = useState(null)
  const [spaceDown, setSpaceDown] = useState(false)
  const image = useEditor((s) => s.image)
  const params = useEditor((s) => s.params)
  const overlays = useEditor((s) => s.overlays)
  const selected = useEditor((s) => s.selected)
  const mode = useEditor((s) => s.mode)
  const view = useEditor((s) => s.view)
  const mask = useEditor((s) => s.mask)
  const panel = useEditor((s) => s.panel)
  const tool = useEditor((s) => s.tool)
  const hold = useEditor((s) => s.holdCompare)
  const splitOn = useEditor((s) => s.splitOn)
  const split = useEditor((s) => s.split)
  const dpr = Math.min(2, window.devicePixelRatio || 1)

  // ——— moteur
  useEffect(() => {
    let e
    try {
      e = new Engine(glRef.current)
    } catch (err) {
      setGlError(err.message)
      return
    }
    studio.engine = e
    studio.glCanvas = glRef.current
    studio.overlayCanvas = ovRef.current
    let t = 0
    e.onRender = () => {
      drawRef.current?.()
      clearTimeout(t)
      t = setTimeout(() => { if (studio.engine === e) useHist.setState({ data: e.histogram() }) }, 140)
    }
    return () => { clearTimeout(t); e.dispose({ lose: false }); if (studio.engine === e) studio.engine = null }
  }, [])

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([en]) => setSize({ w: en.contentRect.width, h: en.contentRect.height }))
    ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    for (const c of [glRef.current, ovRef.current]) {
      c.width = Math.max(1, Math.round(size.w * dpr))
      c.height = Math.max(1, Math.round(size.h * dpr))
    }
    studio.engine?.requestRender()
    drawRef.current?.()
  }, [size, dpr])

  useEffect(() => { if (image && studio.engine) studio.engine.setImage(image.canvas) }, [image])
  useEffect(() => { studio.engine?.setMask(mask) }, [mask])

  // ——— géométrie & placement
  const cropMode = mode === 'crop'
  const geo = useMemo(
    () => (image ? computeGeometry(params, image.width, image.height, { ignoreCrop: cropMode }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [image, cropMode, params.flipH, params.flipV, params.rot90, params.angle, params.perspH, params.perspV, params.crop],
  )
  const fit = geo ? Math.max(0.01, Math.min((size.w - PAD * 2) / geo.outW, (size.h - PAD * 2) / geo.outH)) : 1
  const scale = view.zoom === 'fit' ? fit : view.zoom
  const rect = geo
    ? { w: geo.outW * scale, h: geo.outH * scale, x: (size.w - geo.outW * scale) / 2 + (view.zoom === 'fit' ? 0 : view.x), y: (size.h - geo.outH * scale) / 2 + (view.zoom === 'fit' ? 0 : view.y) }
    : { x: 0, y: 0, w: 0, h: 0 }
  const live = useRef({})
  live.current = { rect, geo, scale, fit, size }

  const resolved = useMemo(() => resolveParams(params), [params])
  useEffect(() => {
    const e = studio.engine
    if (!e || !image) return
    e.setParams(resolved)
    e.setView({ rect: { x: rect.x * dpr, y: rect.y * dpr, w: rect.w * dpr, h: rect.h * dpr }, cropMode })
  }, [resolved, rect.x, rect.y, rect.w, rect.h, cropMode, image, dpr])

  // ——— calques (canvas 2D au-dessus)
  const drawRef = useRef(null)
  drawRef.current = () => {
    const c = ovRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    const st = useEditor.getState()
    const { rect: r, geo: g } = live.current
    if (!st.image || !g || st.mode === 'crop') return
    const o = { W: g.outW, H: g.outH, x0: r.x * dpr, y0: r.y * dpr, s: (r.w * dpr) / g.outW, base: glRef.current }
    const list = draft ? [...st.overlays.filter((x) => x.id !== draft.id), draft] : st.overlays
    drawOverlays(ctx, list, o)
    const sel = list.find((x) => x.id === st.selected)
    if (sel && !draft) drawSelection(ctx, sel, o, dpr)
    if (draft?.type === 'redact') {
      ctx.save()
      ctx.strokeStyle = '#D2FF00'
      ctx.setLineDash([5 * dpr, 4 * dpr])
      ctx.lineWidth = 1.5 * dpr
      const w = draft.w * g.outW * o.s, h = draft.h * g.outH * o.s
      ctx.strokeRect(o.x0 + draft.x * g.outW * o.s - w / 2, o.y0 + draft.y * g.outH * o.s - h / 2, w, h)
      ctx.restore()
    }
  }
  useEffect(() => {
    let alive = true
    ensureFonts(overlays).then(() => alive && drawRef.current?.())
    drawRef.current?.()
    return () => { alive = false }
  }, [overlays, selected, draft, rect.x, rect.y, rect.w, rect.h, mode])

  // ——— zoom
  const zoomAt = useCallback((factor, cx, cy) => {
    const { rect: r, geo: g, scale: s, fit: f, size: sz } = live.current
    if (!g) return
    const ns = clamp(s * factor, f * 0.5, 16)
    const ox = (cx - r.x) / s, oy = (cy - r.y) / s
    const nx = cx - ox * ns, ny = cy - oy * ns
    useEditor.getState().setView({ zoom: ns, x: nx - (sz.w - g.outW * ns) / 2, y: ny - (sz.h - g.outH * ns) / 2 })
  }, [])
  useEffect(() => {
    studio.zoomAt = (f) => zoomAt(f, live.current.size.w / 2, live.current.size.h / 2)
    studio.zoomTo = (z) => zoomAt(z / live.current.scale, live.current.size.w / 2, live.current.size.h / 2)
  }, [zoomAt])

  useEffect(() => {
    const el = wrap.current
    const onWheel = (e) => {
      if (!useEditor.getState().image) return
      e.preventDefault()
      const b = el.getBoundingClientRect()
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018))
      zoomAt(k, e.clientX - b.left, e.clientY - b.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  useEffect(() => {
    const down = (e) => { if (e.code === 'Space' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { setSpaceDown(true); e.preventDefault() } }
    const up = (e) => { if (e.code === 'Space') setSpaceDown(false) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  // ——— interactions sur l'image (déplacement, calques, dessin, floutage, pincement)
  const act = useRef(null)
  const pointers = useRef(new Map())
  const editingLayers = ['text', 'stickers', 'draw'].includes(panel)

  const toOut = (e) => {
    const b = wrap.current.getBoundingClientRect()
    const { rect: r, geo: g } = live.current
    const px = e.clientX - b.left, py = e.clientY - b.top
    return { px, py, x: ((px - r.x) / r.w) * g.outW, y: ((py - r.y) / r.h) * g.outH }
  }

  const onPointerDown = (e) => {
    const st = useEditor.getState()
    if (!st.image || !live.current.geo) return
    wrap.current.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      act.current = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) }
      setDraft(null)
      return
    }
    const p = toOut(e)
    const { geo: g } = live.current
    const W = g.outW, H = g.outH
    const pan = () => { act.current = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: st.view.zoom === 'fit' ? 0 : st.view.x, vy: st.view.zoom === 'fit' ? 0 : st.view.y } }
    if (e.button === 1 || spaceDown || st.mode === 'crop') return pan()
    if (editingLayers) {
      if (st.tool === 'pen') {
        const it = { id: newId(), type: 'path', points: [[p.x / W, p.y / H]], color: st.brush.color, width: st.brush.width, mode: st.brush.mode, opacity: 1 }
        act.current = { type: 'pen', it }
        setDraft(it)
        return
      }
      if (st.tool === 'redact') {
        const it = { id: newId(), type: 'redact', x: p.x / W, y: p.y / H, w: 0, h: 0, mode: st.redact.mode, shape: st.redact.shape, strength: st.redact.strength }
        act.current = { type: 'redact', it, x0: p.x / W, y0: p.y / H }
        setDraft(it)
        return
      }
      const sel = st.overlays.find((o) => o.id === st.selected)
      const sc = live.current.rect.w / W
      if (sel) {
        const h = handleAt(sel, p.x, p.y, W, H, sc)
        if (h) {
          const L = layoutOf(sel, W, H)
          act.current = { type: h, id: sel.id, L, start: { ...sel }, a0: Math.atan2(p.y - L.cy, p.x - L.cx), d0: Math.hypot(p.x - L.cx, p.y - L.cy) }
          return
        }
      }
      const hit = hitTest(st.overlays, p.x, p.y, W, H)
      if (hit) {
        st.select(hit.id)
        act.current = { type: 'move', id: hit.id, sx: p.x, sy: p.y, start: { ...hit } }
        return
      }
      st.select(null)
    }
    if (st.view.zoom !== 'fit' && st.view.zoom > live.current.fit * 1.01) pan()
  }

  const onPointerMove = (e) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const a = act.current
    if (!a) return
    const st = useEditor.getState()
    if (a.type === 'pinch') {
      const [p1, p2] = [...pointers.current.values()]
      if (!p2) return
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y)
      const b = wrap.current.getBoundingClientRect()
      zoomAt(d / a.d, (p1.x + p2.x) / 2 - b.left, (p1.y + p2.y) / 2 - b.top)
      a.d = d
      return
    }
    if (a.type === 'pan') {
      const { scale: s, geo: g } = live.current
      st.setView({ zoom: st.view.zoom === 'fit' ? s : st.view.zoom, x: a.vx + e.clientX - a.sx, y: a.vy + e.clientY - a.sy })
      if (st.view.zoom === 'fit') void g
      return
    }
    const p = toOut(e)
    const { geo: g } = live.current
    const W = g.outW, H = g.outH
    if (a.type === 'pen') {
      const last = a.it.points[a.it.points.length - 1]
      const u = p.x / W, v = p.y / H
      if (Math.hypot((u - last[0]) * W, (v - last[1]) * H) < 1.5) return
      a.it = { ...a.it, points: [...a.it.points, [u, v]] }
      setDraft(a.it)
      return
    }
    if (a.type === 'redact') {
      const u = clamp(p.x / W, 0, 1), v = clamp(p.y / H, 0, 1)
      a.it = { ...a.it, x: (a.x0 + u) / 2, y: (a.y0 + v) / 2, w: Math.abs(u - a.x0), h: Math.abs(v - a.y0) }
      setDraft(a.it)
      return
    }
    if (a.type === 'move') {
      const dx = (p.x - a.sx) / W, dy = (p.y - a.sy) / H
      if (a.start.type === 'path') st.updateOverlay(a.id, { dx: (a.start.dx || 0) + dx, dy: (a.start.dy || 0) + dy })
      else st.updateOverlay(a.id, { x: a.start.x + dx, y: a.start.y + dy })
      return
    }
    if (a.type === 'rotate') {
      const ang = Math.atan2(p.y - a.L.cy, p.x - a.L.cx)
      let deg = (a.start.rot || 0) + ((ang - a.a0) * 180) / Math.PI
      if (e.shiftKey) deg = Math.round(deg / 15) * 15
      else for (const snap of [0, 90, -90, 180, -180]) if (Math.abs(deg - snap) < 3) deg = snap
      st.updateOverlay(a.id, { rot: Math.round(deg * 10) / 10 })
      return
    }
    if (a.type === 'scale') {
      const k = Math.max(0.05, Math.hypot(p.x - a.L.cx, p.y - a.L.cy) / Math.max(1, a.d0))
      const s0 = a.start
      if (s0.type === 'text' || s0.type === 'emoji') st.updateOverlay(a.id, { size: clamp(s0.size * k, 0.01, 1.5) })
      else if (s0.type === 'shape' || s0.type === 'redact') st.updateOverlay(a.id, { w: clamp(s0.w * k, 0.01, 3), h: clamp(s0.h * k, 0.01, 3) })
    }
  }

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId)
    const a = act.current
    if (!a) return
    const st = useEditor.getState()
    if (a.type === 'pinch') { if (pointers.current.size < 2) act.current = null; return }
    act.current = null
    if (a.type === 'pen') { setDraft(null); if (a.it.points.length) st.addOverlay(a.it); st.select(null); return }
    if (a.type === 'redact') {
      setDraft(null)
      if (a.it.w > 0.01 && a.it.h > 0.01) { st.addOverlay(a.it); st.select(null) }
      return
    }
    if (['move', 'rotate', 'scale'].includes(a.type)) st.commit()
  }

  const cursor = spaceDown || act.current?.type === 'pan'
    ? 'grab'
    : editingLayers && (tool === 'pen' || tool === 'redact')
      ? 'crosshair'
      : view.zoom !== 'fit' && view.zoom > fit * 1.01 ? 'grab' : 'default'

  const showBefore = image && !cropMode && (hold || splitOn)

  return (
    <div
      ref={wrap}
      className="relative h-full w-full touch-none overflow-hidden select-none"
      style={{ cursor }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {image && <div className="checker pointer-events-none absolute" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />}
      <canvas ref={glRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <canvas ref={ovRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      {showBefore && (
        <div
          className="pointer-events-none absolute overflow-hidden bg-ink"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, clipPath: hold ? 'none' : `inset(0 ${(1 - split) * 100}% 0 0)` }}
        >
          <img src={image.url} alt="Avant" className="h-full w-full object-contain" draggable={false} />
        </div>
      )}
      {image && splitOn && !hold && !cropMode && <SplitHandle rect={rect} split={split} />}
      {hold && image && (
        <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-spark px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-ink uppercase">Original</div>
      )}
      {cropMode && geo && <CropBox rect={rect} geo={geo} />}
      {glError && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <div>
            <p className="text-lg font-bold">WebGL2 n’est pas disponible</p>
            <p className="mt-2 text-sm text-mute">Activez l’accélération matérielle de votre navigateur ou essayez Chrome, Edge, Firefox ou Safari récents.</p>
          </div>
        </div>
      )}
    </div>
  )
}

function SplitHandle({ rect, split }) {
  const setSplit = (v) => useEditor.setState({ split: clamp(v, 0, 1) })
  const ref = useRef(null)
  return (
    <div className="absolute" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      <div
        ref={ref}
        className="absolute top-0 bottom-0 w-10 -translate-x-1/2 cursor-ew-resize touch-none"
        style={{ left: `${split * 100}%` }}
        onPointerDown={(e) => {
          e.stopPropagation()
          const el = e.currentTarget
          el.setPointerCapture(e.pointerId)
          const b = ref.current.parentElement.getBoundingClientRect()
          const move = (ev) => setSplit((ev.clientX - b.left) / b.width)
          const upf = () => el.removeEventListener('pointermove', move)
          el.addEventListener('pointermove', move)
          el.addEventListener('pointerup', upf, { once: true })
        }}
      >
        <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-lime shadow-[0_0_0_1px_rgba(0,0,0,.25)]" />
        <div className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-lime text-ink shadow-lg">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6-6 6 6 6M15 6l6 6-6 6" /></svg>
        </div>
      </div>
      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-ink/70 px-2.5 py-1 font-mono text-[10px] tracking-widest text-paper uppercase backdrop-blur">Avant</span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-lime px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-ink uppercase">Après</span>
    </div>
  )
}

// ——— Recadrage
function CropBox({ rect, geo }) {
  const crop = useEditor((s) => s.params.crop)
  const aspectId = useEditor((s) => s.params.cropAspect)
  const ref = useRef(null)
  const aspect = ASPECTS.find((a) => a.id === aspectId)
  const ratioPx = aspect?.ratio === 'original' ? geo.frameW / geo.frameH : aspect?.ratio || null
  const rN = ratioPx ? (ratioPx * geo.frameH) / geo.frameW : null // ratio en unités uv

  const start = (handle) => (e) => {
    e.stopPropagation()
    e.preventDefault()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const c0 = { ...useEditor.getState().params.crop }
    const sx = e.clientX, sy = e.clientY
    const move = (ev) => {
      const du = (ev.clientX - sx) / rect.w, dv = (ev.clientY - sy) / rect.h
      useEditor.getState().setParam('crop', handle === 'move' ? moveCrop(c0, du, dv) : resizeCrop(c0, handle, du, dv, rN))
    }
    const up = () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      useEditor.getState().commit()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
  }

  const box = { left: rect.x + crop.x * rect.w, top: rect.y + crop.y * rect.h, width: crop.w * rect.w, height: crop.h * rect.h }
  const H = (pos, cls, cur) => (
    <div onPointerDown={start(pos)} className={`absolute z-10 ${cls}`} style={{ cursor: cur }}>
      <div className="h-full w-full" />
    </div>
  )
  const pxW = Math.round(crop.w * geo.frameW), pxH = Math.round(crop.h * geo.frameH)

  return (
    <div ref={ref} className="absolute inset-0" onPointerDown={(e) => e.stopPropagation()}>
      <div className="absolute touch-none" style={{ ...box, boxShadow: '0 0 0 9999px rgba(10,10,10,.62)' }}>
        <div onPointerDown={start('move')} className="absolute inset-0 cursor-move">
          <div className="absolute inset-0 border border-lime" />
          {[1, 2].map((i) => (
            <div key={'v' + i} className="absolute inset-y-0 w-px bg-paper/35" style={{ left: `${(i * 100) / 3}%` }} />
          ))}
          {[1, 2].map((i) => (
            <div key={'h' + i} className="absolute inset-x-0 h-px bg-paper/35" style={{ top: `${(i * 100) / 3}%` }} />
          ))}
        </div>
        {/* coins */}
        {[['tl', '-left-2 -top-2', 'nwse-resize', 'border-l-[3px] border-t-[3px]'], ['tr', '-right-2 -top-2', 'nesw-resize', 'border-r-[3px] border-t-[3px]'],
          ['bl', '-left-2 -bottom-2', 'nesw-resize', 'border-l-[3px] border-b-[3px]'], ['br', '-right-2 -bottom-2', 'nwse-resize', 'border-r-[3px] border-b-[3px]']].map(([pos, cls, cur, b]) => (
          <div key={pos} onPointerDown={start(pos)} className={`absolute z-10 size-7 ${cls} touch-none`} style={{ cursor: cur }}>
            <div className={`absolute size-5 border-lime ${b} ${pos.includes('l') ? 'left-2' : 'right-2'} ${pos.includes('t') ? 'top-2' : 'bottom-2'}`} />
          </div>
        ))}
        {H('t', 'left-1/2 -top-2 h-4 w-10 -translate-x-1/2', 'ns-resize')}
        {H('b', 'left-1/2 -bottom-2 h-4 w-10 -translate-x-1/2', 'ns-resize')}
        {H('l', 'top-1/2 -left-2 h-10 w-4 -translate-y-1/2', 'ew-resize')}
        {H('r', 'top-1/2 -right-2 h-10 w-4 -translate-y-1/2', 'ew-resize')}
        <div className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-2.5 py-1 font-mono text-[10.5px] whitespace-nowrap text-paper/80">
          {pxW} × {pxH}
        </div>
      </div>
    </div>
  )
}

function moveCrop(c, du, dv) {
  return { ...c, x: clamp(c.x + du, 0, 1 - c.w), y: clamp(c.y + dv, 0, 1 - c.h) }
}

function resizeCrop(c, handle, du, dv, rN) {
  let x0 = c.x, y0 = c.y, x1 = c.x + c.w, y1 = c.y + c.h
  if (handle.includes('l')) x0 = clamp(x0 + du, 0, x1 - MIN_CROP)
  if (handle.includes('r')) x1 = clamp(x1 + du, x0 + MIN_CROP, 1)
  if (handle.includes('t')) y0 = clamp(y0 + dv, 0, y1 - MIN_CROP)
  if (handle.includes('b')) y1 = clamp(y1 + dv, y0 + MIN_CROP, 1)
  if (!rN) return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  let w = x1 - x0, h = y1 - y0
  const horizontal = handle === 'l' || handle === 'r'
  const vertical = handle === 't' || handle === 'b'
  if (vertical) w = h * rN
  else if (horizontal) h = w / rN
  else { if (w / h > rN) w = h * rN; else h = w / rN }
  // ancrages
  let nx = handle.includes('l') ? x1 - w : horizontal || handle.includes('r') ? x0 : (c.x + c.w / 2) - w / 2
  let ny = handle.includes('t') ? y1 - h : vertical || handle.includes('b') ? y0 : (c.y + c.h / 2) - h / 2
  if (vertical) nx = c.x + c.w / 2 - w / 2
  if (horizontal) ny = c.y + c.h / 2 - h / 2
  // contraintes de bord en gardant le ratio
  if (w > 1) { w = 1; h = w / rN }
  if (h > 1) { h = 1; w = h * rN }
  nx = clamp(nx, 0, 1 - w)
  ny = clamp(ny, 0, 1 - h)
  return { x: nx, y: ny, w, h }
}

export function applyAspect(id) {
  const st = useEditor.getState()
  const img = st.image
  if (!img) return
  const g = computeGeometry(st.params, img.width, img.height, { ignoreCrop: true })
  const a = ASPECTS.find((x) => x.id === id)
  const ratio = a?.ratio === 'original' ? g.frameW / g.frameH : a?.ratio
  const crop = ratio ? cropForAspect(ratio, g.frameW, g.frameH, st.params.crop) : st.params.crop
  st.apply({ cropAspect: id, crop })
}
