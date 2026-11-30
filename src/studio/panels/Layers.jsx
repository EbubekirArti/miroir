import { Plus, Trash2, Copy, ArrowUp, ArrowDown, AlignLeft, AlignCenter, AlignRight, Type, Smile, Shapes, PenLine, Highlighter, Zap, Grid3x3, Droplets, Square, Circle, Eraser, MousePointer2 } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { FONTS, TEXT_STYLES, EMOJIS, SHAPES, makeText, makeEmoji, makeShape } from '../../engine/overlays'
import { Slider, Section, Chips, ColorRow, Toggle, PanelHeader, Note, Btn } from '../ui/controls'

function useSel() {
  const overlays = useEditor((s) => s.overlays)
  const selected = useEditor((s) => s.selected)
  return overlays.find((o) => o.id === selected) || null
}
const upd = (id, patch, commit) => useEditor.getState().updateOverlay(id, patch, commit)
const commit = () => useEditor.getState().commit()

function S({ it, k, label, min, max, step = 0.01, scale = 1, unit = '', def }) {
  return (
    <Slider label={label} value={+(it[k] * scale).toFixed(2)} min={min} max={max} step={step} def={def ?? min} unit={unit}
      onChange={(v) => upd(it.id, { [k]: v / scale })} onCommit={commit} />
  )
}

function LayerActions({ it }) {
  const st = useEditor.getState()
  return (
    <div className="mt-2 grid grid-cols-4 gap-1.5">
      <Btn title="Monter" onClick={() => st.reorderOverlay(it.id, 1)}><ArrowUp size={14} /></Btn>
      <Btn title="Descendre" onClick={() => st.reorderOverlay(it.id, -1)}><ArrowDown size={14} /></Btn>
      <Btn title="Dupliquer (Ctrl+D)" onClick={() => st.duplicateOverlay(it.id)}><Copy size={14} /></Btn>
      <Btn title="Supprimer (Suppr)" onClick={() => st.removeOverlay(it.id)} className="hover:!border-spark hover:!text-spark"><Trash2 size={14} /></Btn>
    </div>
  )
}

function LayerList() {
  const overlays = useEditor((s) => s.overlays)
  const selected = useEditor((s) => s.selected)
  if (!overlays.length) return null
  const icon = (o) => ({ text: <Type size={13} />, emoji: <Smile size={13} />, shape: <Shapes size={13} />, path: <PenLine size={13} />, redact: <Grid3x3 size={13} /> }[o.type])
  const name = (o) => o.type === 'text' ? o.text.split('\n')[0].slice(0, 22) || 'Texte' : o.type === 'emoji' ? `Sticker ${o.char}` : o.type === 'shape' ? SHAPES.find((s) => s.id === o.shape)?.label : o.type === 'path' ? 'Tracé' : 'Zone floutée'
  return (
    <Section title={`Calques (${overlays.length})`} defaultOpen={false}>
      <div className="flex flex-col gap-1">
        {[...overlays].reverse().map((o) => (
          <div key={o.id} className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[12px] ${o.id === selected ? 'border-lime/60 bg-lime/10' : 'border-line bg-ink-3'}`}>
            <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => useEditor.getState().select(o.id)}>
              <span className="text-mute">{icon(o)}</span><span className="truncate">{name(o)}</span>
            </button>
            <button type="button" title="Supprimer" onClick={() => useEditor.getState().removeOverlay(o.id)} className="text-mute hover:text-spark"><Trash2 size={13} /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => useEditor.getState().clearOverlays()} className="mt-2 text-[11.5px] text-mute hover:text-spark">Tout supprimer</button>
    </Section>
  )
}

// ——————————————— TEXTE
export function TextPanel() {
  const it = useSel()
  const st = useEditor.getState()
  const text = it?.type === 'text' ? it : null
  return (
    <div>
      <PanelHeader kicker="10 — Typographie" title="Texte">
        <Btn variant="lime" onClick={() => st.addOverlay(makeText())}><Plus size={14} /> Ajouter</Btn>
      </PanelHeader>
      <div className="mt-1 grid grid-cols-2 gap-1.5">
        {TEXT_STYLES.map((s) => (
          <button key={s.id} type="button"
            onClick={() => (text ? upd(text.id, s.patch, true) : st.addOverlay(makeText({ ...s.patch, text: s.id === 'meme' ? 'QUAND LE SELFIE\nEST À L’ENDROIT' : s.label })))}
            className="truncate rounded-xl border border-line bg-ink-3 px-2 py-2.5 text-[15px] transition-colors hover:border-paper/30"
            style={{ fontFamily: `"${s.patch.font}"`, fontWeight: s.patch.weight, fontStyle: s.patch.italic ? 'italic' : 'normal', textTransform: s.patch.upper ? 'uppercase' : 'none', color: s.patch.bg ? s.patch.color : s.patch.color === '#F4F4F1' ? undefined : s.patch.color, background: s.patch.bg || undefined, textShadow: s.patch.glow ? `0 0 10px ${s.patch.glowColor}` : undefined, WebkitTextStroke: s.patch.stroke ? `1px ${s.patch.strokeColor}` : undefined }}>
            {s.label}
          </button>
        ))}
      </div>
      {!text && <Note>Ajoutez un texte, puis glissez-le sur la photo. Poignée ronde : rotation · coins : taille. Double-cliquer un style l’applique au texte sélectionné.</Note>}
      {text && (
        <div className="mt-3">
          <textarea value={text.text} onChange={(e) => upd(text.id, { text: e.target.value })} onBlur={commit} rows={2}
            className="w-full resize-y rounded-xl border border-line bg-ink-3 px-3 py-2 text-[14px] outline-none focus:border-lime/60" placeholder="Votre texte" />
          <Section title="Police">
            <div className="grid grid-cols-2 gap-1.5">
              {FONTS.map((f) => (
                <button key={f.family} type="button" onClick={() => upd(text.id, { font: f.family, weight: f.weights.includes(text.weight) ? text.weight : f.weights[f.weights.length - 1] }, true)}
                  className={`truncate rounded-lg border px-2 py-1.5 text-[14px] ${text.font === f.family ? 'border-lime bg-lime/10 text-lime' : 'border-line bg-ink-3 text-paper/80 hover:text-paper'}`}
                  style={{ fontFamily: `"${f.family}"` }}>{f.label}</button>
              ))}
            </div>
            <div className="mt-2">
              <Chips size="sm" value={text.weight} onChange={(w) => upd(text.id, { weight: w }, true)}
                options={(FONTS.find((f) => f.family === text.font)?.weights || [400]).map((w) => ({ value: w, label: String(w) }))} />
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {[['left', <AlignLeft size={14} />], ['center', <AlignCenter size={14} />], ['right', <AlignRight size={14} />]].map(([a, ic]) => (
                <Btn key={a} active={text.align === a} onClick={() => upd(text.id, { align: a }, true)} className="!px-2.5">{ic}</Btn>
              ))}
              <Btn active={text.upper} onClick={() => upd(text.id, { upper: !text.upper }, true)} className="!px-2.5 font-mono">AA</Btn>
              <Btn active={text.italic} onClick={() => upd(text.id, { italic: !text.italic }, true)} className="!px-2.5 serif-i !text-[15px]">I</Btn>
            </div>
          </Section>
          <Section title="Mise en forme">
            <S it={text} k="size" label="Taille" min={1} max={60} step={0.5} scale={100} def={9} />
            <S it={text} k="spacing" label="Interlettrage" min={-10} max={50} step={1} scale={100} def={0} />
            <S it={text} k="lineHeight" label="Interligne" min={0.7} max={2} step={0.01} def={1.02} />
            <S it={text} k="rot" label="Rotation" min={-180} max={180} step={1} unit="°" def={0} />
            <S it={text} k="opacity" label="Opacité" min={0} max={100} step={1} scale={100} unit="%" def={100} />
          </Section>
          <Section title="Couleur & style">
            <ColorRow label="Texte" value={text.color} onChange={(c) => upd(text.id, { color: c }, true)} />
            <ColorRow label="Fond" allowNone value={text.bg} onChange={(c) => upd(text.id, { bg: c }, true)} />
            <S it={text} k="stroke" label="Contour" min={0} max={20} step={0.5} scale={100} def={0} />
            {text.stroke > 0 && <ColorRow value={text.strokeColor} onChange={(c) => upd(text.id, { strokeColor: c }, true)} />}
            <S it={text} k="shadow" label="Ombre portée" min={0} max={100} step={1} scale={100} def={0} />
            <S it={text} k="glow" label="Néon" min={0} max={100} step={1} scale={100} def={0} />
            {text.glow > 0 && <ColorRow value={text.glowColor} onChange={(c) => upd(text.id, { glowColor: c }, true)} />}
          </Section>
          <LayerActions it={text} />
        </div>
      )}
      <LayerList />
    </div>
  )
}

// ——————————————— STICKERS & FORMES
export function StickersPanel() {
  const it = useSel()
  const st = useEditor.getState()
  return (
    <div>
      <PanelHeader kicker="11 — Décor" title="Stickers" />
      <div className="label mt-2 mb-2">Émojis</div>
      <div className="grid grid-cols-8 gap-1">
        {EMOJIS.map((e) => (
          <button key={e} type="button" onClick={() => st.addOverlay(makeEmoji(e))}
            className="grid aspect-square place-items-center rounded-lg text-[21px] transition-transform hover:scale-125 hover:bg-paper/5">{e}</button>
        ))}
      </div>
      <div className="label mt-4 mb-2">Formes</div>
      <div className="grid grid-cols-3 gap-1.5">
        {SHAPES.map((s) => (
          <Btn key={s.id} onClick={() => st.addOverlay(makeShape(s.id))}>{s.label}</Btn>
        ))}
      </div>
      {it?.type === 'emoji' && (
        <div className="mt-4">
          <Section title="Sticker sélectionné">
            <S it={it} k="size" label="Taille" min={2} max={100} step={0.5} scale={100} def={16} />
            <S it={it} k="rot" label="Rotation" min={-180} max={180} step={1} unit="°" def={0} />
            <S it={it} k="opacity" label="Opacité" min={0} max={100} step={1} scale={100} unit="%" def={100} />
            <LayerActions it={it} />
          </Section>
        </div>
      )}
      {it?.type === 'shape' && (
        <div className="mt-4">
          <Section title="Forme sélectionnée">
            <ColorRow label="Remplissage" allowNone value={it.fill} onChange={(c) => upd(it.id, { fill: c }, true)} />
            <ColorRow label="Contour" allowNone value={it.stroke} onChange={(c) => upd(it.id, { stroke: c }, true)} />
            <S it={it} k="strokeW" label="Épaisseur" min={0} max={6} step={0.1} scale={100} def={0.8} />
            {it.shape === 'rect' && <S it={it} k="radius" label="Arrondi" min={0} max={50} step={1} scale={100} def={10} />}
            <S it={it} k="w" label="Largeur" min={1} max={150} step={0.5} scale={100} def={30} />
            <S it={it} k="h" label="Hauteur" min={1} max={150} step={0.5} scale={100} def={30} />
            <S it={it} k="rot" label="Rotation" min={-180} max={180} step={1} unit="°" def={0} />
            <S it={it} k="opacity" label="Opacité" min={0} max={100} step={1} scale={100} unit="%" def={100} />
            <LayerActions it={it} />
          </Section>
        </div>
      )}
      <LayerList />
    </div>
  )
}

// ——————————————— DESSIN & FLOUTAGE
export function DrawPanel() {
  const tool = useEditor((s) => s.tool)
  const brush = useEditor((s) => s.brush)
  const redact = useEditor((s) => s.redact)
  const it = useSel()
  const setTool = (t) => useEditor.setState({ tool: t, selected: null })
  const setBrush = (patch) => useEditor.setState((s) => ({ brush: { ...s.brush, ...patch } }))
  const setRedact = (patch) => useEditor.setState((s) => ({ redact: { ...s.redact, ...patch } }))
  return (
    <div>
      <PanelHeader kicker="12 — Main levée" title="Dessin & floutage" />
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <Btn active={!tool} onClick={() => setTool(null)}><MousePointer2 size={14} /> Sélection</Btn>
        <Btn active={tool === 'pen'} onClick={() => setTool('pen')}><PenLine size={14} /> Pinceau</Btn>
        <Btn active={tool === 'redact'} onClick={() => setTool('redact')}><Grid3x3 size={14} /> Flouter</Btn>
      </div>

      {tool === 'pen' && (
        <Section title="Pinceau">
          <Chips cols={3} value={brush.mode} onChange={(m) => setBrush({ mode: m })}
            options={[{ value: 'pen', label: 'Stylo', icon: <PenLine size={13} /> }, { value: 'marker', label: 'Surligneur', icon: <Highlighter size={13} /> }, { value: 'neon', label: 'Néon', icon: <Zap size={13} /> }]} />
          <ColorRow value={brush.color} onChange={(c) => setBrush({ color: c })} />
          <Slider label="Épaisseur" value={+(brush.width * 100).toFixed(1)} min={0.2} max={8} step={0.1} def={1.2} onChange={(v) => setBrush({ width: v / 100 })} />
          <Note>Dessinez directement sur la photo. Chaque trait est un calque : Ctrl+Z pour annuler.</Note>
        </Section>
      )}
      {tool === 'redact' && (
        <Section title="Zone à masquer">
          <Chips cols={3} value={redact.mode} onChange={(m) => setRedact({ mode: m })}
            options={[{ value: 'pixel', label: 'Pixels', icon: <Grid3x3 size={13} /> }, { value: 'blur', label: 'Flou', icon: <Droplets size={13} /> }, { value: 'black', label: 'Noir', icon: <Square size={13} /> }]} />
          <div className="mt-2"><Chips cols={2} value={redact.shape} onChange={(m) => setRedact({ shape: m })}
            options={[{ value: 'ellipse', label: 'Ellipse (visage)', icon: <Circle size={13} /> }, { value: 'rect', label: 'Rectangle (plaque)', icon: <Square size={13} /> }]} /></div>
          <Slider label="Intensité" value={Math.round(redact.strength * 100)} min={0} max={100} def={60} unit="%" onChange={(v) => setRedact({ strength: v / 100 })} />
          <Note>Tracez un rectangle sur un visage, une plaque ou une adresse pour l’anonymiser avant de partager.</Note>
        </Section>
      )}

      {it?.type === 'path' && (
        <Section title="Tracé sélectionné">
          <ColorRow value={it.color} onChange={(c) => upd(it.id, { color: c }, true)} />
          <S it={it} k="width" label="Épaisseur" min={0.2} max={8} step={0.1} scale={100} def={1.2} />
          <S it={it} k="opacity" label="Opacité" min={0} max={100} step={1} scale={100} unit="%" def={100} />
          <LayerActions it={it} />
        </Section>
      )}
      {it?.type === 'redact' && (
        <Section title="Zone sélectionnée">
          <Chips cols={3} value={it.mode} onChange={(m) => upd(it.id, { mode: m }, true)}
            options={[{ value: 'pixel', label: 'Pixels' }, { value: 'blur', label: 'Flou' }, { value: 'black', label: 'Noir' }]} />
          <S it={it} k="strength" label="Intensité" min={0} max={100} step={1} scale={100} unit="%" def={60} />
          <LayerActions it={it} />
        </Section>
      )}

      <button type="button" onClick={() => { const st = useEditor.getState(); useEditor.setState({ overlays: st.overlays.filter((o) => o.type !== 'path' && o.type !== 'redact') }); st.commit() }}
        className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] text-mute hover:text-spark"><Eraser size={13} /> Effacer tous les tracés et zones</button>
      <LayerList />
    </div>
  )
}

export { Toggle }
