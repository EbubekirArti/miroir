import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, ImagePlus } from 'lucide-react'
import { gsap, SplitText, useGSAP, reduced } from '../lib/gsap'
import { pickFile, openBlob } from '../lib/open'
import Lanyard from './Lanyard'

function useClock() {
  const [t, setT] = useState('')
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }))
    f()
    const i = setInterval(f, 15000)
    return () => clearInterval(i)
  }, [])
  return t
}

// Ajuste la taille de police pour que le mot occupe toute la largeur
function useFitText(ref, deps = []) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.fontSize = '100px'
      const w = el.scrollWidth
      const avail = el.parentElement.clientWidth
      el.style.fontSize = `${(100 * avail) / w}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

// Sur mobile : une carte fixe qu'on touche pour retirer l'effet miroir
function MobileCard() {
  const [m, setM] = useState(true)
  const ref = useRef(null)
  const flip = () => {
    gsap.fromTo(ref.current, { rotateY: 0 }, { rotateY: 180, duration: 0.8, ease: 'expo', onComplete: () => gsap.set(ref.current, { rotateY: 0 }) })
    setTimeout(() => setM((v) => !v), 250)
  }
  return (
    <div className="hero-fade absolute top-24 right-[var(--pad)] z-[5] w-[46vw] max-w-[220px] rotate-[5deg] [perspective:800px]">
      <button type="button" onClick={flip} className="block w-full rounded-[16px] bg-gradient-to-br from-white to-[#DCDCD6] p-2.5 pb-0 text-left text-ink shadow-[0_30px_60px_rgba(0,0,0,.55)]">
        <div ref={ref} className="relative aspect-[4/5] overflow-hidden rounded-[9px]" style={{ transformStyle: 'preserve-3d' }}>
          <div className="absolute inset-0" style={{ transform: m ? 'scaleX(-1)' : 'none' }}>
            <img src="/samples/villa.jpg" alt="" className="h-full w-full object-cover" style={{ objectPosition: '38% 50%' }} draggable={false} />
            <span className="absolute top-2 left-2 rounded bg-lime px-1 py-0.5 text-[12px] leading-none font-black text-ink uppercase">Bonjour</span>
          </div>
        </div>
        <span className="block py-2 font-mono text-[9px] font-bold tracking-[.14em] uppercase">{m ? 'Touchez · en miroir' : '✓ À l’endroit'}</span>
      </button>
    </div>
  )
}

export default function Hero({ ready }) {
  const root = useRef(null)
  const title = useRef(null)
  const navigate = useNavigate()
  const clock = useClock()
  const [wide, setWide] = useState(false)
  useFitText(title)

  useEffect(() => {
    const mq = matchMedia('(min-width: 860px)')
    const f = () => setWide(mq.matches)
    f()
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])

  useGSAP(() => {
    const letters = gsap.utils.toArray('.hero-ch')
    const split = new SplitText('.hero-intro', { type: 'lines', mask: 'lines' })
    if (!ready) {
      gsap.set(letters, { rotateY: -180, opacity: 0.12 })
      gsap.set(split.lines, { yPercent: 110 })
      gsap.set('.hero-fade', { opacity: 0, y: 18, filter: 'blur(4px)' })
      gsap.set('.hero-rule', { scaleX: 0 })
      return
    }
    if (reduced()) { gsap.set([letters, split.lines, '.hero-fade'], { clearProps: 'all' }); gsap.set('.hero-rule', { scaleX: 1 }); return }
    const tl = gsap.timeline({ delay: 0.1 })
    tl.to(letters, { rotateY: 0, opacity: 1, duration: 1.4, stagger: { each: 0.09, from: 'end' }, ease: 'expo' })
      .to('.hero-rule', { scaleX: 1, duration: 1.4, ease: 'expo' }, 0.2)
      .to(split.lines, { yPercent: 0, duration: 1.2, stagger: 0.08 }, 0.35)
      .to('.hero-fade', { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: 0.08 }, 0.55)
    return () => split.revert()
  }, { scope: root, dependencies: [ready] })

  // Parallaxe du titre au défilement
  useGSAP(() => {
    gsap.to('.hero-title-wrap', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
  }, { scope: root })

  const open = async () => {
    const f = await pickFile()
    if (f && (await openBlob(f, f.name))) navigate('/studio')
  }

  return (
    <section ref={root} id="top" className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden px-[var(--pad)] pt-32 pb-[var(--pad)]">
      {wide ? <Lanyard src="/samples/villa.jpg" active={ready} /> : <MobileCard />}
      <div className="pointer-events-none absolute inset-0 -z-0 opacity-[.35]" style={{ background: 'radial-gradient(70% 55% at 78% 30%, rgba(210,255,0,.09), transparent 70%), radial-gradient(50% 50% at 10% 80%, rgba(0,22,236,.12), transparent 70%)' }} />

      <div className="relative z-10 mb-[clamp(28px,4vw,64px)] grid items-end gap-[var(--pad)] md:grid-cols-[1.25fr_1fr]">
        <div>
          <p className="hero-intro max-w-[19ch] text-[clamp(26px,3.1vw,50px)] leading-[1.04] font-medium tracking-[-0.035em]">
            L’éditeur photo qui remet vos selfies <em className="serif-i text-lime">à l’endroit</em>. Et qui sait tout faire d’autre.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => navigate('/studio')} data-cursor="C’est parti"
              className="hero-fade group inline-flex items-center gap-2 rounded-2xl bg-lime px-5 py-3.5 text-[15px] font-bold text-ink transition-transform hover:scale-[1.03]">
              Ouvrir le studio <ArrowUpRight size={18} className="transition-transform duration-500 group-hover:rotate-45" />
            </button>
            <button type="button" onClick={open} data-cursor="Parcourir"
              className="hero-fade inline-flex items-center gap-2 rounded-2xl border border-line bg-ink/40 px-5 py-3.5 text-[15px] font-semibold backdrop-blur transition-colors hover:border-paper/40">
              <ImagePlus size={17} /> Choisir une photo
            </button>
            <span className="hero-fade hidden font-mono text-[11px] text-mute lg:inline">ou glissez-la n’importe où sur la page</span>
          </div>
        </div>
        <div className="grid gap-2 md:justify-self-end md:text-right">
          <span className="hero-fade label inline-flex items-center gap-2.5 md:justify-end"><i className="animate-pulse-dot size-2 rounded-full bg-lime" />Traitement 100 % local</span>
          <span className="hero-fade label">Paris — {clock}</span>
          <span className="hero-fade label">60+ réglages · 28 filtres · IA embarquée</span>
        </div>
      </div>

      <div className="hero-title-wrap relative z-[1]">
        <div className="hero-rule h-px origin-left bg-line" />
        <h1 className="pt-[0.1em] leading-[0.8]">
          <span ref={title} className="inline-block font-black tracking-[-0.055em] whitespace-nowrap uppercase [perspective:1200px]" style={{ fontSize: '18vw' }}>
            {'MIROIR'.split('').map((c, i) => (
              <span key={i} className="hero-ch inline-block" style={{ transformOrigin: '50% 60%' }}>
                <span className={`inline-block ${i === 5 ? '-scale-x-100' : ''}`}>{c}</span>
              </span>
            ))}
          </span>
        </h1>
      </div>
      <a href="#miroir" className="hero-fade absolute right-[var(--pad)] bottom-[calc(var(--pad)+1.2vw)] z-10 hidden font-mono text-[10.5px] tracking-[.2em] text-mute uppercase md:block" data-cursor="Défiler">
        ↓ Défiler pour explorer
      </a>
    </section>
  )
}
