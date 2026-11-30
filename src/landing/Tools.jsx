import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, ScrollTrigger, reduced } from '../lib/gsap'
import { renderVariants } from './renders'

const CURSORS = ['Miroir', 'Expo', 'Teinte', 'Courbes', 'Étalo', 'Filtres', 'Grain', 'IA', 'Texte', 'Flou', 'Export', 'Ctrl+Z']

function useRenders() {
  const [r, setR] = useState({})
  useEffect(() => {
    let alive = true
    const go = async () => {
      const a = await renderVariants('/samples/jardins.jpg', [
        { key: 'light', params: { exposure: 0.35, shadows: 70, highlights: -45, contrast: 22, clarity: 25, vibrance: 25 } },
        { key: 'fx', params: { halftone: 88, saturation: 45, contrast: 25 } },
      ], { maxDim: 720 })
      if (alive) setR((o) => ({ ...o, ...a }))
      const s = await renderVariants('/samples/salon.jpg', [
        { key: 'color', params: { temperature: 28, vibrance: 45, hslS: [20, 35, 25, 0, 0, 30, 0, 0], gradeSh: { h: 190, s: 35 }, gradeHi: { h: 35, s: 25 }, contrast: 15 } },
      ], { maxDim: 720 })
      if (alive) setR((o) => ({ ...o, ...s }))
      const b = await renderVariants('/samples/villa.jpg', [
        { key: 'f1', params: { look: { id: 'portra', amount: 100 } } },
        { key: 'f2', params: { look: { id: 'noir', amount: 100 } } },
        { key: 'f3', params: { look: { id: 'lime', amount: 100 } } },
        { key: 'f4', params: { look: { id: 'neon', amount: 100 } } },
        { key: 'f5', params: { look: { id: 'seventies', amount: 100 } } },
      ], { maxDim: 520 })
      if (alive) setR((o) => ({ ...o, ...b }))
      const c = await renderVariants('/samples/piscine.jpg', [
        { key: 'text', params: { look: { id: 'dore', amount: 80 } }, overlays: [
          { id: 't', type: 'text', x: 0.5, y: 0.46, rot: -6, size: 0.2, text: 'ÉTÉ 26', font: 'Anton', weight: 400, upper: true, align: 'center', spacing: 0.01, lineHeight: 1, color: '#D2FF00', stroke: 0, shadow: 0.6, glow: 0, bg: null, opacity: 1 },
          { id: 'e', type: 'emoji', x: 0.8, y: 0.25, rot: 12, size: 0.16, char: '☀️', opacity: 1 },
        ] },
        { key: 'redact', params: {}, overlays: [{ id: 'r', type: 'redact', x: 0.5, y: 0.5, w: 0.42, h: 0.5, mode: 'pixel', shape: 'ellipse', strength: 0.7 }] },
      ], { maxDim: 640 })
      if (alive) setR((o) => ({ ...o, ...c }))
    }
    const t = setTimeout(go, 400)
    return () => { alive = false; clearTimeout(t) }
  }, [])
  return r
}

const Img = ({ src, className = '', style }) =>
  src ? <img src={src} alt="" draggable={false} className={`h-full w-full object-cover ${className}`} style={style} /> : <div className="h-full w-full animate-pulse bg-ink-3" />

function Card({ n, t, d, className = '', children, cursor }) {
return (
  <article className={`tool-card group relative flex flex-col overflow-hidden rounded-[22px] border border-line bg-ink-2 ${className}`} data-cursor={cursor}>
    <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
    <div className="relative border-t border-line p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[20px] leading-tight font-bold tracking-[-0.03em]">{t}</h3>
        <span className="font-mono text-[11px] text-mute">{n}</span>
      </div>
      <p className="mt-1.5 text-[13.5px] leading-snug text-paper/55">{d}</p>
    </div>
  </article>
)
}

export default function Tools() {
  const root = useRef(null)
  const grid = useRef(null)
  const r = useRenders()

  useGSAP(() => {
    const cards = gsap.utils.toArray('.tool-card')
    gsap.from('.tools-head > *', { yPercent: 100, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 75%' } })
    if (reduced() || window.innerWidth < 900) {
      cards.forEach((c) => gsap.from(c, { opacity: 0, y: 40, duration: 1, scrollTrigger: { trigger: c, start: 'top 90%' } }))
      return
    }
    // Nuée de curseurs qui « construisent » chaque carte (hommage à mashoqapik)
    gsap.set(cards, { clipPath: 'inset(0% 100% 100% 0%)' })
    const curs = gsap.utils.toArray('.swarm-cur')
    const frames = gsap.utils.toArray('.swarm-frame')
    ScrollTrigger.create({
      trigger: grid.current, start: 'top 72%', once: true,
      onEnter: () => {
        const G = grid.current.getBoundingClientRect()
        cards.forEach((card, i) => {
          const cur = curs[i], fr = frames[i]
          const x = card.offsetLeft, y = card.offsetTop, w = card.offsetWidth, h = card.offsetHeight
          const side = i % 4
          const sx = side === 0 ? -120 : side === 1 ? G.width + 80 : gsap.utils.random(0, G.width)
          const sy = side < 2 ? gsap.utils.random(0, G.height) : side === 2 ? -120 : G.height + 80
          const tl = gsap.timeline({ delay: i * 0.11 + gsap.utils.random(0, 0.15) })
          tl.set(cur, { x: sx, y: sy, opacity: 1 })
            .to(cur, { x, y, duration: gsap.utils.random(0.55, 0.8), ease: 'snap' })
            .set(fr, { x, y, width: 0, height: 0, opacity: 1 })
            .to(cur, { x: x + w, y: y + h, duration: 0.42, ease: 'snap' })
            .to(fr, { width: w, height: h, duration: 0.42, ease: 'snap' }, '<')
            .to(card, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'expo' }, '-=0.05')
            .to(fr, { opacity: 0, duration: 0.5 }, '-=0.35')
            .to(cur, { x: x + w + gsap.utils.random(-60, 160), y: y + h + gsap.utils.random(40, 160), opacity: 0, duration: 0.9, ease: 'expo' }, '<')
        })
      },
    })
  }, { scope: root })

  return (
    <section id="outils" ref={root} className="relative px-[var(--pad)] py-[clamp(80px,12vw,180px)]">
      <div className="mb-[clamp(40px,6vw,90px)] grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <h2 className="tools-head overflow-hidden text-[clamp(40px,7.4vw,128px)] leading-[0.86] font-black tracking-[-0.055em] uppercase">
          <span className="block">Et tout</span>
          <span className="block">le <em className="serif-i font-normal tracking-[-0.02em] normal-case text-lime">reste</em>.</span>
        </h2>
        <p className="max-w-[360px] text-[16px] leading-snug text-paper/60 md:text-right">
          Un vrai laboratoire photo, propulsé par votre carte graphique. Chaque vignette ci-dessous est rendue en direct par le moteur de MIROIR.
        </p>
      </div>

      <div ref={grid} className="relative grid auto-rows-[minmax(340px,auto)] gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Card n="01" t="Miroir & géométrie" d="Retourner, pivoter, redresser au dixième de degré, corriger la perspective, recadrer en 12 formats." className="lg:col-span-2 lg:row-span-2" cursor="Survolez">
          <div className="absolute inset-0 [perspective:1200px]">
            <img src="/samples/villa.jpg" alt="" className="h-full w-full -scale-x-100 object-cover transition-transform duration-[1.2s] ease-[var(--ease-expo)] group-hover:scale-x-100" draggable={false} />
          </div>
          <div className="absolute inset-y-0 left-1/2 w-px bg-lime/70" />
          <div className="absolute top-4 left-4 flex gap-1.5">
            {['H', 'V', 'R', 'C'].map((k) => <kbd key={k} className="grid size-8 place-items-center rounded-lg bg-ink/75 font-mono text-[12px] font-bold text-lime backdrop-blur">{k}</kbd>)}
          </div>
          <span className="absolute right-4 bottom-4 rounded-full bg-lime px-3 py-1.5 font-mono text-[10.5px] font-bold tracking-[.14em] text-ink uppercase">Survolez → à l’endroit</span>
        </Card>
        <Card n="02" t="Lumière" d="Exposition, contraste, ombres et hautes lumières à masques locaux, blancs, noirs." cursor="Exposition">
          <img src="/samples/jardins.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
          <div className="absolute inset-0 [clip-path:inset(0_0_0_50%)] transition-[clip-path] duration-1000 ease-[var(--ease-expo)] group-hover:[clip-path:inset(0_0_0_8%)]"><Img src={r.light} /></div>
          <span className="absolute top-3 left-3 rounded-full bg-ink/70 px-2 py-0.5 font-mono text-[9.5px] tracking-[.14em] uppercase backdrop-blur">Avant</span>
          <span className="absolute top-3 right-3 rounded-full bg-lime px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-[.14em] text-ink uppercase">Après</span>
          <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-lime transition-[left] duration-1000 ease-[var(--ease-expo)] group-hover:left-[8%]" />
        </Card>
        <Card n="03" t="Couleur & TSL" d="Balance des blancs, vibrance et un mélangeur teinte · saturation · luminance sur 8 bandes." cursor="Teinte">
          <Img src={r.color} />
          <div className="absolute bottom-3 left-3 flex gap-1">
            {['#FF3B30', '#FF9500', '#FFD60A', '#34C759', '#32D2E6', '#0A6CFF', '#8E44FF', '#FF2D92'].map((c) => <i key={c} className="size-4 rounded-full ring-2 ring-ink/60" style={{ background: c }} />)}
          </div>
        </Card>
        <Card n="04" t="Courbes" d="RVB et par canal, spline monotone : jamais d’artefact." cursor="Courbes">
          <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full p-6">
            {[1, 2, 3].map((i) => <line key={i} x1={i * 50} y1="0" x2={i * 50} y2="140" stroke="rgba(244,244,241,.07)" />)}
            {[1, 2].map((i) => <line key={i} x1="0" y1={i * 46.6} x2="200" y2={i * 46.6} stroke="rgba(244,244,241,.07)" />)}
            <path d="M0 140 C 60 140, 50 70, 100 70 S 150 0, 200 0" fill="none" stroke="#5A9BFF" strokeWidth="1.5" opacity=".8" />
            <path d="M0 140 C 40 130, 70 90, 100 66 S 160 10, 200 4" fill="none" stroke="#4DE38A" strokeWidth="1.5" opacity=".8" />
            <path d="M0 136 C 50 132, 60 80, 100 72 S 170 6, 200 0" fill="none" stroke="#F4F4F1" strokeWidth="2.5" className="[stroke-dasharray:400] [stroke-dashoffset:400] transition-[stroke-dashoffset] duration-[1.6s] ease-[var(--ease-expo)] group-hover:[stroke-dashoffset:0]" />
            <path d="M0 136 C 50 132, 60 80, 100 72 S 170 6, 200 0" fill="none" stroke="#F4F4F1" strokeWidth="2.5" opacity=".35" />
            {[[0, 136], [52, 118], [100, 72], [150, 26], [200, 0]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" fill="#0A0A0A" stroke="#D2FF00" strokeWidth="2" />)}
          </svg>
        </Card>
        <Card n="05" t="Étalonnage" d="Trois roues chromatiques : ombres, tons moyens, lumières. Le look ciné en 10 secondes." cursor="Étalonner">
          <div className="absolute inset-0 grid grid-cols-3 place-items-center gap-3 px-6">
            {[[195, 0.6], [30, 0.25], [38, 0.5]].map(([h, s], i) => (
              <div key={i} className="relative aspect-square w-full rounded-full transition-transform duration-700 group-hover:rotate-[24deg]" style={{ background: 'radial-gradient(circle, #111110 0%, rgba(17,17,16,0) 70%), conic-gradient(#ff3b30, #ffd60a, #34c759, #32d2e6, #0a6cff, #8e44ff, #ff2d92, #ff3b30)' }}>
                <i className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper bg-ink" style={{ left: `${50 + Math.cos(((h - 90) * Math.PI) / 180) * s * 50}%`, top: `${50 + Math.sin(((h - 90) * Math.PI) / 180) * s * 50}%` }} />
              </div>
            ))}
          </div>
        </Card>
        <Card n="06" t="28 filtres" d="Pellicule, ciné, noir & blanc, rétro, créatif — dosables de 0 à 100 %." className="lg:col-span-2" cursor="Filtres">
          <div className="absolute inset-0 grid grid-cols-5 gap-1.5 p-1.5">
            {['f1', 'f2', 'f3', 'f4', 'f5'].map((k, i) => (
              <div key={k} className="relative overflow-hidden rounded-[14px] transition-transform duration-700 ease-[var(--ease-expo)] group-hover:-translate-y-1.5" style={{ transitionDelay: `${i * 50}ms` }}>
                <Img src={r[k]} />
                <span className="absolute bottom-2 left-2 rounded-full bg-ink/70 px-2 py-0.5 font-mono text-[9.5px] text-paper/90 backdrop-blur">{['Portra', 'Noir', 'Lime', 'Néon', '1974'][i]}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card n="07" t="Effets" d="Grain, halo, miniature, glitch, VHS, peinture à l’huile, trame pop art, kaléidoscope…" cursor="Effets">
          <Img src={r.fx} className="transition-transform duration-[1.2s] group-hover:scale-110" />
        </Card>
        <Card n="08" t="Détourage IA" d="Le sujet isolé en quelques secondes par un réseau de neurones qui tourne sur votre appareil." cursor="IA">
          <div className="absolute inset-0 checker" />
          <img src="/samples/salon.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity duration-700 group-hover:opacity-25" draggable={false} />
          <div className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-lime/25 to-transparent [animation:scan_3.2s_ease-in-out_infinite]" />
          <span className="absolute top-4 left-4 rounded-full bg-ink/70 px-2.5 py-1 font-mono text-[10px] tracking-[.14em] text-lime uppercase backdrop-blur">● Analyse locale</span>
        </Card>
        <Card n="09" t="Texte & stickers" d="12 polices, contour, néon, ombre, émojis et formes — tout se glisse et pivote." cursor="Texte">
          <Img src={r.text} />
        </Card>
        <Card n="10" t="Floutage" d="Pixellisez un visage, une plaque ou une adresse avant de partager." cursor="Flouter">
          <Img src={r.redact} />
        </Card>
        <Card n="11" t="Export propre" d="JPEG, PNG, WebP, AVIF, jusqu’à 8K. Position GPS et EXIF supprimés." cursor="Exporter">
          <div className="absolute inset-0 flex flex-col justify-center gap-2 p-6">
            {[['JPEG', '2,4 Mo'], ['PNG', '8,1 Mo'], ['WebP', '1,1 Mo'], ['AVIF', '0,7 Mo']].map(([f, s], i) => (
              <div key={f} className="flex items-center justify-between rounded-xl border border-line bg-ink-3 px-3.5 py-2.5 transition-transform duration-500 group-hover:translate-x-2" style={{ transitionDelay: `${i * 60}ms` }}>
                <span className="font-mono text-[12px] font-bold">{f}</span><span className="font-mono text-[11px] text-mute">{s}</span>
              </div>
            ))}
            <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-spark"><span className="line-through">GPS 48.8566, 2.3522</span> supprimé</div>
          </div>
        </Card>
        <Card n="12" t="Historique & raccourcis" d="120 annulations, comparaison avant/après, recettes copiables d’une photo à l’autre." cursor="Ctrl+Z">
          <div className="absolute inset-0 grid grid-cols-3 content-center gap-2 p-6">
            {['Ctrl', 'Z', 'H', '\\', 'Y', 'A'].map((k, i) => (
              <kbd key={k} className={`grid h-14 place-items-center rounded-xl border-b-4 font-mono text-[15px] font-bold transition-transform duration-300 group-hover:translate-y-0.5 ${i === 2 ? 'border-[#93b300] bg-lime text-ink' : 'border-ink bg-ink-4 text-paper'}`}>{k}</kbd>
            ))}
          </div>
        </Card>

        {/* Calque de la nuée de curseurs */}
        <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block" aria-hidden>
          {CURSORS.map((n, i) => (
            <div key={'f' + i} className="swarm-frame absolute top-0 left-0 rounded-[22px] border-[1.5px] border-lime opacity-0" />
          ))}
          {CURSORS.map((n, i) => (
            <div key={n} className="swarm-cur absolute top-0 left-0 flex items-start opacity-0">
              <svg width="20" height="20" viewBox="0 0 20 20"><path d="M2 1.5 17 9l-6.6 1.9L8 17.5Z" fill={i % 2 ? '#D2FF00' : '#F4F4F1'} stroke="#0a0a0a" strokeWidth="1.2" strokeLinejoin="round" /></svg>
              <b className={`-ml-0.5 mt-4 rounded-md px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap ${i % 2 ? 'bg-lime text-ink' : 'bg-paper text-ink'}`}>{n}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
