import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import {
  FlipHorizontal2, Sun, Palette, Spline, Disc3, Aperture, Film, Sparkles, Wand2, Type, Smile, Brush, Info, Download,
  Undo2, Redo2, ZoomIn, ZoomOut, Maximize, Camera, ImagePlus, Keyboard, Columns2, Eye, X, ClipboardPaste, RotateCcw, ChevronDown, LoaderCircle,
} from 'lucide-react'
import { useEditor, useHist, studio } from '../store/editor'
import { countChanges } from '../engine/params'
import { openBlob, openSample, pickFile, firstImageFrom, SAMPLES } from '../lib/open'
import { quickExport } from '../lib/export'
import Logo from '../components/Logo'
import Viewport from './Viewport'
import TransformPanel from './panels/Transform'
import { LightPanel, ColorPanel, DetailPanel, runAuto } from './panels/Adjust'
import { CurvesPanel, GradingPanel } from './panels/Curves'
import EffectsPanel from './panels/Effects'
import FiltersPanel from './panels/Filters'
import { TextPanel, StickersPanel, DrawPanel } from './panels/Layers'
import InfoPanel from './panels/Info'
import ExportPanel from './panels/Export'

const AIPanel = lazy(() => import('./panels/AI'))

export const TOOLS = [
  { id: 'transform', label: 'Miroir', icon: FlipHorizontal2, C: TransformPanel },
  { id: 'light', label: 'Lumière', icon: Sun, C: LightPanel },
  { id: 'color', label: 'Couleur', icon: Palette, C: ColorPanel },
  { id: 'curves', label: 'Courbes', icon: Spline, C: CurvesPanel },
  { id: 'grading', label: 'Étalonnage', icon: Disc3, C: GradingPanel },
  { id: 'detail', label: 'Détails', icon: Aperture, C: DetailPanel },
  { id: 'filters', label: 'Filtres', icon: Film, C: FiltersPanel },
  { id: 'effects', label: 'Effets', icon: Sparkles, C: EffectsPanel },
  { id: 'ai', label: 'IA', icon: Wand2, C: AIPanel },
  { id: 'text', label: 'Texte', icon: Type, C: TextPanel },
  { id: 'stickers', label: 'Stickers', icon: Smile, C: StickersPanel },
  { id: 'draw', label: 'Dessin', icon: Brush, C: DrawPanel },
  { id: 'info', label: 'Infos', icon: Info, C: InfoPanel },
  { id: 'export', label: 'Export', icon: Download, C: ExportPanel },
]

export default function Studio() {
  const image = useEditor((s) => s.image)
  const [dragOver, setDragOver] = useState(false)
  const [camera, setCamera] = useState(false)
  const [help, setHelp] = useState(false)
  useShortcuts({ setHelp, setCamera })

  useEffect(() => {
    document.title = 'Studio — MIROIR®'
    const onPaste = (e) => {
      const f = firstImageFrom(e.clipboardData)
      if (f) { e.preventDefault(); openBlob(f, f.name || 'collage.png') }
    }
    let depth = 0
    const enter = (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { depth++; setDragOver(true) } }
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) setDragOver(false) }
    const over = (e) => e.preventDefault()
    const drop = (e) => {
      e.preventDefault(); depth = 0; setDragOver(false)
      const f = firstImageFrom(e.dataTransfer)
      if (f) openBlob(f, f.name)
    }
    window.addEventListener('paste', onPaste)
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    const warn = (e) => { if (useEditor.getState().past.length) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
      window.removeEventListener('beforeunload', warn)
    }
  }, [])

  return (
    <div className="flex h-[100svh] flex-col overflow-hidden bg-ink text-paper">
      <TopBar onCamera={() => setCamera(true)} onHelp={() => setHelp(true)} />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <ToolRail />
        <main className="relative order-1 min-h-0 flex-1 bg-[#0c0c0b] md:order-2">
          {image ? <><Viewport /><Hud /></> : <EmptyState onCamera={() => setCamera(true)} />}
        </main>
        {image && <SidePanel />}
      </div>
      <Toast />
      <Busy />
      {dragOver && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-ink/80 backdrop-blur-sm">
          <div className="rounded-[28px] border-2 border-dashed border-lime px-14 py-12 text-center">
            <ImagePlus size={40} className="mx-auto text-lime" />
            <p className="mt-4 text-2xl font-extrabold tracking-tight">Lâchez pour ouvrir</p>
          </div>
        </div>
      )}
      {camera && <CameraModal onClose={() => setCamera(false)} />}
      {help && <Shortcuts onClose={() => setHelp(false)} />}
    </div>
  )
}

// ——————————————————————————— Barre du haut
function TopBar({ onCamera, onHelp }) {
  const image = useEditor((s) => s.image)
  const past = useEditor((s) => s.past.length)
  const future = useEditor((s) => s.future.length)
  const params = useEditor((s) => s.params)
  const splitOn = useEditor((s) => s.splitOn)
  const view = useEditor((s) => s.view)
  const st = useEditor.getState()
  const n = countChanges(params)
  const open = async () => { const f = await pickFile(); if (f) openBlob(f, f.name) }

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-ink px-3 md:px-4">
      <Link to="/" className="mr-1 text-[19px] text-paper transition-colors hover:text-lime" title="Accueil"><Logo /></Link>
      {image && (
        <div className="hidden min-w-0 items-center gap-2 border-l border-line pl-3 lg:flex">
          <span className="max-w-[180px] truncate text-[12.5px] text-paper/80">{image.fileName}</span>
          <span className="font-mono text-[11px] text-mute">{image.width}×{image.height}</span>
          {n > 0 && <span className="rounded-full bg-lime/15 px-2 py-0.5 font-mono text-[10.5px] text-lime">{n} réglage{n > 1 ? 's' : ''}</span>}
        </div>
      )}
      <div className="flex-1" />
      {image && (
        <div className="flex items-center gap-1">
          <IconBtn title="Annuler (Ctrl+Z)" onClick={st.undo} disabled={!past}><Undo2 size={17} /></IconBtn>
          <IconBtn title="Rétablir (Ctrl+Maj+Z)" onClick={st.redo} disabled={!future}><Redo2 size={17} /></IconBtn>
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
          <IconBtn title="Maintenir pour voir l’original (\\)" className="hidden sm:grid"
            onPointerDown={() => useEditor.setState({ holdCompare: true })} onPointerUp={() => useEditor.setState({ holdCompare: false })} onPointerLeave={() => useEditor.setState({ holdCompare: false })}>
            <Eye size={17} />
          </IconBtn>
          <IconBtn title="Avant / après (Y)" active={splitOn} onClick={() => useEditor.setState({ splitOn: !splitOn })}><Columns2 size={17} /></IconBtn>
          <span className="mx-1 hidden h-5 w-px bg-line md:block" />
          <div className="hidden items-center md:flex">
            <IconBtn title="Dézoomer (−)" onClick={() => studio.zoomAt?.(1 / 1.25)}><ZoomOut size={16} /></IconBtn>
            <button type="button" onClick={() => st.setView({ zoom: 'fit', x: 0, y: 0 })} className="w-14 text-center font-mono text-[11px] text-paper/70 hover:text-paper" title="Ajuster (0)">
              {view.zoom === 'fit' ? 'Ajusté' : `${Math.round(view.zoom * 100)}%`}
            </button>
            <IconBtn title="Zoomer (+)" onClick={() => studio.zoomAt?.(1.25)}><ZoomIn size={16} /></IconBtn>
            <IconBtn title="Ajuster à l’écran (0)" onClick={() => st.setView({ zoom: 'fit', x: 0, y: 0 })}><Maximize size={15} /></IconBtn>
          </div>
          <span className="mx-1 hidden h-5 w-px bg-line md:block" />
        </div>
      )}
      <IconBtn title="Ouvrir une photo (O)" onClick={open}><ImagePlus size={17} /></IconBtn>
      <IconBtn title="Prendre un selfie" onClick={onCamera} className="hidden sm:grid"><Camera size={17} /></IconBtn>
      <IconBtn title="Raccourcis (?)" onClick={onHelp} className="hidden md:grid"><Keyboard size={17} /></IconBtn>
      {image && (
        <button type="button" onClick={() => st.setPanel('export')}
          className="ml-1 inline-flex items-center gap-2 rounded-xl bg-lime px-3.5 py-2 text-[13px] font-bold text-ink transition-transform hover:bg-[#e2ff4d] active:scale-95">
          <Download size={15} /> <span className="hidden sm:inline">Exporter</span>
        </button>
      )}
    </header>
  )
}

function IconBtn({ children, active, className = '', ...rest }) {
  return (
    <button type="button" {...rest}
      className={`grid size-9 place-items-center rounded-xl transition-colors disabled:opacity-30 ${active ? 'bg-lime/15 text-lime' : 'text-paper/75 hover:bg-paper/[.07] hover:text-paper'} ${className}`}>
      {children}
    </button>
  )
}

// ——————————————————————————— Rail d'outils
function ToolRail() {
  const panel = useEditor((s) => s.panel)
  const image = useEditor((s) => s.image)
  const sheetOpen = useEditor((s) => s.sheetOpen)
  return (
    <nav className="no-scrollbar order-3 flex shrink-0 gap-0.5 overflow-x-auto border-t border-line bg-ink px-1.5 py-1.5 md:order-1 md:w-[76px] md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-t-0 md:border-r md:px-2 md:py-3">
      {TOOLS.map((t) => {
        const active = panel === t.id && image
        return (
          <button key={t.id} type="button" disabled={!image}
            onClick={() => (active && window.innerWidth < 768 ? useEditor.setState({ sheetOpen: !sheetOpen }) : useEditor.getState().setPanel(t.id))}
            className={`group relative flex min-w-[58px] flex-col items-center gap-1 rounded-xl px-1 py-2 transition-colors disabled:opacity-30 ${active ? 'bg-paper/[.08] text-lime' : 'text-paper/60 hover:bg-paper/[.05] hover:text-paper'}`}>
            {active && <span className="absolute top-2 bottom-2 left-0 hidden w-[3px] rounded-full bg-lime md:block" />}
            <t.icon size={19} strokeWidth={1.8} />
            <span className="text-[10px] font-semibold tracking-tight">{t.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

// ——————————————————————————— Panneau latéral
function SidePanel() {
  const panel = useEditor((s) => s.panel)
  const sheetOpen = useEditor((s) => s.sheetOpen)
  const tool = TOOLS.find((t) => t.id === panel) || TOOLS[0]
  const ref = useRef(null)
  useEffect(() => { ref.current?.scrollTo({ top: 0 }) }, [panel])
  return (
    <aside className={`order-2 flex min-h-0 shrink-0 flex-col border-t border-line bg-ink-2 md:order-3 md:h-auto md:w-[348px] md:border-t-0 md:border-l ${sheetOpen ? 'h-[42svh]' : 'h-0 overflow-hidden md:h-auto'}`}>
      <div className="hidden border-b border-line px-4 pt-3 pb-2.5 md:block"><Histogram /></div>
      <button type="button" onClick={() => useEditor.setState({ sheetOpen: false })} className="flex justify-center py-1 text-mute md:hidden" aria-label="Replier">
        <ChevronDown size={16} />
      </button>
      <div ref={ref} className="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-10" data-lenis-prevent>
        <Suspense fallback={<div className="py-10 text-center text-mute"><LoaderCircle className="mx-auto animate-spin" /></div>}>
          <tool.C />
        </Suspense>
      </div>
    </aside>
  )
}

function Histogram() {
  const data = useHist((s) => s.data)
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = Math.min(2, devicePixelRatio || 1)
    const W = c.clientWidth * dpr, H = c.clientHeight * dpr
    c.width = W; c.height = H
    const x = c.getContext('2d')
    x.clearRect(0, 0, W, H)
    if (!data) return
    let mx = 1
    for (const k of ['r', 'g', 'b']) for (let i = 3; i < 253; i++) mx = Math.max(mx, data[k][i])
    x.globalCompositeOperation = 'screen'
    for (const [k, col] of [['r', 'rgba(255,70,70,.75)'], ['g', 'rgba(70,230,120,.7)'], ['b', 'rgba(80,140,255,.75)']]) {
      x.beginPath()
      x.moveTo(0, H)
      for (let i = 0; i < 256; i++) x.lineTo((i / 255) * W, H - Math.min(1, Math.sqrt(data[k][i] / mx)) * H * 0.95)
      x.lineTo(W, H)
      x.closePath()
      x.fillStyle = col
      x.fill()
    }
    x.globalCompositeOperation = 'source-over'
  }, [data])
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label !text-[10px]">Histogramme</span>
        {data && (
          <span className="font-mono text-[10px] text-mute">
            <span className={data.clipLo > 0.02 ? 'text-electric brightness-200' : ''}>◣ {(data.clipLo * 100).toFixed(1)}%</span>
            {'  '}
            <span className={data.clipHi > 0.02 ? 'text-spark' : ''}>{(data.clipHi * 100).toFixed(1)}% ◢</span>
          </span>
        )}
      </div>
      <canvas ref={ref} className="h-[64px] w-full rounded-lg bg-ink-3" />
    </div>
  )
}

// ——————————————————————————— Infos flottantes sur l'image
function Hud() {
  const params = useEditor((s) => s.params)
  const mode = useEditor((s) => s.mode)
  const tool = useEditor((s) => s.tool)
  const panel = useEditor((s) => s.panel)
  const hint = mode === 'crop' ? 'Recadrage · glissez les poignées'
    : panel === 'draw' && tool === 'pen' ? 'Pinceau · dessinez sur la photo'
    : panel === 'draw' && tool === 'redact' ? 'Floutage · tracez une zone'
    : ['text', 'stickers'].includes(panel) ? 'Glissez les calques · Suppr pour effacer' : null
  return (
    <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2">
      <div className="flex flex-wrap gap-1.5">
        {params.flipH && <Chip lime>Miroir retiré</Chip>}
        {params.flipV && <Chip>Retourné ↕</Chip>}
        {params.look && <Chip>Filtre actif</Chip>}
      </div>
      {hint && <Chip>{hint}</Chip>}
    </div>
  )
}
const Chip = ({ children, lime }) => (
  <span className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] tracking-wide backdrop-blur ${lime ? 'bg-lime text-ink' : 'bg-ink/70 text-paper/80'}`}>{children}</span>
)

// ——————————————————————————— État vide
function EmptyState({ onCamera }) {
  const open = async () => { const f = await pickFile(); if (f) openBlob(f, f.name) }
  const paste = async () => {
    try {
      const items = await navigator.clipboard.read()
      for (const it of items) {
        const type = it.types.find((t) => t.startsWith('image/'))
        if (type) { const blob = await it.getType(type); openBlob(blob, 'collage.png'); return }
      }
      useEditor.getState().toastMsg('Aucune image dans le presse-papiers')
    } catch { useEditor.getState().toastMsg('Collez avec Ctrl+V (Cmd+V sur Mac)') }
  }
  return (
    <div className="thin-scroll grid h-full place-items-center overflow-y-auto p-6">
      <div className="w-full max-w-[640px] text-center">
        <button type="button" onClick={open}
          className="group relative block w-full overflow-hidden rounded-[28px] border border-dashed border-paper/20 bg-ink-2 px-6 py-14 transition-colors hover:border-lime/70 md:py-20">
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: 'radial-gradient(60% 60% at 50% 40%, rgba(210,255,0,.10), transparent)' }} />
          <div className="relative mx-auto grid size-16 place-items-center rounded-2xl bg-lime text-ink transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
            <ImagePlus size={28} />
          </div>
          <p className="relative mt-6 text-[clamp(26px,4vw,40px)] leading-[1] font-black tracking-[-0.04em] uppercase">Déposez une photo</p>
          <p className="relative mt-3 text-[14px] text-paper/55">ou <span className="text-paper underline decoration-lime underline-offset-4">parcourez vos fichiers</span> · JPEG, PNG, WebP, AVIF, HEIC (Safari)</p>
        </button>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCamera} className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-ink-2 py-3.5 text-[13px] font-semibold hover:border-paper/30"><Camera size={16} /> Prendre un selfie</button>
          <button type="button" onClick={paste} className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-ink-2 py-3.5 text-[13px] font-semibold hover:border-paper/30"><ClipboardPaste size={16} /> Coller une image</button>
        </div>
        <div className="mt-8">
          <div className="label mb-3">Ou essayez avec une photo d’exemple</div>
          <div className="grid grid-cols-4 gap-2">
            {SAMPLES.map((s) => (
              <button key={s.id} type="button" onClick={() => openSample(s)} className="group overflow-hidden rounded-xl border border-line">
                <img src={s.src} alt={s.label} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-110" />
              </button>
            ))}
          </div>
        </div>
        <p className="mt-8 font-mono text-[11px] text-mute">🔒 Traitement 100 % local — vos photos ne quittent jamais votre appareil.</p>
      </div>
    </div>
  )
}

// ——————————————————————————— Caméra (selfie)
function CameraModal({ onClose }) {
  const video = useRef(null)
  const [err, setErr] = useState(null)
  const [facing, setFacing] = useState('user')
  useEffect(() => {
    let stream
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
        video.current.srcObject = stream
        await video.current.play()
      } catch { setErr('Caméra inaccessible. Autorisez l’accès à la caméra dans votre navigateur.') }
    })()
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [facing])
  const shoot = (asMirror) => {
    const v = video.current
    if (!v?.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    const x = c.getContext('2d')
    if (asMirror) { x.translate(c.width, 0); x.scale(-1, 1) }
    x.drawImage(v, 0, 0)
    c.toBlob(async (b) => {
      onClose()
      await openBlob(b, `selfie-${Date.now()}.jpg`)
      if (asMirror) useEditor.getState().toastMsg('Selfie capturé en miroir, comme sur votre téléphone. Appuyez sur H pour le remettre à l’endroit.', 4800)
    }, 'image/jpeg', 0.95)
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/85 p-4 backdrop-blur" onClick={onClose}>
      <div className="w-full max-w-[720px] overflow-hidden rounded-[24px] border border-line bg-ink-2" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5">
          <p className="font-bold tracking-tight">Selfie</p>
          <button type="button" onClick={onClose} className="text-mute hover:text-paper"><X size={18} /></button>
        </div>
        <div className="relative aspect-video bg-black">
          {err ? <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-paper/70">{err}</p> : (
            <video ref={video} playsInline muted className="h-full w-full object-cover" style={{ transform: facing === 'user' ? 'scaleX(-1)' : 'none' }} />
          )}
          {!err && facing === 'user' && <span className="absolute top-3 left-3 rounded-full bg-ink/70 px-2.5 py-1 font-mono text-[10.5px] text-paper/80">Aperçu en miroir, comme sur un téléphone</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
          <button type="button" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')} className="text-[12.5px] text-paper/70 hover:text-paper">Changer de caméra</button>
          <div className="flex gap-2">
            <button type="button" onClick={() => shoot(true)} className="rounded-xl border border-line px-4 py-2.5 text-[13px] font-semibold hover:border-paper/30">Capturer (miroir)</button>
            <button type="button" onClick={() => shoot(false)} className="rounded-xl bg-lime px-4 py-2.5 text-[13px] font-bold text-ink">Capturer à l’endroit</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ——————————————————————————— Raccourcis
const KEYS = [
  ['H', 'Retirer / remettre l’effet miroir'], ['V', 'Miroir vertical'], ['R / Maj+R', 'Rotation 90°'], ['C', 'Recadrer'],
  ['A', 'Amélioration auto'], ['\\ (maintenir)', 'Voir l’original'], ['Y', 'Avant / après'], ['Ctrl+Z', 'Annuler'],
  ['Ctrl+Maj+Z / Ctrl+Y', 'Rétablir'], ['+ / − / 0', 'Zoom / ajuster'], ['Espace + glisser', 'Se déplacer'], ['Suppr', 'Effacer le calque'],
  ['Ctrl+D', 'Dupliquer le calque'], ['Ctrl+E', 'Export rapide'], ['O', 'Ouvrir une photo'], ['Ctrl+V', 'Coller une image'],
]
function Shortcuts({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/85 p-4 backdrop-blur" onClick={onClose}>
      <div className="w-full max-w-[560px] rounded-[24px] border border-line bg-ink-2 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-xl font-extrabold tracking-tight">Raccourcis clavier</p>
          <button type="button" onClick={onClose} className="text-mute hover:text-paper"><X size={18} /></button>
        </div>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {KEYS.map(([k, d]) => (
            <div key={k} className="flex items-center justify-between gap-3 border-b border-line/60 pb-2 text-[12.5px]">
              <span className="text-paper/70">{d}</span>
              <kbd className="rounded-md bg-ink-4 px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap text-lime">{k}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function useShortcuts({ setHelp, setCamera }) {
  useEffect(() => {
    const down = async (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return
      const st = useEditor.getState()
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? st.redo() : st.undo(); return }
      if (mod && k === 'y') { e.preventDefault(); st.redo(); return }
      if (mod && k === 'e') { e.preventDefault(); quickExport(); return }
      if (mod && k === 'd' && st.selected) { e.preventDefault(); st.duplicateOverlay(st.selected); return }
      if (mod || e.altKey) return
      if (k === '?') { setHelp((v) => !v); return }
      if (k === 'o') { const f = await pickFile(); if (f) openBlob(f, f.name); return }
      if (!st.image) return
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.selected) { e.preventDefault(); st.removeOverlay(st.selected); return }
      if (e.key === 'Escape') { if (st.mode === 'crop') useEditor.setState({ mode: 'idle' }); else useEditor.setState({ selected: null, tool: null }); return }
      if (e.key === 'Enter' && st.mode === 'crop') { useEditor.setState({ mode: 'idle' }); st.commit(); return }
      if (k === 'h') return st.flipH()
      if (k === 'v') return st.flipV()
      if (k === 'r') return st.rotate(e.shiftKey ? -1 : 1)
      if (k === 'c') { st.setPanel('transform'); useEditor.setState({ mode: st.mode === 'crop' ? 'idle' : 'crop', view: { zoom: 'fit', x: 0, y: 0 } }); return }
      if (k === 'a') return runAuto()
      if (k === 'y') return useEditor.setState({ splitOn: !st.splitOn })
      if (e.key === '\\') return useEditor.setState({ holdCompare: true })
      if (e.key === '+' || e.key === '=') return studio.zoomAt?.(1.25)
      if (e.key === '-') return studio.zoomAt?.(1 / 1.25)
      if (e.key === '0') return st.setView({ zoom: 'fit', x: 0, y: 0 })
      if (e.key === '1') return studio.zoomTo?.(1)
    }
    const up = (e) => { if (e.key === '\\') useEditor.setState({ holdCompare: false }) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [setHelp, setCamera])
}

// ——————————————————————————— Notifications
function Toast() {
  const toast = useEditor((s) => s.toast)
  return (
    <div className={`pointer-events-none fixed top-16 left-1/2 z-[60] -translate-x-1/2 transition-all duration-500 ease-[var(--ease-expo)] ${toast ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}>
      <div className="flex max-w-[92vw] items-center gap-2.5 rounded-full border border-line bg-ink-3/95 py-2 pr-4 pl-2.5 text-[12.5px] shadow-2xl backdrop-blur">
        <span className="size-2 shrink-0 rounded-full bg-lime" />
        <span>{toast}</span>
      </div>
    </div>
  )
}
function Busy() {
  const busy = useEditor((s) => s.busy)
  if (!busy) return null
  return (
    <div className="fixed inset-0 z-[55] grid place-items-center bg-ink/60 backdrop-blur-sm">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-ink-2 px-5 py-4 text-sm"><LoaderCircle className="animate-spin text-lime" size={18} />{busy.label}</div>
    </div>
  )
}

export { RotateCcw }
