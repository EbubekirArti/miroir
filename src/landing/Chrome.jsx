import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { gsap, useGSAP, reduced } from '../lib/gsap'
import Logo from '../components/Logo'

// ——— Préchargement : compteur + mot en miroir qui se retourne
export function Preloader({ onDone }) {
  const root = useRef(null)
  const num = useRef(null)
  const [skip] = useState(() => {
    try { return sessionStorage.getItem('miroir-intro') === '1' || reduced() } catch { return false }
  })
  useGSAP(() => {
    if (skip) { onDone(); return }
    const o = { v: 0 }
    const tl = gsap.timeline({
      onComplete: () => { try { sessionStorage.setItem('miroir-intro', '1') } catch { /* */ } },
    })
    tl.to(o, { v: 100, duration: 1.7, ease: 'power2.inOut', onUpdate: () => { if (num.current) num.current.textContent = String(Math.round(o.v)).padStart(3, '0') } })
      .to('.pl-bar', { scaleX: 1, duration: 1.7, ease: 'power2.inOut' }, 0)
      .fromTo('.pl-ch', { opacity: 0.1 }, { opacity: 1, duration: 0.6, stagger: 0.12, ease: 'power1.out' }, 0.1)
      .to('.pl-word', { rotateY: 0, duration: 1.1, ease: 'expo' }, 1.15)
      .add(() => onDone(), 2.05)
      .to(root.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.15, ease: 'expo' }, 2.0)
      .set(root.current, { display: 'none' })
  }, { scope: root })
  if (skip) return null
  return (
    <div ref={root} className="fixed inset-0 z-[95] flex flex-col justify-between bg-ink p-[var(--pad)] text-paper" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
      <div className="flex justify-between">
        <span className="label">MIROIR® — Studio photo</span>
        <span className="label">Chargement</span>
      </div>
      <div className="grid place-items-center [perspective:1400px]">
        <div className="pl-word text-[clamp(64px,17vw,260px)] leading-none font-black tracking-[-0.055em] uppercase" style={{ transform: 'rotateY(180deg)' }}>
          {'MIROIR'.split('').map((c, i) => (
            <span key={i} className={`pl-ch inline-block ${i === 5 ? '-scale-x-100' : ''}`}>{c}</span>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-end justify-between">
          <span ref={num} className="font-mono text-[clamp(40px,6vw,88px)] leading-none font-bold tabular-nums">000</span>
          <span className="serif-i text-[clamp(18px,2vw,28px)] text-paper/60">remettre les choses à l’endroit…</span>
        </div>
        <div className="mt-4 h-[3px] w-full overflow-hidden bg-paper/10"><div className="pl-bar h-full origin-left scale-x-0 bg-lime" /></div>
      </div>
    </div>
  )
}

// ——— Navigation flottante (pilule floutée, façon mashoqapik)
export function Nav() {
  const navigate = useNavigate()
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = 0
    const f = () => {
      const y = window.scrollY
      setHidden(y > 300 && y > last)
      last = y
    }
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  const go = (id) => (e) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -40, duration: 1.6 })
    else el?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <>
      <Link to="/" className="fixed top-[25px] left-[var(--pad)] z-50 hidden text-[21px] mix-blend-difference sm:block" data-cursor="Accueil"><Logo /></Link>
      <header className={`fixed top-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-[18px] border border-line bg-[#0c0c0c]/70 p-2 backdrop-blur-xl transition-transform duration-700 ease-[var(--ease-expo)] ${hidden ? '-translate-y-[140%]' : ''}`}>
        <nav className="flex gap-0.5">
          {[['miroir', 'Le miroir'], ['outils', 'Outils'], ['avant-apres', 'Avant / après'], ['confidentialite', 'Confidentialité']].map(([id, l], i) => (
            <a key={id} href={`#${id}`} onClick={go(id)} className={`rounded-[11px] px-3.5 py-2 text-[14.5px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors hover:bg-paper/10 ${i > 1 ? 'hidden lg:block' : ''}`}>{l}</a>
          ))}
        </nav>
        <button type="button" onClick={() => navigate('/studio')} className="ml-1.5 inline-flex items-center gap-1.5 rounded-xl bg-lime px-4 py-2.5 text-[14.5px] font-bold whitespace-nowrap text-ink transition-transform hover:scale-[1.04]" data-cursor="Studio">
          Studio <ArrowUpRight size={16} />
        </button>
      </header>
    </>
  )
}
