import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { renderVariants } from './renders'

const LOOKS = [
  { key: 'cine', label: 'Teal & Orange', params: { look: { id: 'cine', amount: 100 }, clarity: 20, vibrance: 15 } },
  { key: 'portra', label: 'Portra', params: { look: { id: 'portra', amount: 100 }, shadows: 20 } },
  { key: 'noir', label: 'Noir', params: { look: { id: 'noir', amount: 100 } } },
  { key: 'dore', label: 'Heure dorée', params: { look: { id: 'dore', amount: 100 }, clarity: 15 } },
  { key: 'tilt', label: 'Miniature', params: { tilt: 100, tiltPos: 58, tiltWidth: 18, saturation: 30, contrast: 15 } },
  { key: 'paint', label: 'Peinture', params: { look: { id: 'paint', amount: 100 } } },
]

export default function BeforeAfter() {
  const root = useRef(null)
  const frame = useRef(null)
  const [renders, setRenders] = useState({})
  const [look, setLook] = useState('cine')
  const [pos, setPos] = useState(0.5)
  const posObj = useRef({ v: 1 })

  useEffect(() => {
    let alive = true
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const out = await renderVariants('/samples/jardins.jpg', LOOKS.map((l) => ({ key: l.key, params: l.params })), { maxDim: 1600, quality: 0.88 })
      if (alive) setRenders(out)
    }, { rootMargin: '900px' })
    io.observe(root.current)
    return () => { alive = false; io.disconnect() }
  }, [])

  useGSAP(() => {
    gsap.from('.ba-head > *', { yPercent: 100, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 75%' } })
    gsap.fromTo(posObj.current, { v: 0.98 }, {
      v: 0.5, duration: 1.8, ease: 'expo', onUpdate: () => setPos(posObj.current.v),
      scrollTrigger: { trigger: frame.current, start: 'top 70%' },
    })
  }, { scope: root })

  const setFromEvent = (e) => {
    const r = frame.current.getBoundingClientRect()
    setPos(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)))
  }

  return (
    <section id="avant-apres" ref={root} className="relative px-[var(--pad)] pb-[clamp(80px,12vw,180px)]">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <h2 className="ba-head overflow-hidden text-[clamp(40px,7.4vw,128px)] leading-[0.86] font-black tracking-[-0.055em] uppercase">
          <span className="block">Avant</span>
          <span className="block text-paper/25">/ après</span>
        </h2>
        <div className="flex max-w-[520px] flex-wrap gap-1.5 md:justify-end">
          {LOOKS.map((l) => (
            <button key={l.key} type="button" onClick={() => setLook(l.key)} data-cursor="Appliquer"
              className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors ${look === l.key ? 'border-lime bg-lime text-ink' : 'border-line text-paper/75 hover:border-paper/40 hover:text-paper'}`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={frame}
        className="relative aspect-[16/10] w-full cursor-ew-resize touch-none overflow-hidden rounded-[22px] border border-line bg-ink-2 select-none md:aspect-[16/8]"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setFromEvent(e) }}
        onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') setFromEvent(e) }}
        data-cursor="Glissez"
      >
        <img src="/samples/jardins.jpg" alt="Photo originale" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        {renders[look] ? (
          <img src={renders[look]} alt="Photo retouchée" className="absolute inset-0 h-full w-full object-cover" draggable={false}
            style={{ clipPath: `inset(0 0 0 ${pos * 100}%)` }} />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-ink/30 font-mono text-[12px] text-paper/70">Rendu en cours…</div>
        )}
        <div className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-lime" style={{ left: `${pos * 100}%` }}>
          <div className="absolute top-1/2 left-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-lime text-ink shadow-2xl">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6-6 6 6 6M15 6l6 6-6 6" /></svg>
          </div>
        </div>
        <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-ink/70 px-3 py-1.5 font-mono text-[11px] tracking-[.16em] uppercase backdrop-blur">Avant</span>
        <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-lime px-3 py-1.5 font-mono text-[11px] font-bold tracking-[.16em] text-ink uppercase">Après · {LOOKS.find((l) => l.key === look).label}</span>
      </div>
      <p className="mt-4 font-mono text-[11px] text-mute">Rendu en direct dans votre navigateur par le moteur WebGL2 de MIROIR — exactement celui du studio.</p>
    </section>
  )
}
