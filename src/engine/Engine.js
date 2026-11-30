import { VS, COPY_FS, BLUR_FS, DEVELOP_FS, FINAL_FS } from './shaders'
import { computeGeometry, toGL } from './geometry'
import { buildLUT, isIdentity } from './curves'

export const hexToRgb = (hex) => {
  const h = (hex || '#000000').replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const hsv2rgb = (h, s, v) => {
  const f = (n) => {
    const k = (n + h * 6) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return [f(5), f(3), f(1)]
}
const chromaVec = (h, s, k) => {
  const [r, g, b] = hsv2rgb(((h % 360) + 360) % 360 / 360, 1, 1)
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return [(r - l) * s * k, (g - l) * s * k, (b - l) * s * k]
}

const SYM = { none: 0, lr: 1, rl: 2, tb: 3, bt: 4, quad: 5 }
const BG = { none: 0, transparent: 1, color: 2, blur: 3, bw: 4, studio: 5 }

const DEV_KEYS = ['exposure', 'brightness', 'contrast', 'highlights', 'shadows', 'whites', 'blacks', 'temperature', 'tint',
  'vibrance', 'saturation', 'hue', 'hslH', 'hslS', 'hslL', 'mono', 'monoR', 'monoG', 'monoB', 'curves', 'gradeSh', 'gradeMid',
  'gradeHi', 'gradeBalance', 'sharpen', 'clarity', 'texture', 'dehaze', 'denoise', '_presetCurves', '_presetAmount']
const AUX_KEYS = ['blur', 'tilt', 'bgBlur', 'bgMode', 'bloom']

export class Engine {
  constructor(canvas, { preserve = true } = {}) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', {
      alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: preserve,
      antialias: false, depth: false, stencil: false, powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('WEBGL2_UNAVAILABLE')
    this.gl = gl
    this.maxTex = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
    const vbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    this.vao = gl.createVertexArray()
    gl.bindVertexArray(this.vao)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.progs = {
      copy: this.program(COPY_FS), blur: this.program(BLUR_FS),
      develop: this.program(DEVELOP_FS), final: this.program(FINAL_FS),
    }
    this.targets = {}
    this.lut = this.makeTex(256, 1)
    this.dummy = this.makeTex(1, 1, { data: new Uint8Array([0, 0, 0, 255]) })
    this.dirty = { dev: true, aux: true }
    this.blurTex = null
    this.bloomTex = null
    this.maskTex = null
    this.raf = 0
    this.onRender = null
    this.lost = false
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true })
  }

  // ———————————————————————— outils WebGL
  program(fs) {
    const gl = this.gl
    const sh = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      return s
    }
    const p = gl.createProgram()
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs))
    gl.bindAttribLocation(p, 0, 'aPos')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    return { p, loc: new Map() }
  }
  use(pr) { this.gl.useProgram(pr.p); this.cur = pr }
  L(n) {
    const m = this.cur.loc
    if (!m.has(n)) m.set(n, this.gl.getUniformLocation(this.cur.p, n))
    return m.get(n)
  }
  f(n, ...v) {
    const l = this.L(n); if (!l) return
    const gl = this.gl
    if (v.length === 1) gl.uniform1f(l, v[0])
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1])
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2])
    else gl.uniform4f(l, v[0], v[1], v[2], v[3])
  }
  i(n, v) { const l = this.L(n); if (l) this.gl.uniform1i(l, v) }
  fv(n, a) { const l = this.L(n); if (l) this.gl.uniform1fv(l, a) }
  m3(n, m) { const l = this.L(n); if (l) this.gl.uniformMatrix3fv(l, false, m) }
  bind(unit, name, t) {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    this.i(name, unit)
  }
  makeTex(w, h, { data = null, mip = false } = {}) {
    const gl = this.gl
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    return t
  }
  target(name, w, h, { mip = false } = {}) {
    const gl = this.gl
    let t = this.targets[name]
    if (t && t.w === w && t.h === h && t.mip === mip) return t
    if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb) }
    const tex = this.makeTex(w, h, { mip })
    const fb = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    t = { tex, fb, w, h, mip }
    this.targets[name] = t
    return t
  }
  draw(t) {
    const gl = this.gl
    if (t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h) }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height) }
    gl.bindVertexArray(this.vao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  levelSize(lod) { return [Math.max(1, this.W >> lod), Math.max(1, this.H >> lod)] }
  blurInto(srcTex, lod, sigma, name, bright = 0) {
    const [w, h] = this.levelSize(lod)
    const tmp = this.target(name + '_t', w, h)
    const out = this.target(name, w, h)
    this.use(this.progs.blur)
    this.bind(0, 'uTex', srcTex)
    this.f('uLod', lod); this.f('uSigma', sigma); this.f('uBright', bright); this.f('uDir', 1 / w, 0)
    this.draw(tmp)
    this.bind(0, 'uTex', tmp.tex)
    this.f('uLod', 0); this.f('uBright', 0); this.f('uDir', 0, 1 / h)
    this.draw(out)
    return out
  }

  // ———————————————————————— image & masque
  setImage(source) {
    const gl = this.gl
    if (this.src) gl.deleteTexture(this.src)
    this.W = source.width
    this.H = source.height
    this.src = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.src)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.generateMipmap(gl.TEXTURE_2D)
    const maxDim = Math.max(this.W, this.H)
    this.blurInto(this.src, 0, 1.6, 'b1')
    this.blurInto(this.src, Math.min(2, Math.floor(Math.log2(maxDim)) - 1), 2.5, 'b2')
    this.blurInto(this.src, Math.max(0, Math.floor(Math.log2(maxDim / 192))), 3, 'bL')
    this.setMask(null)
    this.dirty.dev = true
    this.dirty.aux = true
    this.devSig = null
    this.requestRender()
  }

  setMask(source) {
    const gl = this.gl
    if (this.maskTex) { gl.deleteTexture(this.maskTex); this.maskTex = null }
    if (source) {
      this.maskTex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    }
    this.requestRender()
  }

  // ———————————————————————— paramètres & vue
  setParams(p) {
    const devSig = JSON.stringify(DEV_KEYS.map((k) => p[k]))
    if (devSig !== this.devSig) { this.devSig = devSig; this.dirty.dev = true }
    const auxSig = JSON.stringify(AUX_KEYS.map((k) => p[k]))
    if (auxSig !== this.auxSig) { this.auxSig = auxSig; this.dirty.aux = true }
    this.params = p
    this.requestRender()
  }
  setView(v) { this.view = v; this.requestRender() }
  geometry(cropMode) { return computeGeometry(this.params, this.W, this.H, { ignoreCrop: !!cropMode }) }

  requestRender() {
    if (this.raf) return
    this.raf = requestAnimationFrame(() => {
      this.raf = 0
      this.render()
    })
  }

  // ———————————————————————— passes
  prepare() {
    if (this.dirty.dev) { this.develop(); this.dirty.dev = false; this.dirty.aux = true }
    if (this.dirty.aux) { this.updateAux(); this.dirty.aux = false }
  }

  develop() {
    const p = this.params
    const gl = this.gl
    const curveSig = JSON.stringify([p.curves, p._presetCurves, p._presetAmount])
    if (curveSig !== this.curveSig) {
      this.curveSig = curveSig
      const c = p.curves
      const ident = isIdentity(c.rgb) && isIdentity(c.r) && isIdentity(c.g) && isIdentity(c.b) && !p._presetCurves
      this.useLut = !ident
      if (!ident) {
        gl.bindTexture(gl.TEXTURE_2D, this.lut)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildLUT(c, p._presetCurves, p._presetAmount))
      }
    }
    const dev = this.target('dev', this.W, this.H, { mip: true })
    this.use(this.progs.develop)
    this.bind(0, 'uSrc', this.src)
    this.bind(1, 'uB1', this.targets.b1.tex)
    this.bind(2, 'uB2', this.targets.b2.tex)
    this.bind(3, 'uBL', this.targets.bL.tex)
    this.bind(4, 'uLut', this.lut)
    this.f('uSharpen', p.sharpen / 100)
    this.f('uClarity', p.clarity / 100)
    this.f('uTexture', p.texture / 100)
    this.f('uDehaze', p.dehaze / 100)
    this.f('uDenoise', p.denoise / 100)
    // balance des blancs
    const t = p.temperature / 100, m = p.tint / 100
    let r = 2 ** (t * 0.5), g = 1, b = 2 ** (-t * 0.5)
    g *= 2 ** (-m * 0.38); r *= 2 ** (m * 0.12); b *= 2 ** (m * 0.12)
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
    this.f('uWB', r / l, g / l, b / l)
    this.f('uExposure', p.exposure)
    this.f('uContrast', p.contrast / 100)
    this.f('uHighlights', p.highlights / 100)
    this.f('uShadows', p.shadows / 100)
    this.f('uWhites', p.whites / 100)
    this.f('uBlacks', p.blacks / 100)
    this.f('uBrightness', p.brightness / 100)
    this.f('uSaturation', p.saturation / 100)
    this.f('uVibrance', p.vibrance / 100)
    this.f('uHue', p.hue)
    const hasHsl = [...p.hslH, ...p.hslS, ...p.hslL].some((v) => v !== 0)
    this.i('uHasHsl', hasHsl ? 1 : 0)
    this.fv('uHslH', p.hslH.map((v) => v / 100))
    this.fv('uHslS', p.hslS.map((v) => v / 100))
    this.fv('uHslL', p.hslL.map((v) => v / 100))
    this.f('uMono', p.mono / 100)
    this.f('uMonoMix', p.monoR / 100, p.monoG / 100, p.monoB / 100)
    this.i('uUseLut', this.useLut ? 1 : 0)
    this.f('uGradeSh', ...chromaVec(p.gradeSh.h, p.gradeSh.s / 100, 0.34))
    this.f('uGradeMid', ...chromaVec(p.gradeMid.h, p.gradeMid.s / 100, 0.24))
    this.f('uGradeHi', ...chromaVec(p.gradeHi.h, p.gradeHi.s / 100, 0.3))
    this.f('uGradeBal', p.gradeBalance / 100)
    this.draw(dev)
    gl.bindTexture(gl.TEXTURE_2D, dev.tex)
    gl.generateMipmap(gl.TEXTURE_2D)
  }

  updateAux() {
    const p = this.params
    const dev = this.targets.dev
    const maxDim = Math.max(this.W, this.H)
    let sigma = 0
    if (p.blur > 0) sigma = (p.blur / 100) * 0.025 * maxDim + 0.6
    else if (p.tilt > 0) sigma = 0.011 * maxDim
    if (p.bgMode === 'blur' && this.maskTex) sigma = Math.max(sigma, (p.bgBlur / 100) * 0.03 * maxDim + 1)
    if (sigma > 0.3) {
      let lod = 0
      while (sigma / (1 << lod) > 6 && lod < 9) lod++
      this.blurTex = this.blurInto(dev.tex, lod, sigma / (1 << lod), 'bd').tex
    } else this.blurTex = null
    if (p.bloom > 0) {
      const lod = Math.max(0, Math.floor(Math.log2(maxDim / 320)))
      this.bloomTex = this.blurInto(dev.tex, lod, 6, 'bloom', 0.52).tex
    } else this.bloomTex = null
  }

  final(t, rect, geo, { canvasW, canvasH, premult, flipY, lod, outW, outH, dither = 1 }) {
    const p = this.params
    this.use(this.progs.final)
    this.bind(0, 'uDev', this.targets.dev.tex)
    this.bind(1, 'uBlurTex', this.blurTex || this.dummy)
    this.bind(2, 'uBloomTex', this.bloomTex || this.dummy)
    this.bind(3, 'uMask', this.maskTex || this.dummy)
    this.i('uHasBlurTex', this.blurTex ? 1 : 0)
    this.i('uHasBloom', this.bloomTex ? 1 : 0)
    this.i('uHasMask', this.maskTex ? 1 : 0)
    this.m3('uM', toGL(geo.M))
    this.f('uView', rect.x, rect.y, rect.w, rect.h)
    this.f('uCanvas', canvasW, canvasH)
    this.f('uOut', outW, outH)
    this.f('uSrcTexel', 1 / this.W, 1 / this.H)
    this.f('uLod', lod)
    this.f('uFxScale', Math.max(1, Math.max(this.W, this.H) / 1600))
    this.i('uPremult', premult)
    this.i('uFlipY', flipY)
    this.i('uDither', dither)
    this.f('uDistort', p.distortion / 100)
    this.f('uSwirl', p.swirl / 100)
    this.f('uBulge', p.bulge / 100)
    this.f('uKaleido', p.kaleido)
    this.i('uSym', SYM[p.symmetry] || 0)
    this.f('uGlitch', p.glitch / 100)
    this.f('uSeed', p.seed)
    const px = p.pixelate > 0 ? Math.max(2, (p.pixelate / 100) ** 1.4 * 0.07 * Math.max(outW, outH)) : 0
    this.f('uPixel', px)
    this.f('uChroma', p.chroma / 100)
    this.f('uOil', p.oil / 100)
    this.f('uEdges', p.edges / 100)
    this.f('uSketch', p.sketch / 100)
    this.f('uEmboss', p.emboss / 100)
    this.f('uBlurAmt', p.blur / 100)
    this.f('uTilt', p.tilt / 100)
    this.f('uTiltPos', p.tiltPos / 100)
    this.f('uTiltWidth', p.tiltWidth / 100)
    this.f('uBloom', p.bloom / 100)
    this.i('uBgMode', BG[p.bgMode] || 0)
    this.f('uBgColor', ...hexToRgb(p.bgColor))
    this.f('uInvert', p.invert / 100)
    this.f('uPoster', p.posterize / 100)
    this.f('uSolar', p.solarize / 100)
    this.f('uSepia', p.sepia / 100)
    this.f('uDuo', p.duotone / 100)
    this.f('uDuoA', ...hexToRgb(p.duoA))
    this.f('uDuoB', ...hexToRgb(p.duoB))
    this.f('uHalftone', p.halftone / 100)
    this.f('uFade', p.fade / 100)
    this.f('uLeak', p.lightLeak / 100)
    this.f('uScan', p.scanlines / 100)
    this.f('uVig', p.vignette / 100)
    this.f('uVigMid', 0.15 + (p.vignetteMid / 100) * 0.85)
    this.f('uVigFeather', 0.05 + (p.vignetteFeather / 100) * 0.95)
    this.f('uVigRound', p.vignetteRound / 100)
    this.f('uGrain', p.grain / 100)
    this.f('uGrainSize', p.grainSize / 100)
    this.f('uBorder', p.border / 100)
    this.f('uRadius', p.radius / 100)
    this.f('uBorderColor', ...hexToRgb(p.borderColor))
    this.draw(t)
  }

  render() {
    if (this.lost || this.disposed || !this.src || !this.params || !this.view) return
    this.prepare()
    const gl = this.gl
    const { rect, cropMode } = this.view
    const geo = this.geometry(cropMode)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const lod = Math.max(0, Math.log2(geo.outW / Math.max(1, rect.w)) - 0.35)
    this.final(null, rect, geo, {
      canvasW: this.canvas.width, canvasH: this.canvas.height, premult: 1, flipY: 1,
      lod, outW: geo.outW, outH: geo.outH,
    })
    this.onRender?.()
  }

  // Rendu hors écran → pixels RGBA non prémultipliés, ligne 0 = haut de l'image
  readPixels(outW, outH, { cropMode = false, name = 'out' } = {}) {
    if (!this.src || !this.params) return null
    this.prepare()
    const gl = this.gl
    const geo = this.geometry(cropMode)
    const t = this.target(name, outW, outH)
    const lod = Math.max(0, Math.log2(geo.outW / outW))
    this.final(t, { x: 0, y: 0, w: outW, h: outH }, geo, {
      canvasW: outW, canvasH: outH, premult: 0, flipY: 0, lod, outW, outH,
    })
    const px = new Uint8ClampedArray(outW * outH * 4)
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb)
    gl.readPixels(0, 0, outW, outH, gl.RGBA, gl.UNSIGNED_BYTE, px)
    if (outW * outH > 4096 * 4096) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); delete this.targets[name] }
    return px
  }

  toCanvas(outW, outH, canvas) {
    const px = this.readPixels(outW, outH)
    if (!px) return null
    const c = canvas || document.createElement('canvas')
    c.width = outW
    c.height = outH
    c.getContext('2d').putImageData(new ImageData(px, outW, outH), 0, 0)
    return c
  }

  histogram(size = 220) {
    if (!this.src || !this.params) return null
    const geo = this.geometry(false)
    const s = Math.min(1, size / Math.max(geo.outW, geo.outH))
    const w = Math.max(1, Math.round(geo.outW * s)), h = Math.max(1, Math.round(geo.outH * s))
    const px = this.readPixels(w, h, { name: 'hist' })
    const r = new Uint32Array(256), g = new Uint32Array(256), b = new Uint32Array(256), l = new Uint32Array(256)
    let clipLo = 0, clipHi = 0, n = 0
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 8) continue
      const R = px[i], G = px[i + 1], B = px[i + 2]
      r[R]++; g[G]++; b[B]++
      const L = Math.round(0.2126 * R + 0.7152 * G + 0.0722 * B)
      l[L]++
      if (L <= 2) clipLo++
      if (L >= 253) clipHi++
      n++
    }
    return { r, g, b, l, clipLo: n ? clipLo / n : 0, clipHi: n ? clipHi / n : 0 }
  }

  // lose = false quand le canvas peut être réutilisé (double montage de React en mode strict)
  dispose({ lose = true } = {}) {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.disposed = true
    const gl = this.gl
    Object.values(this.targets).forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb) })
    this.targets = {}
    ;[this.src, this.lut, this.dummy, this.maskTex].forEach((t) => t && gl.deleteTexture(t))
    Object.values(this.progs).forEach((p) => gl.deleteProgram(p.p))
    if (lose) gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

export function webgl2Supported() {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}
