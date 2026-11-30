import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Lenis from 'lenis'
import { ImagePlus } from 'lucide-react'
import { gsap, ScrollTrigger, reduced } from '../lib/gsap'
import { openBlob, firstImageFrom } from '../lib/open'
import { Preloader, Nav } from './Chrome'
import Hero from './Hero'
import MirrorScroll from './MirrorScroll'
import Tools from './Tools'
import BeforeAfter from './BeforeAfter'
import { Marquee, Stats, Privacy, Faq, Cta, Footer } from './Sections'

export default function Landing() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [drag, setDrag] = useState(false)

  useEffect(() => {
    document.title = 'MIROIR® — L’éditeur photo qui remet tout à l’endroit'
    if (reduced()) return
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
    window.__lenis = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t) => lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis.destroy(); window.__lenis = null }
  }, [])

  useEffect(() => {
    if (!ready) window.__lenis?.stop()
    else window.__lenis?.start()
    const t = setTimeout(() => ScrollTrigger.refresh(), 300)
    return () => clearTimeout(t)
  }, [ready])

  useEffect(() => {
    let depth = 0
    const enter = (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { depth++; setDrag(true) } }
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) setDrag(false) }
    const over = (e) => e.preventDefault()
    const drop = async (e) => {
      e.preventDefault(); depth = 0; setDrag(false)
      const f = firstImageFrom(e.dataTransfer)
      if (f && (await openBlob(f, f.name))) navigate('/studio')
    }
    const paste = async (e) => {
      const f = firstImageFrom(e.clipboardData)
      if (f && (await openBlob(f, f.name || 'collage.png'))) navigate('/studio')
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
      window.removeEventListener('paste', paste)
    }
  }, [navigate])

  return (
    <div className="relative bg-ink text-paper">
      <Preloader onDone={() => setReady(true)} />
      <Nav />
      <main>
        <Hero ready={ready} />
        <Marquee />
        <MirrorScroll />
        <Tools />
        <BeforeAfter />
        <Stats />
        <Privacy />
        <Faq />
        <Cta />
      </main>
      <Footer />
      {drag && (
        <div className="pointer-events-none fixed inset-0 z-[80] grid place-items-center bg-ink/85 backdrop-blur-sm">
          <div className="rounded-[32px] border-2 border-dashed border-lime px-16 py-14 text-center">
            <ImagePlus size={44} className="mx-auto text-lime" />
            <p className="mt-5 text-3xl font-black tracking-tight uppercase">Lâchez pour ouvrir</p>
            <p className="mt-2 font-mono text-xs text-mute">La photo s’ouvre dans le studio · rien n’est envoyé</p>
          </div>
        </div>
      )}
    </div>
  )
}
