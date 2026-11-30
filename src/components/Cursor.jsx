import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap } from '../lib/gsap'

// Curseur « bulle » (inspiré d'abatable) : un point lime qui suit la souris,
// et une étiquette qui apparaît sur les éléments [data-cursor="…"].
export default function Cursor() {
  const dot = useRef(null)
  const bubble = useRef(null)
  const [label, setLabel] = useState('')
  const { pathname } = useLocation()
  const enabled = pathname !== '/studio'

  useEffect(() => {
    if (!enabled || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    document.documentElement.classList.add('has-cursor')
    const xd = gsap.quickTo(dot.current, 'x', { duration: 0.18, ease: 'power3' })
    const yd = gsap.quickTo(dot.current, 'y', { duration: 0.18, ease: 'power3' })
    const xb = gsap.quickTo(bubble.current, 'x', { duration: 0.5, ease: 'power3' })
    const yb = gsap.quickTo(bubble.current, 'y', { duration: 0.5, ease: 'power3' })
    let current = null
    const move = (e) => {
      xd(e.clientX); yd(e.clientY); xb(e.clientX); yb(e.clientY)
      const t = e.target.closest?.('[data-cursor]')
      if (t !== current) {
        current = t
        const l = t?.getAttribute('data-cursor') || ''
        setLabel(l)
        gsap.to(bubble.current, { scale: l ? 1 : 0, opacity: l ? 1 : 0, duration: 0.45, ease: 'expo' })
        gsap.to(dot.current, { scale: l ? 0 : t === null && e.target.closest?.('a,button') ? 2.4 : 1, duration: 0.35 })
      } else if (!t) {
        gsap.to(dot.current, { scale: e.target.closest?.('a,button,[role=button],label') ? 2.4 : 1, duration: 0.35, overwrite: 'auto' })
      }
    }
    const leave = () => gsap.to([dot.current, bubble.current], { opacity: 0, duration: 0.3 })
    const enter = () => gsap.to(dot.current, { opacity: 1, duration: 0.3 })
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', leave)
    document.addEventListener('pointerenter', enter)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      document.removeEventListener('pointerenter', enter)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] hidden [@media(hover:hover)_and_(pointer:fine)]:block" aria-hidden>
      <div ref={dot} className="absolute top-0 left-0 -mt-[5px] -ml-[5px] size-[10px] rounded-full bg-lime mix-blend-difference" />
      <div ref={bubble} className="absolute top-0 left-0 origin-top-left scale-0 opacity-0">
        <div className="ml-3 mt-3 rounded-full rounded-tl-[4px] bg-lime px-3.5 py-2 text-[12px] font-bold whitespace-nowrap text-ink shadow-[0_8px_30px_rgba(210,255,0,.25)]">
          {label}
        </div>
      </div>
    </div>
  )
}
