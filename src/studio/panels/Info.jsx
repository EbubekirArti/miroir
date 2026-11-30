import { Fragment, useMemo, useState } from 'react'
import { MapPin, Copy, FlipHorizontal2 } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { formatBytes } from '../../engine/loader'
import { palette } from '../../engine/analyze'
import { PanelHeader, Section, Note } from '../ui/controls'

const fmtExp = (t) => (!t ? null : t >= 1 ? `${t} s` : `1/${Math.round(1 / t)} s`)
const ORIENT = { 1: 'Normale', 2: 'Miroir horizontal', 3: 'Rotation 180°', 4: 'Miroir vertical', 5: 'Miroir + 90°', 6: 'Rotation 90°', 7: 'Miroir + 270°', 8: 'Rotation 270°' }

export default function InfoPanel() {
  const image = useEditor((s) => s.image)
  const [copied, setCopied] = useState(null)
  const colors = useMemo(() => (image ? palette(image.canvas, 7) : []), [image])
  if (!image) return null
  const x = image.exif || {}
  const date = x.DateTimeOriginal || x.CreateDate
  const rows = [
    ['Fichier', image.fileName],
    ['Poids', formatBytes(image.size)],
    ['Format', image.type?.replace('image/', '').toUpperCase()],
    ['Dimensions', `${image.fullWidth} × ${image.fullHeight} px`],
    ['Mégapixels', `${((image.fullWidth * image.fullHeight) / 1e6).toFixed(1)} Mpx`],
  ]
  const exifRows = [
    ['Appareil', [x.Make, x.Model].filter(Boolean).join(' ')],
    ['Objectif', x.LensModel],
    ['Ouverture', x.FNumber && `ƒ/${x.FNumber}`],
    ['Vitesse', fmtExp(x.ExposureTime)],
    ['ISO', x.ISO],
    ['Focale', x.FocalLength && `${Math.round(x.FocalLength)} mm${x.FocalLengthIn35mmFormat ? ` (${x.FocalLengthIn35mmFormat} mm éq.)` : ''}`],
    ['Date', date && new Date(date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })],
    ['Logiciel', x.Software],
    ['Orientation', ORIENT[image.orientation]],
  ].filter(([, v]) => v)
  const gps = x.latitude != null && x.longitude != null

  return (
    <div>
      <PanelHeader kicker="13 — Données" title="Infos" />
      {image.exifMirrored && (
        <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-lime/30 bg-lime/[.07] p-3">
          <FlipHorizontal2 size={17} className="mt-0.5 shrink-0 text-lime" />
          <p className="text-[11.5px] leading-relaxed text-paper/75">Cette photo porte un drapeau d’orientation <b>miroir</b> dans ses métadonnées. Il a été appliqué à l’ouverture.</p>
        </div>
      )}
      <Section title="Fichier">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12px]">
          {rows.map(([k, v]) => (<Fragment key={k}><dt className="text-mute">{k}</dt><dd className="truncate text-right font-mono text-[11.5px] text-paper/85">{v || '—'}</dd></Fragment>))}
        </dl>
      </Section>
      <Section title="Prise de vue (EXIF)">
        {exifRows.length ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12px]">
            {exifRows.map(([k, v]) => (<Fragment key={k}><dt className="text-mute">{k}</dt><dd className="truncate text-right font-mono text-[11.5px] text-paper/85">{v}</dd></Fragment>))}
          </dl>
        ) : <p className="text-[12px] text-mute">Aucune métadonnée EXIF (capture d’écran, image retouchée ou exportée d’un réseau social).</p>}
        {gps && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-spark/40 bg-spark/10 p-2.5 text-[11.5px] text-paper/80">
            <MapPin size={15} className="mt-0.5 shrink-0 text-spark" />
            <span>Position GPS présente dans l’original ({x.latitude.toFixed(4)}, {x.longitude.toFixed(4)}). <b>Elle sera supprimée à l’export.</b></span>
          </div>
        )}
      </Section>
      <Section title="Palette dominante">
        <div className="flex h-10 overflow-hidden rounded-xl">
          {colors.map((c) => <div key={c.hex} style={{ background: c.hex, flex: c.share }} />)}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {colors.map((c) => (
            <button key={c.hex} type="button" onClick={() => { navigator.clipboard?.writeText(c.hex); setCopied(c.hex); setTimeout(() => setCopied(null), 1200) }}
              className="flex items-center gap-2 rounded-lg border border-line bg-ink-3 px-2 py-1.5 text-left font-mono text-[11.5px] hover:border-paper/30">
              <span className="size-4 rounded-full border border-paper/20" style={{ background: c.hex }} />
              <span className="flex-1">{copied === c.hex ? 'Copié !' : c.hex}</span>
              <span className="text-mute">{Math.round(c.share * 100)}%</span>
              <Copy size={11} className="text-mute" />
            </button>
          ))}
        </div>
      </Section>
      <Note>Tout est analysé dans votre navigateur. Aucune donnée n’est envoyée.</Note>
    </div>
  )
}
