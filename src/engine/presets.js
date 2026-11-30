// Filtres (« looks ») : valeurs cibles exprimées dans les unités de l'interface.
// Elles s'ajoutent aux réglages de l'utilisateur, dosées par le curseur d'intensité.

export const LOOKS = [
  // Essentiels / pellicules couleur
  { id: 'portra', name: 'Portra', cat: 'Pellicule', values: { temperature: 12, tint: 4, contrast: -10, fade: 22, saturation: -6, highlights: -15, hslS: [0, 10, 0, -25, 0, 0, 0, 0], hslH: [0, 0, 0, 15, 0, 0, 0, 0], gradeSh: { h: 200, s: 12 }, gradeHi: { h: 40, s: 14 }, grain: 14 } },
  { id: 'ektar', name: 'Ektar', cat: 'Pellicule', values: { saturation: 22, vibrance: 18, contrast: 22, clarity: 10, hslS: [15, 5, 0, 0, 0, 20, 0, 0] } },
  { id: 'chrome', name: 'Chrome', cat: 'Pellicule', values: { contrast: 18, saturation: -28, shadows: -10, gradeSh: { h: 205, s: 16 }, gradeHi: { h: 42, s: 10 }, hslS: [0, -5, -20, -30, 0, -15, 0, 0], hslH: [0, 0, 0, 0, 0, -15, 0, 0], curves: { rgb: [[0, 0.04], [0.25, 0.22], [0.75, 0.8], [1, 0.97]] } } },
  { id: 'velvia', name: 'Velvia', cat: 'Pellicule', values: { saturation: 35, vibrance: 20, contrast: 25, blacks: -12, dehaze: 8, hslS: [10, 0, 0, 20, 10, 25, 0, 0] } },
  { id: 'kodachrome', name: 'Kodachrome', cat: 'Pellicule', values: { contrast: 30, saturation: 18, temperature: 6, shadows: -12, hslS: [18, 12, 10, 0, 0, 5, 0, 0], curves: { rgb: [[0, 0], [0.22, 0.17], [0.75, 0.82], [1, 1]] } } },
  { id: 'nordique', name: 'Nordique', cat: 'Pellicule', values: { temperature: -24, exposure: 0.2, contrast: -14, saturation: -22, fade: 18, highlights: -10 } },
  { id: 'dore', name: 'Heure dorée', cat: 'Pellicule', values: { temperature: 38, tint: 6, highlights: -20, shadows: 18, vibrance: 22, gradeHi: { h: 40, s: 28 }, bloom: 22 } },
  { id: 'pastel', name: 'Pastel', cat: 'Pellicule', values: { contrast: -26, fade: 30, saturation: -18, exposure: 0.2, highlights: -20, temperature: 4 } },
  // Ciné
  { id: 'cine', name: 'Teal & Orange', cat: 'Ciné', values: { gradeSh: { h: 192, s: 38 }, gradeHi: { h: 32, s: 30 }, contrast: 18, saturation: -6, vignette: 22, highlights: -20, hslH: [0, -8, 0, 25, 0, -10, 0, 0], curves: { rgb: [[0, 0.03], [0.25, 0.2], [0.75, 0.8], [1, 0.98]] } } },
  { id: 'neon', name: 'Néon nuit', cat: 'Ciné', values: { temperature: -18, tint: 22, gradeSh: { h: 250, s: 45 }, gradeHi: { h: 320, s: 35 }, contrast: 25, saturation: 15, bloom: 30, chroma: 12, vignette: 30 } },
  { id: 'dune', name: 'Désert', cat: 'Ciné', values: { temperature: 35, tint: 6, contrast: 15, saturation: -10, gradeSh: { h: 30, s: 20 }, gradeHi: { h: 45, s: 25 }, fade: 10, dehaze: -10, hslS: [0, 10, 10, -40, -30, -40, 0, 0] } },
  { id: 'matrix', name: 'Code vert', cat: 'Ciné', values: { tint: -38, gradeSh: { h: 130, s: 40 }, gradeHi: { h: 90, s: 12 }, contrast: 28, saturation: -30, vignette: 25 } },
  { id: 'drama', name: 'Dramatique', cat: 'Ciné', values: { clarity: 48, contrast: 28, highlights: -40, shadows: 30, saturation: -14, vignette: 35, dehaze: 18 } },
  // Noir & blanc
  { id: 'noir', name: 'Noir', cat: 'N&B', values: { mono: 100, contrast: 45, clarity: 22, grain: 22, vignette: 30, blacks: -15, monoR: 20 } },
  { id: 'trix', name: 'Tri-X 400', cat: 'N&B', values: { mono: 100, contrast: 18, fade: 18, grain: 40, grainSize: 45, monoR: 10, monoG: 10, curves: { rgb: [[0, 0.05], [0.3, 0.26], [0.7, 0.76], [1, 0.97]] } } },
  { id: 'selenium', name: 'Sélénium', cat: 'N&B', values: { mono: 100, contrast: 25, gradeSh: { h: 220, s: 18 }, gradeHi: { h: 210, s: 6 } } },
  { id: 'ir', name: 'Infrarouge', cat: 'N&B', values: { mono: 100, monoG: 100, monoB: -70, monoR: 30, contrast: 25, bloom: 25, grain: 15 } },
  { id: 'sepia', name: 'Sépia', cat: 'N&B', values: { sepia: 85, fade: 18, vignette: 30, grain: 12, contrast: -5 } },
  // Rétro
  { id: 'polaroid', name: 'Polaroid', cat: 'Rétro', values: { temperature: 10, fade: 38, saturation: -15, contrast: -14, gradeHi: { h: 52, s: 22 }, gradeSh: { h: 200, s: 16 }, vignette: 18 } },
  { id: 'seventies', name: '1974', cat: 'Rétro', values: { temperature: 28, tint: 10, fade: 32, saturation: -10, gradeSh: { h: 28, s: 22 }, grain: 28, lightLeak: 25, vignette: 20 } },
  { id: 'lomo', name: 'Lomo', cat: 'Rétro', values: { vignette: 70, vignetteMid: 35, saturation: 30, contrast: 35, chroma: 18, temperature: -6 } },
  { id: 'vhs', name: 'VHS', cat: 'Rétro', values: { scanlines: 55, chroma: 40, glitch: 18, saturation: 12, grain: 20, blur: 6, fade: 12 } },
  // Créatif
  { id: 'lime', name: 'Lime', cat: 'Créatif', values: { duotone: 100, duoA: '#101400', duoB: '#D2FF00', contrast: 10 } },
  { id: 'electric', name: 'Électrique', cat: 'Créatif', values: { duotone: 100, duoA: '#0016EC', duoB: '#F0F1FA', contrast: 12 } },
  { id: 'spark', name: 'Braise', cat: 'Créatif', values: { duotone: 100, duoA: '#1A0A04', duoB: '#FF5C29', contrast: 10 } },
  { id: 'bd', name: 'Bande dessinée', cat: 'Créatif', values: { posterize: 60, edges: 70, saturation: 25, contrast: 10 } },
  { id: 'paint', name: 'Peinture', cat: 'Créatif', values: { oil: 60, saturation: 18, clarity: 10 } },
  { id: 'sketch', name: 'Croquis', cat: 'Créatif', values: { sketch: 100 } },
  { id: 'pop', name: 'Pop art', cat: 'Créatif', values: { halftone: 45, saturation: 40, contrast: 30 } },
]

export const LOOKS_BY_ID = Object.fromEntries(LOOKS.map((l) => [l.id, l]))
export const LOOK_CATS = ['Pellicule', 'Ciné', 'N&B', 'Rétro', 'Créatif']
