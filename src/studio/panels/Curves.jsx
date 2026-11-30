import { useMemo, useRef, useState } from 'react'
import { useEditor, useHist } from '../../store/editor'
import { makeSpline, CURVE_PRESETS } from '../../engine/curves'
import { P, Section, Chips, PanelHeader, Note } from '../ui/controls'

const CH = [
  { value: 'rgb', label: 'RVB', color: '#F4F4F1' },
  { value: 'r', label: 'R', color: '#FF5A5A' },
  { value: 'g', label: 'V', color: '#4DE38A' },
  { value: 'b', label: 'B', color: '#5A9BFF' },
]
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function CurvesPanel() {
  const [ch, setCh] = useState('rgb')
  const curves = useEditor((s) => s.params.curves)
  const apply = useEditor((s) => s.apply)
  return (
    <div>
      <PanelHeader kicker="04 — Tonalité fine" title="Courbes" />
      <div className="mt-2 mb-3">
        <Chips cols={4} value={ch} onChange={setCh} options={CH.map((c) => ({ value: c.value, label: <span style={{ color: ch === c.value ? undefined : c.color }}>{c.label}</span> }))} />
      </div>
      <CurveEditor ch={ch} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {CURVE_PRESETS.map((c) => (
          <button key={c.id} type="button" onClick={() => apply({ curves: { ...curves, [ch]: c.pts } })}
            className="rounded-lg border border-line bg-ink-3 px-2 py-1 text-[11.5px] text-paper/75 hover:border-paper/30 hover:text-paper">{c.label}</button>
        ))}
      </div>
      <Note>Cliquez pour ajouter un point, glissez pour le déplacer, double-cliquez (ou sortez-le du cadre) pour le supprimer.</Note>
    </div>
  )
}

function CurveEditor({ ch }) {
  const pts = useEditor((s) => s.params.curves[ch])
  const curves = useEditor((s) => s.params.curves)
  const setParam = useEditor((s) => s.setParam)
  const commit = useEditor((s) => s.commit)
  const hist = useHist((s) => s.data)
  const ref = useRef(null)
  const drag = useRef(null)
  const color = CH.find((c) => c.value === ch).color
  const S = 256

  const path = useMemo(() => {
    const f = makeSpline(pts)
    let d = ''
    for (let i = 0; i <= 96; i++) {
      const x = i / 96
      d += `${i ? 'L' : 'M'}${(x * S).toFixed(2)},${((1 - clamp(f(x), 0, 1)) * S).toFixed(2)}`
    }
    return d
  }, [pts])

  const histPath = useMemo(() => {
    if (!hist) return ''
    const arr = hist[ch === 'rgb' ? 'l' : ch]
    let mx = 1
    for (let i = 2; i < 254; i++) mx = Math.max(mx, arr[i])
    let d = `M0,${S}`
    for (let i = 0; i < 256; i++) d += `L${i},${S - Math.min(1, Math.sqrt(arr[i] / mx)) * S * 0.92}`
    return d + `L${S},${S}Z`
  }, [hist, ch])

  const pos = (e) => {
    const b = ref.current.getBoundingClientRect()
    return [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]
  }
  const setPts = (next) => setParam('curves', { ...useEditor.getState().params.curves, [ch]: next })

  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = pos(e)
    const list = useEditor.getState().params.curves[ch]
    let idx = list.findIndex(([px, py]) => Math.hypot(px - x, py - y) < 0.05)
    if (idx < 0) {
      const next = [...list, [clamp(x, 0, 1), clamp(y, 0, 1)]].sort((a, b) => a[0] - b[0])
      idx = next.findIndex((p) => p[0] === clamp(x, 0, 1))
      setPts(next)
    }
    drag.current = idx
  }
  const onMove = (e) => {
    if (drag.current == null) return
    const [x, y] = pos(e)
    const list = [...useEditor.getState().params.curves[ch]]
    const i = drag.current
    const isEnd = i === 0 || i === list.length - 1
    if (!isEnd && (y < -0.12 || y > 1.12)) {
      list.splice(i, 1)
      drag.current = null
      setPts(list)
      return
    }
    const lo = i > 0 ? list[i - 1][0] + 0.01 : 0
    const hi = i < list.length - 1 ? list[i + 1][0] - 0.01 : 1
    list[i] = [clamp(x, lo, hi), clamp(y, 0, 1)]
    setPts(list)
  }
  const onUp = () => { drag.current = null; commit() }
  const onDbl = (e) => {
    const [x, y] = pos(e)
    const list = useEditor.getState().params.curves[ch]
    const idx = list.findIndex(([px, py]) => Math.hypot(px - x, py - y) < 0.05)
    if (idx > 0 && idx < list.length - 1) { setPts(list.filter((_, i) => i !== idx)); commit() }
  }

  return (
    <div className="relative aspect-square w-full touch-none overflow-hidden rounded-2xl border border-line bg-ink-2">
      <svg ref={ref} viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 h-full w-full cursor-crosshair"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onDoubleClick={onDbl}>
        {histPath && <path d={histPath} fill={color} opacity="0.1" />}
        {[1, 2, 3].map((i) => (
          <g key={i} stroke="rgba(244,244,241,.08)">
            <line x1={(i * S) / 4} y1="0" x2={(i * S) / 4} y2={S} />
            <line x1="0" y1={(i * S) / 4} x2={S} y2={(i * S) / 4} />
          </g>
        ))}
        <line x1="0" y1={S} x2={S} y2="0" stroke="rgba(244,244,241,.14)" strokeDasharray="3 4" />
        {ch !== 'rgb' && <path d={pathFor(curves.rgb)} fill="none" stroke="rgba(244,244,241,.25)" strokeWidth="1" />}
        <path d={path} fill="none" stroke={color} strokeWidth="2" />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x * S} cy={(1 - y) * S} r="5.5" fill="#0A0A0A" stroke={color} strokeWidth="2" />
        ))}
      </svg>
    </div>
  )
}

function pathFor(pts) {
  const f = makeSpline(pts)
  let d = ''
  for (let i = 0; i <= 64; i++) { const x = i / 64; d += `${i ? 'L' : 'M'}${x * 256},${(1 - clamp(f(x), 0, 1)) * 256}` }
  return d
}

// ——— Étalonnage 3 voies (roues chromatiques)
export function GradingPanel() {
  return (
    <div>
      <PanelHeader kicker="05 — Couleur ciné" title="Étalonnage" />
      <Section title="Roues chromatiques" keys={['gradeSh', 'gradeMid', 'gradeHi', 'gradeBalance']}>
        <div className="grid grid-cols-3 gap-2">
          <Wheel k="gradeSh" label="Ombres" />
          <Wheel k="gradeMid" label="Tons moyens" />
          <Wheel k="gradeHi" label="Lumières" />
        </div>
        <div className="mt-2"><P k="gradeBalance" label="Équilibre" hint="Déplace la frontière ombres / lumières" /></div>
      </Section>
      <Note>Astuce ciné : ombres vers le bleu-vert (≈ 190°), lumières vers l’orange (≈ 35°). Double-cliquez une roue pour la remettre à zéro.</Note>
    </div>
  )
}

function Wheel({ k, label }) {
  const v = useEditor((s) => s.params[k])
  const setParam = useEditor((s) => s.setParam)
  const commit = useEditor((s) => s.commit)
  const ref = useRef(null)
  const set = (e) => {
    const b = ref.current.getBoundingClientRect()
    const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2)
    const R = b.width / 2
    let h = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    h = (h + 360) % 360
    const s = Math.min(1, Math.hypot(dx, dy) / R) * 100
    setParam(k, { h: Math.round(h), s: Math.round(s) })
  }
  const a = ((v.h - 90) * Math.PI) / 180
  const r = v.s / 100
  return (
    <div className="flex flex-col items-center">
      <div
        ref={ref}
        className="relative aspect-square w-full cursor-crosshair touch-none rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(24,24,23,1) 0%, rgba(24,24,23,0) 72%), conic-gradient(#ff3b30, #ffd60a, #34c759, #32d2e6, #0a6cff, #8e44ff, #ff2d92, #ff3b30)' }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e) }}
        onPointerMove={(e) => { if (e.buttons) set(e) }}
        onPointerUp={commit}
        onDoubleClick={() => { setParam(k, { h: v.h, s: 0 }); commit() }}
      >
        <div className="absolute inset-[3px] rounded-full ring-1 ring-ink/60" />
        <div className="absolute top-1/2 left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper/40" />
        <div
          className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper bg-ink shadow"
          style={{ left: `${50 + Math.cos(a) * r * 50}%`, top: `${50 + Math.sin(a) * r * 50}%` }}
        />
      </div>
      <span className="mt-2 text-[11.5px] font-medium text-paper/80">{label}</span>
      <span className="font-mono text-[10px] text-mute">{v.s ? `${v.h}° · ${v.s}` : '—'}</span>
    </div>
  )
}
