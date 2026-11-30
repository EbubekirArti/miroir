import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw, Crop, Check, X } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { ASPECTS, computeGeometry } from '../../engine/geometry'
import { P, Section, Chips, Btn, PanelHeader, Note } from '../ui/controls'
import { applyAspect } from '../Viewport'

export default function TransformPanel() {
  const p = useEditor((s) => s.params)
  const mode = useEditor((s) => s.mode)
  const image = useEditor((s) => s.image)
  const st = useEditor.getState()
  const geo = image ? computeGeometry(p, image.width, image.height) : null
  const cropping = mode === 'crop'

  const enterCrop = () => {
    useEditor.setState({ mode: 'crop', cropBackup: p.crop, view: { zoom: 'fit', x: 0, y: 0 } })
  }
  const exitCrop = (ok) => {
    if (!ok) useEditor.getState().setParam('crop', useEditor.getState().cropBackup || p.crop)
    useEditor.setState({ mode: 'idle' })
    useEditor.getState().commit()
  }

  return (
    <div>
      <PanelHeader kicker="01 — Géométrie" title="Miroir & cadre" />

      {/* Carte héros : l'action principale du site */}
      <div className="relative mt-2 overflow-hidden rounded-2xl border border-line bg-ink-3 p-4">
        <div className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-lime/10 blur-2xl" />
        <div className="flex items-start gap-3">
          <div className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors ${p.flipH ? 'bg-lime text-ink' : 'bg-ink-4 text-paper'}`}>
            <FlipHorizontal2 size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold tracking-tight">{p.flipH ? 'Effet miroir retiré' : 'Effet miroir'}</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-paper/55">
              Les caméras frontales inversent souvent l’image : texte à l’envers, raie du mauvais côté. Un clic la remet à l’endroit.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={st.flipH}
          className={`mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[13.5px] font-bold tracking-tight transition-all active:scale-[.98] ${p.flipH ? 'border border-lime/40 bg-lime/10 text-lime hover:bg-lime/15' : 'bg-lime text-ink hover:bg-[#e2ff4d]'}`}
        >
          <FlipHorizontal2 size={17} />
          {p.flipH ? 'Remettre en miroir' : 'Retirer l’effet miroir'}
          <kbd className={`ml-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${p.flipH ? 'bg-lime/15' : 'bg-ink/15'}`}>H</kbd>
        </button>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {[
          { icon: <FlipHorizontal2 size={17} />, label: '↔', title: 'Miroir horizontal (H)', on: p.flipH, fn: st.flipH },
          { icon: <FlipVertical2 size={17} />, label: '↕', title: 'Miroir vertical (V)', on: p.flipV, fn: st.flipV },
          { icon: <RotateCcw size={17} />, label: '−90°', title: 'Rotation antihoraire (Maj+R)', fn: () => st.rotate(-1) },
          { icon: <RotateCw size={17} />, label: '+90°', title: 'Rotation horaire (R)', fn: () => st.rotate(1) },
        ].map((b) => (
          <button key={b.title} type="button" title={b.title} onClick={b.fn}
            className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[11px] font-semibold transition-colors ${b.on ? 'border-lime/60 bg-lime/10 text-lime' : 'border-line bg-ink-3 text-paper/80 hover:border-paper/30 hover:text-paper'}`}>
            {b.icon}
            <span className="font-mono text-[10px]">{b.label}</span>
          </button>
        ))}
      </div>

      <Section title="Recadrer" keys={['crop', 'cropAspect']} right={!cropping && <Btn onClick={enterCrop} className="!px-2.5 !py-1.5"><Crop size={14} /> Recadrer</Btn>}>
        <div className="mb-2.5"><Chips size="sm" value={p.cropAspect} onChange={(id) => { if (!cropping) enterCrop(); applyAspect(id) }} options={ASPECTS.map((a) => ({ value: a.id, label: a.label }))} /></div>
        {cropping ? (
          <div className="grid grid-cols-2 gap-2">
            <Btn onClick={() => exitCrop(false)}><X size={15} /> Annuler</Btn>
            <Btn variant="lime" onClick={() => exitCrop(true)}><Check size={15} /> Valider</Btn>
          </div>
        ) : (
          <p className="text-[11.5px] text-paper/50">Choisissez un format ou cliquez sur « Recadrer » pour tirer les poignées. <kbd className="font-mono text-paper/70">C</kbd></p>
        )}
      </Section>

      <Section title="Redresser" keys={['angle']}>
        <P k="angle" label="Angle" step={0.1} unit="°" />
        <div className="flex gap-1.5">
          {[-5, -1, 1, 5].map((d) => (
            <button key={d} type="button" onClick={() => st.apply({ angle: Math.max(-45, Math.min(45, +(p.angle + d).toFixed(1))) })}
              className="flex-1 rounded-lg border border-line bg-ink-3 py-1 font-mono text-[11px] text-paper/70 hover:text-paper">{d > 0 ? '+' : ''}{d}°</button>
          ))}
        </div>
      </Section>

      <Section title="Perspective & objectif" keys={['perspV', 'perspH', 'distortion']}>
        <P k="perspV" label="Verticale" hint="Corrige les lignes qui convergent (bâtiments)" />
        <P k="perspH" label="Horizontale" />
        <P k="distortion" label="Distorsion" hint="Négatif : barillet · positif : coussinet" />
      </Section>

      {geo && (
        <Note>
          Sortie : <b className="font-mono text-paper/85">{geo.outW} × {geo.outH}</b> px
          {geo.z > 1.001 && <> · zoom auto ×{geo.z.toFixed(2)} pour éviter les coins vides</>}
        </Note>
      )}
    </div>
  )
}
