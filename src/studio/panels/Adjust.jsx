import { useState } from 'react'
import { Wand2 } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { HSL_BANDS, DEFAULTS } from '../../engine/params'
import { autoEnhance } from '../../engine/analyze'
import { P, Section, Slider, Chips, Btn, PanelHeader } from '../ui/controls'

export function runAuto() {
  const st = useEditor.getState()
  if (!st.image) return
  const v = autoEnhance(st.image.canvas)
  st.apply(v)
  st.toastMsg('Amélioration automatique appliquée — ajustez à votre goût')
}

export function LightPanel() {
  return (
    <div>
      <PanelHeader kicker="02 — Tonalité" title="Lumière">
        <Btn onClick={runAuto} title="Analyse l’histogramme et corrige exposition, contraste et balance"><Wand2 size={14} /> Auto</Btn>
      </PanelHeader>
      <Section title="Exposition" keys={['exposure', 'brightness', 'contrast']}>
        <P k="exposure" label="Exposition" step={0.01} unit=" EV" track="linear-gradient(90deg,#000,#f4f4f1)" />
        <P k="brightness" label="Luminosité" hint="Tons moyens (gamma)" />
        <P k="contrast" label="Contraste" />
      </Section>
      <Section title="Plage tonale" keys={['highlights', 'shadows', 'whites', 'blacks']}>
        <P k="highlights" label="Hautes lumières" hint="Récupère les ciels brûlés" />
        <P k="shadows" label="Ombres" hint="Débouche les zones sombres" />
        <P k="whites" label="Blancs" />
        <P k="blacks" label="Noirs" />
      </Section>
    </div>
  )
}

const bandTrack = (b, tab) => {
  const c = b.color
  if (tab === 'hslH') return `linear-gradient(90deg, ${shiftHue(c, -32)}, ${c}, ${shiftHue(c, 32)})`
  if (tab === 'hslS') return `linear-gradient(90deg, #7d7d79, ${c})`
  return `linear-gradient(90deg, #111, ${c}, #fff)`
}
function shiftHue(hex, deg) {
  const n = parseInt(hex.slice(1), 16)
  let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = (h * 60 + deg + 360) % 360
  const s = mx ? d / mx : 0, v = mx
  return `hsl(${h} ${Math.round(s * 100)}% ${Math.round(v * 50 + 10)}%)`
}

export function ColorPanel() {
  const [tab, setTab] = useState('hslS')
  const arr = useEditor((s) => s.params[tab])
  const setParam = useEditor((s) => s.setParam)
  const commit = useEditor((s) => s.commit)
  return (
    <div>
      <PanelHeader kicker="03 — Chromie" title="Couleur" />
      <Section title="Balance des blancs" keys={['temperature', 'tint']}>
        <P k="temperature" label="Température" track="linear-gradient(90deg,#3a7bff,#d9d9d4 50%,#ffb21a)" />
        <P k="tint" label="Teinte" hint="Vert ↔ magenta" track="linear-gradient(90deg,#2ecc40,#d9d9d4 50%,#e93cff)" />
      </Section>
      <Section title="Présence" keys={['vibrance', 'saturation', 'hue']}>
        <P k="vibrance" label="Vibrance" hint="Sature les couleurs ternes, protège la peau" />
        <P k="saturation" label="Saturation" track="linear-gradient(90deg,#777,#ff3b30)" />
        <P k="hue" label="Rotation de teinte" unit="°" track="linear-gradient(90deg,#32d2e6,#0a6cff,#8e44ff,#ff3b30,#ffd60a,#34c759,#32d2e6)" />
      </Section>
      <Section title="Mélangeur TSL" keys={['hslH', 'hslS', 'hslL']}>
        <div className="mb-2">
          <Chips size="sm" cols={3} value={tab} onChange={setTab}
            options={[{ value: 'hslH', label: 'Teinte' }, { value: 'hslS', label: 'Saturation' }, { value: 'hslL', label: 'Luminance' }]} />
        </div>
        {HSL_BANDS.map((b, i) => (
          <Slider key={b.id} label={b.label} value={arr[i]} min={-100} max={100} def={0} track={bandTrack(b, tab)}
            onChange={(v) => { const next = [...useEditor.getState().params[tab]]; next[i] = v; setParam(tab, next) }}
            onCommit={commit} />
        ))}
      </Section>
      <Section title="Noir & blanc" keys={['mono', 'monoR', 'monoG', 'monoB']}>
        <P k="mono" label="Intensité" />
        <P k="monoR" label="Filtre rouge" track="linear-gradient(90deg,#222,#ff4d4d)" />
        <P k="monoG" label="Filtre vert" track="linear-gradient(90deg,#222,#4dff88)" />
        <P k="monoB" label="Filtre bleu" track="linear-gradient(90deg,#222,#4d8dff)" />
      </Section>
    </div>
  )
}

export function DetailPanel() {
  return (
    <div>
      <PanelHeader kicker="06 — Matière" title="Détails" />
      <Section title="Netteté" keys={['sharpen', 'texture', 'clarity']}>
        <P k="sharpen" label="Netteté" />
        <P k="texture" label="Texture" hint="Micro-détails (peau, feuillages)" />
        <P k="clarity" label="Clarté" hint="Contraste local des tons moyens" />
      </Section>
      <Section title="Atmosphère" keys={['dehaze']}>
        <P k="dehaze" label="Correction du voile" hint="Positif : retire la brume · négatif : en ajoute" />
      </Section>
      <Section title="Bruit" keys={['denoise']}>
        <P k="denoise" label="Réduction du bruit" hint="Lisse le grain numérique en préservant les contours" />
      </Section>
    </div>
  )
}

export { DEFAULTS }
