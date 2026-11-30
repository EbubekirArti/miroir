import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/gsap'

// Polaroid suspendu à une sangle (physique de Verlet) — clin d'œil au badge de mashoqapik.
// On peut le lancer, le tirer, et cliquer dessus pour retirer l'effet miroir.
const N = 18
const CARD_W = 232

export default function Lanyard({ src, active = true }) {
  const wrap = useRef(null)
  const path = useRef(null)
  const ring = useRef(null)
  const card = useRef(null)
  const photo = useRef(null)
  const [mirrored, setMirrored] = useState(true)
  const state = useRef({ drag: null, moved: 0 })

  useEffect(() => {
    const el = wrap.current
    let W = el.clientWidth, H = el.clientHeight
    const anchor = () => ({ x: W * 0.765, y: -12 })
    const len = () => Math.min(H * 0.36, 330)
    let seg = len() / (N - 1)
    const a0 = anchor()
    const pts = Array.from({ length: N }, (_, i) => {
      const x = a0.x + 140 + i * 9, y = a0.y - 40 + i * seg * 0.4
      return { x, y, px: x - 6, py: y }
    })
    let rot = 0, raf = 0, visible = true
    const onResize = () => { W = el.clientWidth; H = el.clientHeight; seg = len() / (N - 1) }
    window.addEventListener('resize', onResize)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop) })
    io.observe(el)

    function loop() {
      raf = 0
      if (!visible) return
      const a = anchor()
      const drag = state.current.drag
      pts[0].x = a.x; pts[0].y = a.y; pts[0].px = a.x; pts[0].py = a.y
      for (let i = 1; i < N; i++) {
        const p = pts[i]
        const vx = (p.x - p.px) * 0.982, vy = (p.y - p.py) * 0.982
        p.px = p.x; p.py = p.y
        p.x += vx; p.y += vy + 0.62
      }
      for (let k = 0; k < 16; k++) {
        if (drag) { pts[N - 1].x = drag.x; pts[N - 1].y = drag.y }
        for (let i = 0; i < N - 1; i++) {
          const p = pts[i], q = pts[i + 1]
          const dx = q.x - p.x, dy = q.y - p.y
          const d = Math.hypot(dx, dy) || 0.0001
          const diff = (d - seg) / d
          const pinQ = drag && i + 1 === N - 1
          if (i === 0) { q.x -= dx * diff; q.y -= dy * diff }
          else if (pinQ) { p.x += dx * diff; p.y += dy * diff }
          else { p.x += dx * diff * 0.5; p.y += dy * diff * 0.5; q.x -= dx * diff * 0.5; q.y -= dy * diff * 0.5 }
        }
      }
      const l = pts[N - 1], b = pts[N - 4]
      const target = (-Math.atan2(l.x - b.x, l.y - b.y) * 180) / Math.PI
      rot += (target - rot) * 0.25
      // sangle
      let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`
      for (let i = 1; i < N - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2
        d += ` Q${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`
      }
      d += ` L${l.x.toFixed(1)},${l.y.toFixed(1)}`
      path.current?.setAttribute('d', d)
      ring.current?.setAttribute('cx', l.x.toFixed(1))
      ring.current?.setAttribute('cy', l.y.toFixed(1))
      if (card.current) card.current.style.transform = `translate3d(${(l.x - CARD_W / 2).toFixed(1)}px, ${(l.y + 2).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const c = card.current
    const down = (e) => {
      e.preventDefault()
      c.setPointerCapture(e.pointerId)
      const r = el.getBoundingClientRect()
      const l = pts[N - 1]
      state.current.drag = { x: l.x, y: l.y, ox: e.clientX - r.left - l.x, oy: e.clientY - r.top - l.y }
      state.current.moved = 0
      state.current.start = [e.clientX, e.clientY]
      c.style.cursor = 'grabbing'
    }
    const move = (e) => {
      const dr = state.current.drag
      if (!dr) return
      const r = el.getBoundingClientRect()
      dr.x = e.clientX - r.left - dr.ox
      dr.y = e.clientY - r.top - dr.oy
      state.current.moved = Math.max(state.current.moved, Math.hypot(e.clientX - state.current.start[0], e.clientY - state.current.start[1]))
    }
    const up = () => {
      if (!state.current.drag) return
      state.current.drag = null
      c.style.cursor = ''
      if (state.current.moved < 5) flip()
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', onResize)
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', up)
    }
  }, [])

  const flip = () => {
    setMirrored((m) => {
      gsap.fromTo(photo.current, { rotateY: m ? 0 : 0 }, { rotateY: 180, duration: 0.9, ease: 'expo', onComplete: () => gsap.set(photo.current, { rotateY: 0 }) })
      return !m
    })
  }

  return (
    <div ref={wrap} className={`pointer-events-none absolute inset-0 z-[5] ${active ? '' : 'invisible'}`} aria-hidden>
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        <path id="strap" ref={path} fill="none" stroke="#F4F4F1" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
        <text dominantBaseline="central" className="fill-ink font-mono text-[8.5px] font-bold tracking-[.24em]">
          <textPath href="#strap" startOffset="16">MIROIR® · À L’ENDROIT · MIROIR® · À L’ENDROIT · MIROIR® · À L’ENDROIT · MIROIR® · À L’ENDROIT · MIROIR® · À L’ENDROIT</textPath>
        </text>
        <circle ref={ring} r="9" fill="none" stroke="#B9B9B4" strokeWidth="3.5" />
      </svg>
      <div ref={card} data-cursor={mirrored ? 'Cliquez · lancez-moi' : 'Encore !'}
        className="pointer-events-auto absolute top-0 left-0 origin-[50%_0] cursor-grab touch-none select-none will-change-transform"
        style={{ width: CARD_W }}>
        <div className="relative rounded-[18px] bg-gradient-to-br from-white to-[#DCDCD6] p-3 pb-0 text-ink shadow-[0_40px_80px_rgba(0,0,0,.55),inset_0_0_0_1px_rgba(255,255,255,.8)]">
          <i className="absolute -top-[16px] left-1/2 h-8 w-2.5 -translate-x-1/2 rounded-md bg-gradient-to-r from-[#8d8d8d] via-[#ececec] to-[#8d8d8d]" />
          <i className="absolute top-2.5 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-ink" />
          <div className="mt-4 flex items-baseline justify-between px-0.5">
            <b className="text-[17px] leading-none font-black tracking-[-0.04em] uppercase">Selfie</b>
            <span className="font-mono text-[9px] font-bold tracking-[.14em] uppercase">N° 001</span>
          </div>
          <div className="mt-2.5 [perspective:800px]">
            <div ref={photo} className="relative aspect-[4/5] overflow-hidden rounded-[10px] bg-ink" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-0" style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}>
                <img src={src} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: '38% 50%' }} />
                <span className="absolute top-3 left-3 rounded-md bg-lime px-1.5 py-0.5 text-[15px] leading-none font-black tracking-[-0.03em] text-ink uppercase">Bonjour</span>
                <span className="absolute bottom-3 left-3 font-mono text-[9px] font-bold tracking-[.18em] text-white/90 uppercase">Paris 11ᵉ →</span>
              </div>
            </div>
          </div>
          <div className="flex items-end justify-between px-0.5 pt-2.5 pb-3">
            <span className="text-[9.5px] leading-[1.25] font-bold tracking-[.12em] uppercase">
              {mirrored ? <>Image<br />en miroir</> : <>À l’endroit<br />✓ corrigée</>}
            </span>
            <i className="h-6 w-16" style={{ background: 'repeating-linear-gradient(90deg,#0a0a0a 0 2px,transparent 2px 4px,#0a0a0a 4px 5px,transparent 5px 9px)' }} />
          </div>
        </div>
      </div>
    </div>
  )
}
