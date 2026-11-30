import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { loadBitmap } from './renders'

// Section épinglée : une photo prise en miroir, qu'une lame de verre (WebGL)
// remet à l'endroit au fil du défilement — clin d'œil aux expériences de lusion.co.

const VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform float uP; uniform vec2 uRes; uniform vec2 uMouse; uniform float uTime; uniform float uAsp;
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float ca = uRes.x / uRes.y;
  vec2 s = ca > uAsp ? vec2(1.0, uAsp / ca) : vec2(ca / uAsp, 1.0);
  s *= 0.94;
  vec2 par = (uMouse - 0.5) * 0.03;
  vec2 tuv = (uv - 0.5) * s + 0.5 + par;
  float line = mix(1.18, -0.18, uP);
  float wob = sin(uv.y * 9.0 + uTime * 1.6) * 0.006 + sin(uv.y * 23.0 - uTime) * 0.002;
  float d = uv.x - (line + wob);
  float band = 0.085;
  float k = smoothstep(band, 0.0, abs(d));
  vec2 suv = d > 0.0 ? tuv : vec2(1.0 - tuv.x, tuv.y);
  suv.x += sin(d / band * 3.14159) * 0.035 * k;
  float ab = 0.007 * k;
  vec3 col = vec3(texture(uTex, suv + vec2(ab, 0.0)).r, texture(uTex, suv).g, texture(uTex, suv - vec2(ab, 0.0)).b);
  col += pow(k, 2.0) * 0.07;
  col += vec3(0.82, 1.0, 0.0) * pow(k, 10.0) * 0.4;
  col = mix(col, vec3(0.82, 1.0, 0.0), smoothstep(0.0022, 0.0, abs(d)) * 0.95);
  float before = step(d, 0.0) * (1.0 - k);
  float g = luma(col);
  col = mix(col, mix(vec3(g), col, 0.5) * 0.78, before);
  // vignette douce
  vec2 c = vUv - 0.5; col *= 1.0 - dot(c, c) * 0.35;
  o = vec4(col, 1.0);
}`

async function composeTexture() {
  const img = await loadBitmap('/samples/villa.jpg')
  await document.fonts?.load('900 200px "Inter Tight Variable"')
  await document.fonts?.load('700 40px "JetBrains Mono Variable"')
  const W = 1800, H = 1100
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight)
  x.drawImage(img, (W - img.naturalWidth * s) * 0.42, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s)
  const grd = x.createLinearGradient(0, 0, 0, H * 0.6)
  grd.addColorStop(0, 'rgba(0,0,0,.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = grd; x.fillRect(0, 0, W, H)
  x.fillStyle = '#F4F4F1'
  x.font = '900 200px "Inter Tight Variable", sans-serif'
  if ('letterSpacing' in x) x.letterSpacing = '-12px'
  x.textBaseline = 'top'
  x.fillText('BONJOUR', 100, 240)
  if ('letterSpacing' in x) x.letterSpacing = '4px'
  x.font = '700 30px "JetBrains Mono Variable", monospace'
  x.fillStyle = '#0A0A0A'
  const label = 'IMG_2047 · CAMÉRA AVANT'
  const tw = x.measureText(label).width
  x.fillStyle = '#D2FF00'
  x.beginPath(); x.roundRect?.(104, 470, tw + 36, 54, 10); x.fill()
  x.fillStyle = '#0A0A0A'
  x.fillText(label, 122, 482)
  x.font = '700 26px "JetBrains Mono Variable", monospace'
  x.fillStyle = 'rgba(244,244,241,.92)'
  x.fillText('→ SORTIE PLAGE 200 M', 104, H - 150)
  return c
}

export default function MirrorScroll() {
  const root = useRef(null)
  const canvas = useRef(null)
  const prog = useRef({ p: 0, cur: 0 })
  const [step, setStep] = useState(0)
  const labelAfter = useRef(null)
  const labelBefore = useRef(null)

  useEffect(() => {
    const cv = canvas.current
    const gl = cv.getContext('webgl2', { antialias: true })
    if (!gl) return
    let raf = 0, tex = null, alive = true, visible = false
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }
    const pr = gl.createProgram()
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS))
    gl.bindAttribLocation(pr, 0, 'aPos'); gl.linkProgram(pr); gl.useProgram(pr)
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const U = (n) => gl.getUniformLocation(pr, n)
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    const onMove = (e) => { const r = cv.getBoundingClientRect(); mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height }
    window.addEventListener('pointermove', onMove, { passive: true })
    let asp = 1.6
    composeTexture().then((c) => {
      if (!alive) return
      asp = c.width / c.height
      tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop) })
    io.observe(cv)
    const t0 = performance.now()
    function loop() {
      raf = 0
      if (!alive || !visible) return
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      gl.viewport(0, 0, w, h)
      const P = prog.current
      P.cur += (P.p - P.cur) * 0.12
      mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06
      if (tex) {
        gl.uniform1i(U('uTex'), 0)
        gl.uniform1f(U('uP'), P.cur)
        gl.uniform2f(U('uRes'), w, h)
        gl.uniform2f(U('uMouse'), mouse.x, mouse.y)
        gl.uniform1f(U('uTime'), (performance.now() - t0) / 1000)
        gl.uniform1f(U('uAsp'), asp)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      const lx = 1.18 + (-0.18 - 1.18) * P.cur
      if (labelAfter.current) labelAfter.current.style.left = `${Math.max(0, Math.min(100, lx * 100))}%`
      if (labelBefore.current) labelBefore.current.style.left = `${Math.max(0, Math.min(100, lx * 100))}%`
      raf = requestAnimationFrame(loop)
    }
    return () => { alive = false; cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener('pointermove', onMove); if (tex) gl.deleteTexture(tex); gl.deleteBuffer(b); gl.deleteProgram(pr) }
  }, [])

  useGSAP(() => {
    ScrollTrigger.create({
      trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: (self) => {
        const p = self.progress
        prog.current.p = gsap.utils.clamp(0, 1, (p - 0.18) / 0.62)
        setStep(p < 0.3 ? 0 : p < 0.72 ? 1 : 2)
      },
    })
    gsap.from('.mir-head', { yPercent: 100, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 75%' } })
  }, { scope: root })

  const STEPS = [
    ['01', 'Votre caméra avant vous montre un reflet.', 'Comme dans une glace : naturel pour se coiffer, faux pour le reste.'],
    ['02', 'Le fichier garde parfois ce reflet.', 'Texte à l’envers, raie du mauvais côté, logo illisible.'],
    ['03', 'MIROIR le remet à l’endroit. En un clic.', 'Touche H dans le studio. Sans perte, sans envoi, sans compte.'],
  ]

  return (
    <section id="miroir" ref={root} className="relative h-[330vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col px-[var(--pad)] pt-24 pb-[var(--pad)]">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h2 className="overflow-hidden text-[clamp(34px,5.4vw,92px)] leading-[0.9] font-black tracking-[-0.05em] uppercase">
            <span className="mir-head block">Votre selfie</span>
            <span className="mir-head block">vous <em className="serif-i font-normal tracking-[-0.02em] normal-case text-lime">ment</em>.</span>
          </h2>
          <div className="grid max-w-[340px]">
            {STEPS.map(([n, t, d], i) => (
              <div key={n} className={`[grid-area:1/1] transition-all duration-700 ease-[var(--ease-expo)] ${i === step ? 'opacity-100 delay-200' : 'pointer-events-none translate-y-3 opacity-0'}`}>
                <span className="label">{n} / 03</span>
                <p className="mt-2 text-[clamp(18px,1.6vw,24px)] leading-[1.15] font-semibold tracking-[-0.02em]">{t}</p>
                <p className="mt-2 text-[14px] text-paper/55">{d}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] border border-line bg-ink-2" data-cursor="Défilez ↓">
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
          <span ref={labelBefore} className="pointer-events-none absolute top-4 -translate-x-[calc(100%+14px)] rounded-full bg-ink/70 px-3 py-1.5 font-mono text-[11px] tracking-[.16em] whitespace-nowrap text-paper uppercase backdrop-blur">← En miroir</span>
          <span ref={labelAfter} className="pointer-events-none absolute top-4 translate-x-[14px] rounded-full bg-lime px-3 py-1.5 font-mono text-[11px] font-bold tracking-[.16em] whitespace-nowrap text-ink uppercase">À l’endroit →</span>
          <div className="pointer-events-none absolute right-4 bottom-4 flex items-center gap-2 rounded-full bg-ink/70 py-1.5 pr-3 pl-1.5 backdrop-blur">
            <kbd className="grid size-7 place-items-center rounded-full bg-lime font-mono text-[12px] font-bold text-ink">H</kbd>
            <span className="font-mono text-[11px] tracking-wide text-paper/80">dans le studio</span>
          </div>
        </div>
      </div>
    </section>
  )
}
