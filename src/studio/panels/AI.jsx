import { useState } from 'react'
import { Wand2, Scissors, Sparkles, Download } from 'lucide-react'
import { useEditor } from '../../store/editor'
import { Chips, ColorRow, P, PanelHeader, Note, Btn } from '../ui/controls'
import { runAuto } from './Adjust'

async function removeBackground(canvas, onProgress) {
  const mod = await import('@imgly/background-removal')
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'))
  const out = await mod.removeBackground(blob, {
    model: 'isnet_fp16',
    output: { format: 'image/png', quality: 1 },
    progress: (key, cur, total) => onProgress(key, total ? cur / total : 0),
  })
  const bmp = await createImageBitmap(out)
  const m = document.createElement('canvas')
  m.width = canvas.width
  m.height = canvas.height
  m.getContext('2d').drawImage(bmp, 0, 0, m.width, m.height)
  bmp.close?.()
  return m
}

const BG_MODES = [
  { value: 'none', label: 'Original' },
  { value: 'transparent', label: 'Transparent' },
  { value: 'color', label: 'Couleur' },
  { value: 'studio', label: 'Studio' },
  { value: 'blur', label: 'Portrait' },
  { value: 'bw', label: 'Color splash' },
]

export default function AIPanel() {
  const image = useEditor((s) => s.image)
  const mask = useEditor((s) => s.mask)
  const p = useEditor((s) => s.params)
  const apply = useEditor((s) => s.apply)
  const [state, setState] = useState(null)

  const run = async () => {
    if (!image) return
    setState({ label: 'Préparation…', progress: 0 })
    try {
      const m = await removeBackground(image.canvas, (key, k) => {
        const label = key.startsWith('fetch') ? 'Téléchargement du modèle (une seule fois)…' : 'Analyse de la photo…'
        setState({ label, progress: k })
      })
      useEditor.getState().setMask(m)
      useEditor.getState().toastMsg('Arrière-plan détouré — choisissez un fond')
      setState(null)
    } catch (e) {
      console.error(e)
      setState({ error: 'Le détourage a échoué. Vérifiez votre connexion (le modèle est téléchargé au premier usage) puis réessayez.' })
    }
  }

  return (
    <div>
      <PanelHeader kicker="09 — Intelligence" title="Studio IA" />

      <div className="mt-2 rounded-2xl border border-line bg-ink-3 p-4">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-paper text-ink"><Wand2 size={17} /></div>
          <div>
            <p className="text-[13.5px] font-bold">Amélioration automatique</p>
            <p className="text-[11.5px] text-paper/55">Exposition, contraste, balance des blancs</p>
          </div>
        </div>
        <Btn variant="paper" className="mt-3 w-full" onClick={runAuto}><Sparkles size={15} /> Améliorer en un clic</Btn>
      </div>

      <div className="mt-3 rounded-2xl border border-line bg-ink-3 p-4">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-lime text-ink"><Scissors size={17} /></div>
          <div>
            <p className="text-[13.5px] font-bold">Détourage de l’arrière-plan</p>
            <p className="text-[11.5px] text-paper/55">Réseau de neurones exécuté sur votre appareil</p>
          </div>
        </div>
        {!mask && !state && <Btn variant="lime" className="mt-3 w-full" onClick={run}><Scissors size={15} /> Détourer le sujet</Btn>}
        {state && !state.error && (
          <div className="mt-3">
            <div className="flex justify-between text-[11.5px] text-paper/70"><span>{state.label}</span><span className="font-mono">{Math.round((state.progress || 0) * 100)}%</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper/10">
              <div className="h-full rounded-full bg-lime transition-[width] duration-300" style={{ width: `${Math.max(4, (state.progress || 0) * 100)}%` }} />
            </div>
          </div>
        )}
        {state?.error && (
          <div className="mt-3">
            <p className="text-[11.5px] text-spark">{state.error}</p>
            <Btn className="mt-2 w-full" onClick={run}>Réessayer</Btn>
          </div>
        )}
        {mask && (
          <div className="mt-3">
            <div className="mb-1.5 text-[12.5px] text-paper/80">Arrière-plan</div>
            <Chips size="sm" cols={3} value={p.bgMode} onChange={(v) => apply({ bgMode: v })} options={BG_MODES} />
            {(p.bgMode === 'color' || p.bgMode === 'studio') && (
              <ColorRow value={p.bgColor} onChange={(c) => apply({ bgColor: c })}
                swatches={['#F4F4F1', '#0A0A0A', '#D2FF00', '#0016EC', '#FF5C29', '#F6D6C8', '#BFD7EA', '#1E3A2F', '#FF2D92', '#FFD60A']} />
            )}
            {p.bgMode === 'blur' && <P k="bgBlur" label="Intensité du flou" />}
            <div className="mt-2 flex gap-2">
              <Btn className="flex-1" onClick={() => { apply({ bgMode: 'transparent' }); useEditor.setState({ panel: 'export', exportFormat: 'image/png' }) }}><Download size={14} /> PNG détouré</Btn>
              <Btn onClick={() => { useEditor.getState().setMask(null); apply({ bgMode: 'none' }) }}>Retirer</Btn>
            </div>
          </div>
        )}
      </div>

      <Note>
        Le modèle de détourage (~40 Mo) est téléchargé une seule fois depuis le CDN d’IMG.LY, puis tout le calcul se fait localement :
        votre photo ne quitte jamais votre appareil.
      </Note>
    </div>
  )
}
