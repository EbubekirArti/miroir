import { useEffect, useMemo, useState } from 'react'
import { useEditor } from '../../store/editor'
import { LOOKS, LOOK_CATS } from '../../engine/presets'
import { resolveParams } from '../../engine/params'
import { computeGeometry } from '../../engine/geometry'
import { Engine } from '../../engine/Engine'
import { downscale } from '../../engine/loader'
import { Slider, PanelHeader } from '../ui/controls'

// Vignettes rendues par une seconde instance du moteur, sur une version réduite de la photo
function useThumbs(image, params) {
  const [thumbs, setThumbs] = useState({})
  const base = useMemo(() => ({ ...params, look: null }), [params])
  const sig = useMemo(() => JSON.stringify(base), [base])
  useEffect(() => {
    if (!image) return
    let cancelled = false
    const t = setTimeout(async () => {
      let eng
      try { eng = new Engine(document.createElement('canvas'), { preserve: false }) } catch { return }
      try {
        const small = downscale(image.canvas, 260)
        eng.setImage(small)
        const g = computeGeometry(base, small.width, small.height)
        const s = Math.min(1, 150 / Math.max(g.outW, g.outH))
        const w = Math.max(1, Math.round(g.outW * s)), h = Math.max(1, Math.round(g.outH * s))
        const out = {}
        for (const look of [{ id: 'none' }, ...LOOKS]) {
          if (cancelled) break
          eng.setParams(resolveParams({ ...base, look: look.id === 'none' ? null : { id: look.id, amount: 100 } }))
          const c = eng.toCanvas(w, h)
          out[look.id] = c.toDataURL('image/jpeg', 0.82)
          if (Object.keys(out).length % 6 === 0) { setThumbs((o) => ({ ...o, ...out })); await new Promise((r) => setTimeout(r)) }
        }
        if (!cancelled) setThumbs({ ...out })
      } finally {
        eng.dispose()
      }
    }, 280)
    return () => { cancelled = true; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, sig])
  return thumbs
}

export default function FiltersPanel() {
  const image = useEditor((s) => s.image)
  const params = useEditor((s) => s.params)
  const look = params.look
  const apply = useEditor((s) => s.apply)
  const setParam = useEditor((s) => s.setParam)
  const commit = useEditor((s) => s.commit)
  const thumbs = useThumbs(image, params)

  const Tile = ({ id, name }) => {
    const active = (look?.id || 'none') === id
    return (
      <button type="button" onClick={() => apply({ look: id === 'none' || active ? null : { id, amount: look?.amount ?? 100 } })}
        className="group text-left">
        <div className={`relative aspect-[4/5] overflow-hidden rounded-xl border bg-ink-3 transition-all ${active ? 'border-lime ring-2 ring-lime/50' : 'border-line group-hover:border-paper/30'}`}>
          {thumbs[id] ? (
            <img src={thumbs[id]} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" draggable={false} />
          ) : (
            <div className="h-full w-full animate-pulse bg-gradient-to-br from-ink-3 to-ink-4" />
          )}
          {active && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-lime" />}
        </div>
        <div className={`mt-1 truncate text-[11px] font-medium ${active ? 'text-lime' : 'text-paper/70'}`}>{name}</div>
      </button>
    )
  }

  return (
    <div>
      <PanelHeader kicker="07 — Looks" title="Filtres" />
      {look && (
        <div className="sticky top-0 z-10 -mx-4 mb-2 border-b border-line bg-ink-2/95 px-4 pb-1 backdrop-blur">
          <Slider label={`Intensité · ${LOOKS.find((l) => l.id === look.id)?.name}`} value={look.amount} min={0} max={100} def={100}
            onChange={(v) => setParam('look', { ...look, amount: v })} onCommit={commit} unit="%" />
        </div>
      )}
      <div className="grid grid-cols-3 gap-2.5 pb-1">
        <Tile id="none" name="Original" />
      </div>
      {LOOK_CATS.map((cat) => (
        <div key={cat} className="mt-4">
          <div className="label mb-2">{cat}</div>
          <div className="grid grid-cols-3 gap-2.5">
            {LOOKS.filter((l) => l.cat === cat).map((l) => <Tile key={l.id} id={l.id} name={l.name} />)}
          </div>
        </div>
      ))}
    </div>
  )
}
