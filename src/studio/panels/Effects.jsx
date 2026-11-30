import { Shuffle } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { P, Section, Chips, ColorRow, PanelHeader } from '../ui/controls'

const DUOS = [
  ['#101400', '#D2FF00'], ['#0016EC', '#F0F1FA'], ['#1A0A04', '#FF5C29'], ['#120024', '#FF2D92'],
  ['#002B36', '#7FFFD4'], ['#2B1B00', '#FFD60A'], ['#000000', '#FFFFFF'], ['#3A0CA3', '#F72585'],
]

export default function EffectsPanel() {
  const p = useEditor((s) => s.params)
  const apply = useEditor((s) => s.apply)
  return (
    <div>
      <PanelHeader kicker="08 — Créatif" title="Effets" />
      <Section title="Optique" keys={['vignette', 'vignetteMid', 'vignetteFeather', 'vignetteRound', 'bloom', 'chroma']}>
        <P k="vignette" label="Vignettage" hint="Positif : bords sombres · négatif : bords clairs" />
        {p.vignette !== 0 && (
          <div className="ml-3 border-l border-line pl-3">
            <P k="vignetteMid" label="Point médian" />
            <P k="vignetteFeather" label="Contour progressif" />
            <P k="vignetteRound" label="Arrondi" />
          </div>
        )}
        <P k="bloom" label="Halo lumineux" hint="Diffuse les hautes lumières (effet « dreamy »)" />
        <P k="chroma" label="Aberration chromatique" />
      </Section>

      <Section title="Flou" keys={['blur', 'tilt', 'tiltPos', 'tiltWidth']}>
        <P k="blur" label="Flou gaussien" />
        <P k="tilt" label="Effet miniature" hint="Tilt-shift : net au centre, flou en haut et en bas" />
        {p.tilt > 0 && (
          <div className="ml-3 border-l border-line pl-3">
            <P k="tiltPos" label="Position de la bande" />
            <P k="tiltWidth" label="Largeur nette" />
          </div>
        )}
      </Section>

      <Section title="Film & rétro" keys={['grain', 'grainSize', 'fade', 'lightLeak', 'scanlines', 'glitch']}>
        <P k="grain" label="Grain" />
        {p.grain > 0 && <div className="ml-3 border-l border-line pl-3"><P k="grainSize" label="Taille du grain" /></div>}
        <P k="fade" label="Délavé" hint="Relève les noirs, effet mat" />
        <P k="lightLeak" label="Fuite de lumière" />
        <P k="scanlines" label="Lignes VHS" />
        <P k="glitch" label="Glitch" />
        {(p.glitch > 0 || p.grain > 0) && (
          <button type="button" onClick={() => apply({ seed: Math.round(Math.random() * 1000) / 10 })}
            className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-3 px-2.5 py-1 text-[11.5px] text-paper/75 hover:text-paper">
            <Shuffle size={13} /> Nouveau tirage
          </button>
        )}
      </Section>

      <Section title="Artistique" keys={['oil', 'edges', 'sketch', 'emboss', 'halftone', 'posterize', 'solarize', 'sepia', 'invert']}>
        <P k="oil" label="Peinture à l’huile" />
        <P k="edges" label="Contours encrés" />
        <P k="sketch" label="Croquis au crayon" />
        <P k="halftone" label="Trame (pop art)" />
        <P k="posterize" label="Postérisation" />
        <P k="emboss" label="Relief" />
        <P k="solarize" label="Solarisation" />
        <P k="sepia" label="Sépia" />
        <P k="invert" label="Négatif" />
      </Section>

      <Section title="Bichromie" keys={['duotone', 'duoA', 'duoB']}>
        <P k="duotone" label="Intensité" />
        <div className="mt-1 grid grid-cols-4 gap-1.5">
          {DUOS.map(([a, b]) => (
            <button key={a + b} type="button" onClick={() => apply({ duoA: a, duoB: b, duotone: p.duotone || 100 })}
              className={`h-8 rounded-lg border ${p.duoA === a && p.duoB === b ? 'border-lime ring-2 ring-lime/40' : 'border-line'}`}
              style={{ background: `linear-gradient(90deg, ${a} 0 50%, ${b} 50% 100%)` }} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="flex items-center gap-2 text-[12px] text-paper/70">
            <input type="color" value={p.duoA} onChange={(e) => apply({ duoA: e.target.value })} className="size-6 rounded-full" /> Ombres
          </label>
          <label className="flex items-center gap-2 text-[12px] text-paper/70">
            <input type="color" value={p.duoB} onChange={(e) => apply({ duoB: e.target.value })} className="size-6 rounded-full" /> Lumières
          </label>
        </div>
      </Section>

      <Section title="Déformations & symétrie" keys={['symmetry', 'kaleido', 'swirl', 'bulge', 'pixelate']}>
        <div className="mb-1 text-[12.5px] text-paper/80">Effet miroir (symétrie)</div>
        <Chips size="sm" cols={3} value={p.symmetry} onChange={(v) => apply({ symmetry: v })}
          options={[
            { value: 'none', label: 'Aucun' }, { value: 'lr', label: 'G → D' }, { value: 'rl', label: 'D → G' },
            { value: 'tb', label: 'H → B' }, { value: 'bt', label: 'B → H' }, { value: 'quad', label: '4 quarts' },
          ]} />
        <div className="mt-2"><P k="kaleido" label="Kaléidoscope" step={1} format={(v) => (v < 2 ? 'off' : `${v} seg.`)} /></div>
        <P k="swirl" label="Tourbillon" />
        <P k="bulge" label="Loupe / pincement" />
        <P k="pixelate" label="Pixellisation" />
      </Section>

      <Section title="Cadre" keys={['border', 'borderColor', 'radius']}>
        <P k="border" label="Bordure" />
        {p.border > 0 && <ColorRow value={p.borderColor} onChange={(c) => apply({ borderColor: c })} />}
        <P k="radius" label="Coins arrondis" hint="Exportez en PNG pour garder la transparence" />
      </Section>
    </div>
  )
}
