import { loadImage, workingMax } from '../engine/loader'
import { useEditor } from '../store/editor'

export const SAMPLES = [
  { id: 'villa', src: '/samples/villa.jpg', label: 'Villa' },
  { id: 'jardins', src: '/samples/jardins.jpg', label: 'Jardins' },
  { id: 'salon', src: '/samples/salon.jpg', label: 'Salon' },
  { id: 'piscine', src: '/samples/piscine.jpg', label: 'Piscine' },
]

let maxTexCache = 0
function maxTex() {
  if (maxTexCache) return maxTexCache
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    maxTexCache = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch { maxTexCache = 4096 }
  return maxTexCache
}

export async function openBlob(blob, name = 'photo') {
  const st = useEditor.getState()
  st.busy || useEditor.setState({ busy: { label: 'Ouverture de la photo…' } })
  try {
    const img = await loadImage(blob, { name, maxDim: workingMax(maxTex()) })
    st.setImage(img)
    if (img.exifMirrored) st.toastMsg('Orientation EXIF « miroir » détectée et appliquée')
    return img
  } catch (e) {
    const msg = e.message === 'HEIC'
      ? 'Le format HEIC n’est lisible que dans Safari. Exportez la photo en JPEG depuis Photos.'
      : 'Impossible de lire ce fichier. Essayez un JPEG, PNG, WebP ou AVIF.'
    st.toastMsg(msg, 5000)
    return null
  } finally {
    useEditor.setState({ busy: null })
  }
}

export async function openSample(sample) {
  const res = await fetch(sample.src)
  const blob = await res.blob()
  return openBlob(blob, `${sample.id}.jpg`)
}

export function pickFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*,.heic,.heif,.avif'
    input.onchange = () => resolve(input.files?.[0] || null)
    input.click()
  })
}

export function firstImageFrom(dt) {
  if (!dt) return null
  for (const f of dt.files || []) if (f.type.startsWith('image/') || /\.(heic|heif|avif)$/i.test(f.name)) return f
  for (const it of dt.items || []) if (it.kind === 'file' && it.type.startsWith('image/')) return it.getAsFile()
  return null
}
