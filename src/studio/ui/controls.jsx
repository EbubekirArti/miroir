import { useRef, useState } from 'react'
import { RotateCcw, ChevronDown } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { DEFAULTS, RANGES } from '../../engine/params'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const decimals = (step) => (String(step).split('.')[1] || '').length

export function Slider({ label, value, min, max, step = 1, def = 0, onChange, onCommit, format, track, unit = '', hint, disabled }) {
  const ref = useRef(null)
  const drag = useRef(false)
  const [edit, setEdit] = useState(false)
  const bipolar = min < 0 && max > 0
  const t = (value - min) / (max - min)
  const z = bipolar ? (0 - min) / (max - min) : 0
  const dec = decimals(step)
  const fromX = (cx) => {
    const r = ref.current.getBoundingClientRect()
    const k = clamp((cx - r.left) / r.width, 0, 1)
    let v = min + k * (max - min)
    v = Math.round(v / step) * step
    return +v.toFixed(dec)
  }
  const shown = format ? format(value) : `${bipolar && value > 0 ? '+' : ''}${(+value).toFixed(dec)}${unit}`
  const changed = Math.abs(value - def) > 1e-9

  return (
    <div className={`group py-[7px] ${disabled ? 'pointer-events-none opacity-40' : ''}`}>
      <div className="flex items-center justify-between gap-2 text-[12.5px] leading-none">
        <span className="truncate text-paper/80" title={hint}>{label}</span>
        {edit ? (
          <input
            autoFocus
            type="number"
            defaultValue={value}
            step={step}
            className="w-16 rounded bg-ink-4 px-1.5 py-0.5 text-right font-mono text-[11px] text-lime outline-none"
            onBlur={(e) => { setEdit(false); const v = clamp(+e.target.value || 0, min, max); onChange(v); onCommit?.() }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEdit(false) }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEdit(true)}
            onDoubleClick={() => { onChange(def); onCommit?.() }}
            className={`font-mono text-[11px] tabular-nums transition-colors ${changed ? 'text-lime' : 'text-mute'} hover:text-paper`}
            title="Cliquer pour saisir · double-clic pour réinitialiser"
          >
            {shown}
          </button>
        )}
      </div>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        className="relative mt-[7px] h-4 cursor-ew-resize touch-none select-none outline-none"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = true
          onChange(fromX(e.clientX))
        }}
        onPointerMove={(e) => { if (drag.current) onChange(fromX(e.clientX)) }}
        onPointerUp={() => { if (drag.current) { drag.current = false; onCommit?.() } }}
        onPointerCancel={() => { drag.current = false; onCommit?.() }}
        onDoubleClick={() => { onChange(def); onCommit?.() }}
        onKeyDown={(e) => {
          const k = e.shiftKey ? 10 : 1
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(clamp(+(value + step * k).toFixed(dec), min, max)) }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(clamp(+(value - step * k).toFixed(dec), min, max)) }
        }}
        onKeyUp={(e) => { if (e.key.startsWith('Arrow')) onCommit?.() }}
      >
        <div
          className={`absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full ${track ? 'h-[5px]' : 'h-[3px]'} ${track && !track.includes('gradient(') ? track : track ? '' : 'bg-paper/12'}`}
          style={track?.includes('gradient(') ? { background: track } : undefined}
        />
        {!track && (
          <div
            className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-lime"
            style={{ left: `${Math.min(t, z) * 100}%`, width: `${Math.abs(t - z) * 100}%` }}
          />
        )}
        {bipolar && <div className="absolute top-1/2 left-1/2 h-2 w-px -translate-x-1/2 -translate-y-1/2 bg-paper/30" />}
        <div
          className="absolute top-1/2 size-[13px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper shadow-[0_1px_6px_rgba(0,0,0,.5)] ring-[3px] ring-ink transition-transform group-hover:scale-110"
          style={{ left: `${t * 100}%` }}
        />
      </div>
    </div>
  )
}

// Curseur relié directement à un paramètre du store
export function P({ k, label, ...rest }) {
  const v = useEditor((s) => s.params[k])
  const setParam = useEditor((s) => s.setParam)
  const commit = useEditor((s) => s.commit)
  const r = RANGES[k] || [0, 100]
  return (
    <Slider label={label} value={v} min={rest.min ?? r[0]} max={rest.max ?? r[1]} def={DEFAULTS[k]}
      onChange={(x) => setParam(k, x)} onCommit={commit} {...rest} />
  )
}

export function Section({ title, children, keys, defaultOpen = true, right, badge }) {
  const [open, setOpen] = useState(defaultOpen)
  const params = useEditor((s) => s.params)
  const apply = useEditor((s) => s.apply)
  const dirty = keys?.some((k) => JSON.stringify(params[k]) !== JSON.stringify(DEFAULTS[k]))
  return (
    <section className="border-b border-line/70 last:border-0">
      <div className="flex items-center gap-2 py-3">
        <button type="button" onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-2 text-left">
          <ChevronDown size={14} className={`text-mute transition-transform duration-300 ${open ? '' : '-rotate-90'}`} />
          <span className="text-[13px] font-semibold tracking-tight">{title}</span>
          {dirty && <span className="size-1.5 rounded-full bg-lime" />}
          {badge}
        </button>
        {right}
        {keys && dirty && (
          <button
            type="button"
            title="Réinitialiser la section"
            onClick={() => { const patch = {}; keys.forEach((k) => (patch[k] = structuredClone(DEFAULTS[k]))); apply(patch) }}
            className="grid size-6 place-items-center rounded-md text-mute hover:bg-paper/10 hover:text-paper"
          >
            <RotateCcw size={13} />
          </button>
        )}
      </div>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease-expo)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="min-h-0 overflow-hidden"><div className="pb-3">{children}</div></div>
      </div>
    </section>
  )
}

export function Chips({ value, options, onChange, size = 'md', cols }) {
  return (
    <div className={`${cols ? 'grid gap-1.5' : 'flex flex-wrap gap-1.5'}`} style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`flex items-center justify-center gap-1.5 rounded-lg border font-medium transition-colors ${size === 'sm' ? 'px-2 py-1 text-[11.5px]' : 'px-2.5 py-1.5 text-[12px]'} ${active ? 'border-lime bg-lime text-ink' : 'border-line bg-ink-3 text-paper/80 hover:border-paper/30 hover:text-paper'}`}
          >
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-[12.5px] text-paper/80" title={hint}>
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${checked ? 'bg-lime' : 'bg-paper/15'}`}
      >
        <span className={`absolute top-0.5 left-0.5 size-4 rounded-full transition-transform duration-300 ${checked ? 'translate-x-4 bg-ink' : 'bg-paper'}`} />
      </button>
    </label>
  )
}

export const SWATCHES = ['#F4F4F1', '#0A0A0A', '#D2FF00', '#0016EC', '#FF5C29', '#FF2D92', '#32D2E6', '#FFD60A', '#34C759', '#8E44FF']

export function ColorRow({ value, onChange, swatches = SWATCHES, allowNone, label }) {
  return (
    <div className="py-1.5">
      {label && <div className="mb-2 text-[12.5px] text-paper/80">{label}</div>}
      <div className="flex flex-wrap items-center gap-1.5">
        {allowNone && (
          <button
            type="button"
            onClick={() => onChange(null)}
            title="Aucune"
            className={`relative size-6 overflow-hidden rounded-full border ${value == null ? 'border-lime ring-2 ring-lime/40' : 'border-line'}`}
          >
            <span className="absolute inset-0 m-auto h-px w-8 -rotate-45 bg-spark" />
          </button>
        )}
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            title={c}
            className={`size-6 rounded-full border transition-transform hover:scale-110 ${value?.toUpperCase() === c.toUpperCase() ? 'border-lime ring-2 ring-lime/50' : 'border-paper/15'}`}
            style={{ background: c }}
          />
        ))}
        <label className="relative grid size-6 cursor-pointer place-items-center overflow-hidden rounded-full border border-paper/20 bg-[conic-gradient(#ff3b30,#ffd60a,#34c759,#32d2e6,#0a6cff,#8e44ff,#ff3b30)]" title="Couleur personnalisée">
          <input type="color" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0" />
        </label>
      </div>
    </div>
  )
}

export function Btn({ children, onClick, variant = 'ghost', className = '', title, disabled, active, type = 'button' }) {
  const v = {
    lime: 'bg-lime text-ink hover:bg-[#e2ff4d]',
    paper: 'bg-paper text-ink hover:bg-white',
    ghost: `border ${active ? 'border-lime bg-lime/10 text-lime' : 'border-line bg-ink-3 text-paper/85 hover:border-paper/30 hover:text-paper'}`,
    dark: 'bg-ink-4 text-paper hover:bg-ink-3',
  }[variant]
  return (
    <button type={type} title={title} disabled={disabled} onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-all active:scale-[.98] disabled:opacity-40 ${v} ${className}`}>
      {children}
    </button>
  )
}

export function PanelHeader({ title, kicker, children }) {
  return (
    <div className="mb-1 flex items-end justify-between gap-3 pt-4 pb-2">
      <div>
        {kicker && <div className="label mb-1">{kicker}</div>}
        <h2 className="text-[22px] leading-none font-extrabold tracking-[-0.03em]">{title}</h2>
      </div>
      {children}
    </div>
  )
}

export function Note({ children }) {
  return <p className="my-2 rounded-xl border border-line bg-ink-3/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-paper/60">{children}</p>
}
