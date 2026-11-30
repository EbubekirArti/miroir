import { useEffect, useState } from 'react'
import { Download, ClipboardCopy, Share2, ShieldCheck, FileJson, ClipboardPaste } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { FORMATS, canEncode, outputSize, renderFinal, encode, download } from '../../lib/export'
import { formatBytes } from '../../engine/loader'
import { DEFAULTS } from '../../engine/params'
import { Chips, Slider, ColorRow, PanelHeader, Note, Btn, Section } from '../ui/controls'

const SCALES = [0.25, 0.5, 0.75, 1, 1.5, 2]

export default function ExportPanel() {
  const image = useEditor((s) => s.image)
  const params = useEditor((s) => s.params)
  const overlays = useEditor((s) => s.overlays)
  const fmtMime = useEditor((s) => s.exportFormat) || 'image/jpeg'
  const [quality, setQuality] = useState(92)
  const [scale, setScale] = useState(1)
  const [bg, setBg] = useState('#FFFFFF')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [estimate, setEstimate] = useState(null)
  const fmt = FORMATS.find((f) => f.mime === fmtMime)
  const size = outputSize(scale)
  const toast = useEditor.getState().toastMsg

  useEffect(() => { if (image) setName(`${image.name}-miroir`) }, [image])
  useEffect(() => { setEstimate(null) }, [params, overlays, fmtMime, quality, scale])

  const build = async () => encode(await renderFinal(scale), fmtMime, quality / 100, bg)
  const doDownload = async () => {
    setBusy(true)
    try {
      const blob = await build()
      setEstimate(blob.size)
      download(blob, `${name || 'photo'}.${fmt.ext}`)
      toast(`Exporté · ${size.w}×${size.h} · ${formatBytes(blob.size)}`)
    } catch { toast('Export impossible — essayez une taille plus petite') }
    setBusy(false)
  }
  const doCopy = async () => {
    setBusy(true)
    try {
      const c = await renderFinal(Math.min(scale, 1))
      const blob = await encode(c, 'image/png')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast('Image copiée dans le presse-papiers')
    } catch { toast('Copie non autorisée par ce navigateur') }
    setBusy(false)
  }
  const canShare = typeof navigator !== 'undefined' && !!navigator.canShare
  const doShare = async () => {
    setBusy(true)
    try {
      const blob = await build()
      const file = new File([blob], `${name || 'photo'}.${fmt.ext}`, { type: fmtMime })
      if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'MIROIR' })
      else toast('Partage de fichiers non pris en charge ici')
    } catch { /* annulé */ }
    setBusy(false)
  }
  const copyRecipe = async () => {
    const recipe = {}
    for (const k of Object.keys(DEFAULTS)) if (JSON.stringify(params[k]) !== JSON.stringify(DEFAULTS[k]) && k !== 'crop') recipe[k] = params[k]
    try { await navigator.clipboard.writeText(JSON.stringify({ miroir: 1, recipe }, null, 1)); toast('Recette copiée — collez-la sur une autre photo') } catch { toast('Copie impossible') }
  }
  const pasteRecipe = async () => {
    try {
      const txt = await navigator.clipboard.readText()
      const j = JSON.parse(txt)
      if (!j.miroir || !j.recipe) throw new Error()
      const patch = {}
      for (const [k, v] of Object.entries(j.recipe)) if (k in DEFAULTS && !['crop', 'flipH', 'flipV', 'rot90'].includes(k)) patch[k] = v
      useEditor.getState().apply(patch)
      toast('Recette appliquée')
    } catch { toast('Aucune recette MIROIR dans le presse-papiers') }
  }

  if (!image) return null
  return (
    <div>
      <PanelHeader kicker="14 — Sortie" title="Exporter" />
      <div className="mt-2">
        <div className="mb-1.5 text-[12.5px] text-paper/80">Format</div>
        <Chips cols={4} value={fmtMime} onChange={(m) => useEditor.setState({ exportFormat: m })}
          options={FORMATS.filter((f) => f.mime === 'image/jpeg' || f.mime === 'image/png' || canEncode(f.mime)).map((f) => ({ value: f.mime, label: f.label }))} />
      </div>
      {fmt.lossy && <Slider label="Qualité" value={quality} min={40} max={100} def={92} unit="%" onChange={setQuality} />}
      {!fmt.alpha && (params.bgMode === 'transparent' || params.radius > 0) && (
        <ColorRow label="Fond (le JPEG ne gère pas la transparence)" value={bg} onChange={(c) => setBg(c || '#FFFFFF')} />
      )}
      <div className="mt-2 mb-1.5 flex justify-between text-[12.5px] text-paper/80">
        <span>Dimensions</span><span className="font-mono text-[11.5px] text-lime">{size.w} × {size.h}</span>
      </div>
      <Chips cols={6} size="sm" value={scale} onChange={setScale} options={SCALES.map((s) => ({ value: s, label: `${s * 100}%` }))} />
      <label className="mt-3 block">
        <span className="mb-1.5 block text-[12.5px] text-paper/80">Nom du fichier</span>
        <div className="flex items-center rounded-xl border border-line bg-ink-3 pr-3 focus-within:border-lime/60">
          <input value={name} onChange={(e) => setName(e.target.value.replace(/[\\/:*?"<>|]/g, ''))} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-[13px] outline-none" />
          <span className="font-mono text-[11.5px] text-mute">.{fmt.ext}</span>
        </div>
      </label>

      <Btn variant="lime" className="mt-4 w-full !py-3 !text-[14px]" onClick={doDownload} disabled={busy}>
        <Download size={17} /> {busy ? 'Rendu en cours…' : 'Télécharger'}
      </Btn>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Btn onClick={doCopy} disabled={busy}><ClipboardCopy size={14} /> Copier</Btn>
        <Btn onClick={doShare} disabled={busy || !canShare}><Share2 size={14} /> Partager</Btn>
      </div>
      {estimate && <p className="mt-2 text-center font-mono text-[11px] text-mute">Dernier export : {formatBytes(estimate)}</p>}

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-lime/25 bg-lime/[.06] p-3">
        <ShieldCheck size={17} className="mt-0.5 shrink-0 text-lime" />
        <p className="text-[11.5px] leading-relaxed text-paper/70">
          Métadonnées supprimées : position GPS, modèle d’appareil et date ne sont jamais écrits dans le fichier exporté.
        </p>
      </div>

      <Section title="Recette de retouche" defaultOpen={false}>
        <p className="mb-2 text-[11.5px] text-paper/55">Copiez tous vos réglages pour les appliquer à une autre photo (sans le recadrage).</p>
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={copyRecipe}><FileJson size={14} /> Copier</Btn>
          <Btn onClick={pasteRecipe}><ClipboardPaste size={14} /> Coller</Btn>
        </div>
      </Section>
      <Note>Taille de travail : {image.width} × {image.height} px (original {image.fullWidth} × {image.fullHeight}).</Note>
    </div>
  )
}
