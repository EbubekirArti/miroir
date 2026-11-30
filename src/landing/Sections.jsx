import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Plus, Cpu, ShieldCheck, MapPinOff, CloudOff } from 'lucide-react'
import { gsap, useGSAP } from '../lib/gsap'
import { pickFile, openBlob } from '../lib/open'
import Logo from '../components/Logo'

// ——— Bandeau défilant d'outils (façon mashoqapik)
const WORDS = ['Retirer le miroir', 'Redresser', 'Perspective', 'Courbes', 'Mélangeur TSL', 'Étalonnage', 'Grain argentique', 'Effet miniature', 'Détourage IA', 'Portrait flou', 'Texte néon', 'Stickers', 'Floutage', 'Kaléidoscope', 'Export AVIF']
export function Marquee() {
  const row = [...WORDS, ...WORDS]
  return (
    <div className="relative overflow-hidden border-y border-line py-6 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="animate-marquee flex w-max items-center gap-8 [--dur:60s] hover:[animation-play-state:paused]">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-8 text-[clamp(22px,2.6vw,38px)] font-extrabold tracking-[-0.035em] whitespace-nowrap uppercase">
            {i % 3 === 1 ? <em className="serif-i font-normal normal-case text-lime">{w}</em> : w}
            <span className="text-[0.6em] text-lime">✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}

// ——— Chiffres
const STATS = [
  { v: 64, s: '+', l: 'réglages', d: 'de la balance des blancs au kaléidoscope' },
  { v: 28, s: '', l: 'filtres', d: 'pellicules, ciné, N&B, rétro, créatif' },
  { v: 0, s: ' octet', l: 'envoyé', d: 'tout est calculé sur votre appareil' },
  { v: 120, s: '', l: 'annulations', d: 'pour tout essayer sans peur' },
]
export function Stats() {
  const root = useRef(null)
  useGSAP(() => {
    gsap.utils.toArray('.stat-n').forEach((el) => {
      const end = +el.dataset.v
      const o = { v: 0 }
      gsap.to(o, { v: end, duration: 2, ease: 'expo', scrollTrigger: { trigger: el, start: 'top 85%' }, onUpdate: () => { el.textContent = Math.round(o.v) } })
    })
    gsap.from('.stat', { y: 60, opacity: 0, duration: 1.2, stagger: 0.1, scrollTrigger: { trigger: root.current, start: 'top 80%' } })
  }, { scope: root })
  return (
    <section ref={root} className="grid border-y border-line sm:grid-cols-2 lg:grid-cols-4">
      {STATS.map((s, i) => (
        <div key={s.l} className={`stat border-line px-[var(--pad)] py-[clamp(36px,5vw,72px)] ${i ? 'border-t sm:border-t-0 sm:border-l' : ''} ${i === 2 ? 'sm:border-l-0 sm:border-t lg:border-t-0 lg:border-l' : ''} ${i === 3 ? 'sm:border-t lg:border-t-0' : ''}`}>
          <div className="flex items-baseline gap-1 text-[clamp(56px,7vw,112px)] leading-none font-black tracking-[-0.06em]">
            <span className="stat-n tabular-nums" data-v={s.v}>0</span>
            <span className="text-[0.4em] tracking-[-0.03em] text-lime">{s.s}</span>
          </div>
          <div className="mt-3 text-[18px] font-bold tracking-[-0.02em]">{s.l}</div>
          <div className="mt-1 text-[14px] text-paper/50">{s.d}</div>
        </div>
      ))}
    </section>
  )
}

// ——— Confidentialité
export function Privacy() {
  const root = useRef(null)
  useGSAP(() => {
    gsap.from('.pv-head > *', { yPercent: 100, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 75%' } })
    gsap.from('.pv-item', { y: 50, opacity: 0, duration: 1.1, stagger: 0.1, scrollTrigger: { trigger: '.pv-grid', start: 'top 85%' } })
    gsap.fromTo('.pv-flow', { strokeDashoffset: 300 }, { strokeDashoffset: 0, duration: 2, ease: 'expo', scrollTrigger: { trigger: '.pv-svg', start: 'top 80%' } })
  }, { scope: root })
  const items = [
    { i: <Cpu size={20} />, t: 'Calcul sur votre GPU', d: 'Le moteur WebGL2 applique chaque réglage directement sur votre carte graphique. Aucun serveur ne voit vos pixels.' },
    { i: <CloudOff size={20} />, t: 'Aucun envoi, aucun compte', d: 'Pas d’inscription, pas de stockage en ligne. Fermez l’onglet : il ne reste rien.' },
    { i: <ShieldCheck size={20} />, t: 'IA embarquée', d: 'Le détourage utilise un réseau de neurones téléchargé une fois puis exécuté localement.' },
    { i: <MapPinOff size={20} />, t: 'Métadonnées effacées', d: 'L’export n’écrit ni GPS, ni modèle d’appareil, ni date. Votre adresse ne voyage pas avec votre photo.' },
  ]
  return (
    <section id="confidentialite" ref={root} className="relative px-[var(--pad)] py-[clamp(80px,12vw,180px)]">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <span className="label inline-flex items-center gap-2"><i className="size-2 rounded-full bg-spark" />Confidentialité</span>
          <h2 className="pv-head mt-5 overflow-hidden text-[clamp(40px,6.2vw,104px)] leading-[0.88] font-black tracking-[-0.055em] uppercase">
            <span className="block">Vos photos</span>
            <span className="block">restent <em className="serif-i font-normal tracking-[-0.02em] normal-case text-spark">chez vous</em>.</span>
          </h2>
        </div>
        <svg viewBox="0 0 420 220" className="pv-svg w-full max-w-[520px] justify-self-end">
          <rect x="10" y="40" width="250" height="160" rx="18" fill="none" stroke="rgba(244,244,241,.25)" strokeWidth="1.5" />
          <text x="26" y="64" className="fill-paper/50 font-mono text-[10px] tracking-[.15em]">VOTRE APPAREIL</text>
          {[['PHOTO', 30], ['GPU', 110], ['EXPORT', 190]].map(([l, x]) => (
            <g key={l}><rect x={x} y="100" width="58" height="58" rx="12" fill="#181817" stroke={l === 'GPU' ? '#D2FF00' : 'rgba(244,244,241,.3)'} /><text x={x + 29} y="133" textAnchor="middle" className={`font-mono text-[9px] font-bold ${l === 'GPU' ? 'fill-lime' : 'fill-paper'}`}>{l}</text></g>
          ))}
          <path className="pv-flow" d="M88 129 H110 M168 129 H190" stroke="#D2FF00" strokeWidth="2" strokeDasharray="300" />
          <g transform="translate(330 120)">
            <path d="M-38 10a22 22 0 0 1 6-42 30 30 0 0 1 56 6 18 18 0 0 1 8 36z" fill="none" stroke="rgba(244,244,241,.3)" strokeWidth="1.5" />
            <path d="M-34 -36 L34 28" stroke="#FF5C29" strokeWidth="3" strokeLinecap="round" />
            <text y="52" textAnchor="middle" className="fill-paper/50 font-mono text-[10px] tracking-[.15em]">CLOUD</text>
          </g>
          <path d="M262 129 H290" stroke="rgba(244,244,241,.2)" strokeDasharray="3 5" />
        </svg>
      </div>
      <div className="pv-grid mt-[clamp(40px,6vw,90px)] grid gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => (
          <div key={it.t} className="pv-item bg-ink p-6 lg:p-7">
            <div className="grid size-11 place-items-center rounded-xl bg-ink-3 text-lime">{it.i}</div>
            <h3 className="mt-6 text-[19px] font-bold tracking-[-0.025em]">{it.t}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-paper/55">{it.d}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

// ——— FAQ
const FAQ = [
  ['Pourquoi mes selfies sont-ils inversés ?', 'La caméra avant affiche un reflet, comme un miroir, pour que vos gestes paraissent naturels. Selon le téléphone et ses réglages, la photo enregistrée garde ou non ce reflet. Résultat : texte à l’envers, raie de cheveux du mauvais côté. MIROIR la retourne horizontalement, sans perte de qualité.'],
  ['Mes photos sont-elles envoyées quelque part ?', 'Non. Tout le traitement se fait dans votre navigateur, sur votre appareil. Seul le modèle d’IA de détourage est téléchargé (une fois) si vous utilisez cette fonction — votre photo, elle, ne part jamais.'],
  ['Quels formats puis-je ouvrir et exporter ?', 'Ouverture : JPEG, PNG, WebP, AVIF, GIF, BMP, et HEIC dans Safari. Export : JPEG, PNG, WebP et AVIF quand votre navigateur le permet, de 25 % à 200 % de la taille.'],
  ['Est-ce que ça marche sur téléphone ?', 'Oui. Le studio s’adapte au mobile : panneau en bas, pincement pour zoomer, prise de selfie directement depuis la caméra.'],
  ['Puis-je revenir en arrière ?', 'Toujours. Ctrl+Z annule (jusqu’à 120 étapes), maintenez « \\ » pour voir l’original, ou activez la vue avant/après avec un curseur.'],
  ['C’est gratuit ?', 'Oui, sans compte, sans filigrane, sans limite.'],
]
export function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section id="faq" className="grid gap-10 px-[var(--pad)] pb-[clamp(80px,12vw,180px)] lg:grid-cols-[1fr_1.4fr]">
      <div>
        <span className="label">Questions</span>
        <h2 className="mt-5 text-[clamp(36px,4.6vw,72px)] leading-[0.9] font-black tracking-[-0.05em] uppercase">On vous <em className="serif-i font-normal normal-case text-lime">répond</em>.</h2>
      </div>
      <div className="border-t border-line">
        {FAQ.map(([q, a], i) => (
          <div key={q} className="border-b border-line">
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-6 py-6 text-left" data-cursor={open === i ? 'Fermer' : 'Ouvrir'}>
              <span className="text-[clamp(17px,1.6vw,22px)] font-semibold tracking-[-0.02em]">{q}</span>
              <span className={`grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-500 ${open === i ? 'rotate-45 border-lime bg-lime text-ink' : 'border-line'}`}><Plus size={17} /></span>
            </button>
            <div className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-expo)] ${open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="min-h-0 overflow-hidden"><p className="max-w-[62ch] pb-6 text-[15.5px] leading-relaxed text-paper/60">{a}</p></div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ——— Appel à l'action (bleu électrique façon lusion)
export function Cta() {
  const navigate = useNavigate()
  const root = useRef(null)
  useGSAP(() => {
    gsap.from(root.current, { clipPath: 'inset(12% 6% 12% 6% round 40px)', duration: 1.6, ease: 'expo', scrollTrigger: { trigger: root.current, start: 'top 85%' } })
    gsap.from('.cta-line', { yPercent: 110, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 70%' } })
  }, { scope: root })
  const open = async () => { const f = await pickFile(); if (f && (await openBlob(f, f.name))) navigate('/studio') }
  return (
    <section className="px-[var(--pad)]">
      <div ref={root} className="relative overflow-hidden rounded-[28px] bg-electric px-[clamp(24px,5vw,80px)] py-[clamp(56px,9vw,140px)] text-mist">
        <div className="pointer-events-none absolute -top-1/3 -right-1/4 size-[70vw] rounded-full opacity-40 blur-3xl" style={{ background: 'radial-gradient(circle, #5a6bff, transparent 60%)' }} />
        <p className="label !text-mist/70">Prêt ?</p>
        <h2 className="relative mt-6 text-[clamp(44px,8.4vw,150px)] leading-[0.86] font-black tracking-[-0.055em] uppercase">
          <span className="block overflow-hidden"><span className="cta-line block">Remettez</span></span>
          <span className="block overflow-hidden"><span className="cta-line block">votre photo</span></span>
          <span className="block overflow-hidden"><span className="cta-line block"><em className="serif-i font-normal tracking-[-0.02em] normal-case">à l’endroit</em>.</span></span>
        </h2>
        <div className="relative mt-12 flex flex-wrap gap-3">
          <button type="button" onClick={() => navigate('/studio')} data-cursor="Let’s go"
            className="group inline-flex items-center gap-2.5 rounded-2xl bg-mist px-6 py-4 text-[16px] font-bold text-electric transition-transform hover:scale-[1.03]">
            Ouvrir le studio <ArrowUpRight size={19} className="transition-transform duration-500 group-hover:rotate-45" />
          </button>
          <button type="button" onClick={open} data-cursor="Parcourir" className="rounded-2xl border border-mist/40 px-6 py-4 text-[16px] font-semibold transition-colors hover:bg-mist/10">
            Choisir une photo
          </button>
        </div>
      </div>
    </section>
  )
}

// ——— Pied de page avec mot géant
export function Footer() {
  const go = (id) => (e) => { e.preventDefault(); const el = document.getElementById(id); window.__lenis ? window.__lenis.scrollTo(el, { offset: -40 }) : el?.scrollIntoView({ behavior: 'smooth' }) }
  return (
    <footer className="relative mt-[clamp(80px,10vw,160px)] overflow-hidden border-t border-line px-[var(--pad)] pt-14">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="text-[26px]" />
          <p className="mt-3 max-w-[30ch] text-[14px] text-paper/55">L’éditeur photo qui remet tout à l’endroit. Fait à Paris, tourne partout.</p>
        </div>
        <div>
          <p className="label mb-4">Explorer</p>
          <ul className="grid gap-2 text-[15px]">
            {[['miroir', 'Le miroir'], ['outils', 'Outils'], ['avant-apres', 'Avant / après'], ['confidentialite', 'Confidentialité'], ['faq', 'FAQ']].map(([id, l]) => (
              <li key={id}><a href={`#${id}`} onClick={go(id)} className="text-paper/75 transition-colors hover:text-lime">{l}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label mb-4">Studio</p>
          <ul className="grid gap-2 text-[15px] text-paper/75">
            <li><a href="/studio" className="hover:text-lime">Ouvrir le studio</a></li>
            <li>Raccourci miroir : <kbd className="font-mono text-lime">H</kbd></li>
            <li>Aide : <kbd className="font-mono text-lime">?</kbd></li>
          </ul>
        </div>
        <div>
          <p className="label mb-4">Crédits</p>
          <p className="text-[14px] leading-relaxed text-paper/55">Conception & développement : Ebubekir ARTI. React, Tailwind, GSAP, Lenis, WebGL2. Détourage : @imgly/background-removal. Photos d’exemple : STRATE®.</p>
        </div>
      </div>
      <div className="mt-14 flex flex-wrap justify-between gap-3 border-t border-line py-5 font-mono text-[11px] text-mute">
        <span>© {new Date().getFullYear()} Ebubekir ARTI — Tous droits réservés</span>
        <span>Aucun cookie · Aucun traceur · Aucune photo stockée</span>
      </div>
      <div className="pointer-events-none -mb-[4vw] text-center leading-[0.75] whitespace-nowrap select-none">
        <span className="inline-block text-[29vw] font-black tracking-[-0.06em] text-transparent uppercase">
          <span className="bg-gradient-to-b from-paper/[.16] to-transparent bg-clip-text">MIROI</span>
          <span className="inline-block -scale-x-100 bg-gradient-to-b from-paper/[.16] to-transparent bg-clip-text">R</span>
        </span>
      </div>
    </footer>
  )
}
