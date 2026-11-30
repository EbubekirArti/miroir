// Shaders GLSL ES 3.00 du moteur MIROIR.

export const VS = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const COMMON = /* glsl */ `
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 srgb2lin(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 lin2srgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
`

// Copie / sous-échantillonnage
export const COPY_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform float uLod;
void main() { o = textureLod(uTex, vUv, uLod); }`

// Flou gaussien séparable, avec option « passe lumineuse » (pour le halo)
export const BLUR_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform float uLod; uniform vec2 uDir; uniform float uSigma;
uniform float uBright;
${COMMON}
vec4 fetch(vec2 uv) {
  vec4 c = textureLod(uTex, uv, uLod);
  if (uBright > 0.0) { float l = luma(c.rgb); c.rgb *= smoothstep(uBright, uBright + 0.25, l); }
  return c;
}
void main() {
  float s = max(uSigma, 0.35);
  int r = int(min(ceil(s * 2.6), 24.0));
  vec4 acc = fetch(vUv); float ws = 1.0;
  for (int i = 1; i <= 24; i++) {
    if (i > r) break;
    float w = exp(-float(i * i) / (2.0 * s * s));
    acc += (fetch(vUv + uDir * float(i)) + fetch(vUv - uDir * float(i))) * w;
    ws += 2.0 * w;
  }
  o = acc / ws;
}`

// Passe « développement » : détails, lumière, couleur, courbes, étalonnage (espace source)
export const DEVELOP_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc, uB1, uB2, uBL, uLut;
uniform float uSharpen, uClarity, uTexture, uDehaze, uDenoise;
uniform vec3 uWB;
uniform float uExposure, uContrast, uHighlights, uShadows, uWhites, uBlacks, uBrightness;
uniform float uSaturation, uVibrance, uHue;
uniform float uHslH[8], uHslS[8], uHslL[8];
uniform int uHasHsl, uUseLut;
uniform float uMono; uniform vec3 uMonoMix;
uniform vec3 uGradeSh, uGradeMid, uGradeHi; uniform float uGradeBal;
${COMMON}
const float CENTERS[9] = float[9](0.0, 30.0, 60.0, 120.0, 180.0, 225.0, 270.0, 315.0, 360.0);
vec3 softClip(vec3 c) {
  vec3 k = vec3(0.82);
  vec3 over = max(c - k, 0.0);
  return min(c, k) + (1.0 - k) * (1.0 - exp(-over / (1.0 - k)));
}
void main() {
  vec4 src = textureLod(uSrc, vUv, 0.0);
  vec3 c = src.rgb;
  vec3 f = textureLod(uB1, vUv, 0.0).rgb;
  vec3 m = textureLod(uB2, vUv, 0.0).rgb;
  vec3 L = textureLod(uBL, vUv, 0.0).rgb;

  // — Réduction du bruit
  if (uDenoise > 0.0) {
    float e = smoothstep(0.015, 0.11, abs(luma(c) - luma(f)));
    c = mix(c, f, uDenoise * (1.0 - e) * 0.9);
    float lc = luma(c);
    c = mix(c, lc + (m - luma(m)), uDenoise * 0.55);
  }
  // — Netteté (masque flou sur la luminance), texture, clarté
  c += (luma(c) - luma(f)) * uSharpen * 3.2;
  c += (luma(f) - luma(m)) * uTexture * 2.2;
  float lc0 = luma(c);
  float lMid = luma(mix(m, L, 0.6));
  float midw = 1.0 - pow(abs(clamp(lc0, 0.0, 1.0) * 2.0 - 1.0), 2.0);
  c += (lc0 - lMid) * uClarity * 1.25 * midw;
  // — Correction du voile (approximation « canal sombre »)
  if (uDehaze > 0.0) {
    float dark = min(min(L.r, L.g), L.b);
    float t = max(1.0 - uDehaze * 0.92 * dark, 0.12);
    c = (c - 0.96 * (1.0 - t)) / t;
    c = mix(vec3(luma(c)), c, 1.0 + uDehaze * 0.2);
  } else if (uDehaze < 0.0) {
    c = mix(c, vec3(0.86, 0.88, 0.9), -uDehaze * 0.5);
  }

  // — Balance des blancs & exposition en lumière linéaire
  vec3 lin = srgb2lin(c);
  lin *= uWB;
  lin *= exp2(uExposure);
  // Ombres / hautes lumières locales (masque issu du grand flou)
  float lL = luma(L);
  float ld = mix(clamp(luma(c), 0.0, 1.0), lL, 0.65);
  float ws = pow(1.0 - smoothstep(0.0, 0.55, ld), 2.0);
  float wh = pow(smoothstep(0.42, 1.0, ld), 2.0);
  lin *= exp2(uShadows * 1.7 * ws + uHighlights * 1.5 * wh);
  vec3 d = softClip(lin2srgb(lin));

  // — Blancs / noirs, luminosité, contraste
  float bp = -uBlacks * 0.09;
  float wp = 1.0 - uWhites * 0.22;
  d = (d - bp) / max(wp - bp, 0.05);
  d = pow(max(d, 0.0), vec3(exp2(-uBrightness * 0.95)));
  d = clamp(d, 0.0, 1.0);
  if (uContrast >= 0.0) d = mix(d, d * d * (3.0 - 2.0 * d), uContrast * 1.1);
  else d = 0.5 + (d - 0.5) * (1.0 + uContrast * 0.65);

  // — Mélangeur TSL par bande de couleur
  vec3 hsv = rgb2hsv(clamp(d, 0.0, 1.0));
  float sat0 = hsv.y;
  if (uHasHsl == 1) {
    float hd = hsv.x * 360.0;
    int i0 = 0;
    for (int i = 0; i < 8; i++) { if (hd >= CENTERS[i] && hd < CENTERS[i + 1]) i0 = i; }
    int i1 = i0 == 7 ? 0 : i0 + 1;
    float t = (hd - CENTERS[i0]) / (CENTERS[i0 + 1] - CENTERS[i0]);
    t = t * t * (3.0 - 2.0 * t);
    float hs = mix(uHslH[i0], uHslH[i1], t);
    float ss = mix(uHslS[i0], uHslS[i1], t);
    float ls = mix(uHslL[i0], uHslL[i1], t);
    float sw = smoothstep(0.04, 0.35, sat0);
    hsv.x = fract(hsv.x + hs * (32.0 / 360.0) * sw);
    hsv.y = clamp(hsv.y * (1.0 + ss), 0.0, 1.0);
    d = hsv2rgb(hsv);
    d *= 1.0 + ls * 0.55 * sw;
  }
  // — Teinte globale
  if (uHue != 0.0) { vec3 h2 = rgb2hsv(clamp(d, 0.0, 1.0)); h2.x = fract(h2.x + uHue / 360.0); d = hsv2rgb(h2); }
  // — Vibrance (protège les tons chair) & saturation
  float g = luma(d);
  if (uVibrance != 0.0) {
    vec3 h3 = rgb2hsv(clamp(d, 0.0, 1.0));
    float skin = 1.0 - 0.55 * smoothstep(0.12, 0.0, abs(h3.x - 0.07));
    float amt = uVibrance * (1.0 - h3.y) * skin;
    d = mix(vec3(g), d, 1.0 + amt * 1.4);
  }
  d = mix(vec3(g), d, 1.0 + uSaturation);
  // — Noir & blanc avec mélangeur de canaux
  if (uMono > 0.0) {
    vec3 w = max(vec3(0.2126, 0.7152, 0.0722) + uMonoMix * 0.6, 0.0);
    float gray = dot(clamp(d, 0.0, 1.0), w) / max(w.r + w.g + w.b, 0.05);
    d = mix(d, vec3(gray), uMono);
  }
  d = clamp(d, 0.0, 1.0);
  // — Courbes
  if (uUseLut == 1) {
    d = vec3(
      texture(uLut, vec2(d.r * 255.0 / 256.0 + 0.5 / 256.0, 0.5)).r,
      texture(uLut, vec2(d.g * 255.0 / 256.0 + 0.5 / 256.0, 0.5)).g,
      texture(uLut, vec2(d.b * 255.0 / 256.0 + 0.5 / 256.0, 0.5)).b);
  }
  // — Étalonnage 3 voies
  float l2 = luma(d);
  float pivot = 0.5 + uGradeBal * 0.3;
  float wSh = 1.0 - smoothstep(0.0, pivot, l2);
  float wHi = smoothstep(pivot, 1.0, l2);
  float wMid = clamp(1.0 - abs(l2 - pivot) * 2.2, 0.0, 1.0);
  d += uGradeSh * wSh + uGradeMid * wMid + uGradeHi * wHi;

  o = vec4(clamp(d, 0.0, 1.0), src.a);
}`

// Passe finale : géométrie, effets, déformation, arrière-plan, cadre (espace de sortie)
export const FINAL_FS = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uDev, uBlurTex, uBloomTex, uMask;
uniform int uHasBlurTex, uHasBloom, uHasMask;
uniform mat3 uM;
uniform vec4 uView; uniform vec2 uCanvas; uniform vec2 uOut; uniform vec2 uSrcTexel; uniform float uLod; uniform float uFxScale;
uniform int uPremult; uniform int uDither; uniform int uFlipY;
uniform float uDistort, uSwirl, uBulge, uKaleido, uGlitch, uPixel, uChroma, uSeed;
uniform int uSym;
uniform float uOil, uEdges, uSketch, uEmboss;
uniform float uBlurAmt, uTilt, uTiltPos, uTiltWidth, uBloom;
uniform int uBgMode; uniform vec3 uBgColor;
uniform float uInvert, uPoster, uSolar, uSepia, uDuo; uniform vec3 uDuoA, uDuoB;
uniform float uHalftone, uFade, uLeak, uScan;
uniform float uVig, uVigMid, uVigFeather, uVigRound;
uniform float uGrain, uGrainSize;
uniform float uBorder, uRadius; uniform vec3 uBorderColor;
${COMMON}

vec2 warp(vec2 p) {
  vec2 asp = vec2(uOut.x / uOut.y, 1.0);
  if (uSym == 1) p.x = p.x > 0.5 ? 1.0 - p.x : p.x;
  else if (uSym == 2) p.x = p.x < 0.5 ? 1.0 - p.x : p.x;
  else if (uSym == 3) p.y = p.y > 0.5 ? 1.0 - p.y : p.y;
  else if (uSym == 4) p.y = p.y < 0.5 ? 1.0 - p.y : p.y;
  else if (uSym == 5) p = 0.5 - abs(p - 0.5);
  if (uKaleido > 1.5) {
    vec2 c = (p - 0.5) * asp;
    float r = length(c), a = atan(c.y, c.x);
    float seg = 6.2831853 / uKaleido;
    a = mod(a, seg); a = abs(a - seg * 0.5);
    p = vec2(cos(a), sin(a)) * r / asp + 0.5;
  }
  if (uSwirl != 0.0) {
    vec2 c = (p - 0.5) * asp; float r = length(c); float R = 0.62;
    if (r < R) { float t = (R - r) / R; float an = uSwirl * t * t * 5.5; float s = sin(an), co = cos(an); c = vec2(co * c.x - s * c.y, s * c.x + co * c.y); }
    p = c / asp + 0.5;
  }
  if (uBulge != 0.0) {
    vec2 c = (p - 0.5) * asp; float r = length(c); float R = 0.55;
    if (r < R && r > 1e-5) { float e = uBulge >= 0.0 ? 1.0 + uBulge * 1.3 : 1.0 / (1.0 - uBulge * 1.1); c *= (R * pow(r / R, e)) / r; }
    p = c / asp + 0.5;
  }
  if (uDistort != 0.0) {
    vec2 c = (p - 0.5) * asp;
    float r2 = dot(c, c) / dot(asp * 0.5, asp * 0.5);
    float k = uDistort * 0.4;
    float f = (1.0 + k * r2) / (1.0 + max(k, 0.0));
    p = c * f / asp + 0.5;
  }
  if (uGlitch > 0.0) {
    float band = floor(p.y * (18.0 + 30.0 * hash(vec2(uSeed, 1.7))) + hash(vec2(uSeed, 9.1)) * 7.0);
    float r = hash(vec2(band, uSeed));
    if (r < uGlitch * 0.55) p.x += (hash(vec2(band, uSeed + 3.1)) - 0.5) * 0.16 * uGlitch;
  }
  if (uPixel > 0.0) { vec2 cs = vec2(uPixel) / uOut; p = (floor(p / cs) + 0.5) * cs; }
  return p;
}
vec2 toSrc(vec2 p) { vec3 s = uM * vec3(p, 1.0); return s.xy / s.z; }
vec4 dev(vec2 s) {
  if (s.x < -0.002 || s.y < -0.002 || s.x > 1.002 || s.y > 1.002) return vec4(0.0);
  return textureLod(uDev, clamp(s, 0.0, 1.0), uLod);
}
vec3 devc(vec2 s) { return textureLod(uDev, clamp(s, 0.0, 1.0), uLod).rgb; }

vec3 kuwahara(vec2 s, int r) {
  vec2 t = uSrcTexel * uFxScale;
  vec3 mean[4]; vec3 sq[4];
  for (int k = 0; k < 4; k++) { mean[k] = vec3(0.0); sq[k] = vec3(0.0); }
  float n = float((r + 1) * (r + 1));
  for (int j = 0; j <= 6; j++) {
    if (j > r) break;
    for (int i = 0; i <= 6; i++) {
      if (i > r) break;
      vec3 a = devc(s + vec2(-i, -j) * t); mean[0] += a; sq[0] += a * a;
      vec3 b = devc(s + vec2(i, -j) * t);  mean[1] += b; sq[1] += b * b;
      vec3 c = devc(s + vec2(-i, j) * t);  mean[2] += c; sq[2] += c * c;
      vec3 d = devc(s + vec2(i, j) * t);   mean[3] += d; sq[3] += d * d;
    }
  }
  float best = 1e9; vec3 res = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    vec3 mu = mean[k] / n; vec3 v = abs(sq[k] / n - mu * mu);
    float sv = v.r + v.g + v.b;
    if (sv < best) { best = sv; res = mu; }
  }
  return res;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uFlipY == 1 ? uCanvas.y - gl_FragCoord.y : gl_FragCoord.y);
  vec2 ouv = (px - uView.xy) / uView.zw;
  if (ouv.x < 0.0 || ouv.y < 0.0 || ouv.x > 1.0 || ouv.y > 1.0) { o = vec4(0.0); return; }

  vec2 p = warp(ouv);
  vec2 s = toSrc(p);
  vec4 base = dev(s);
  vec3 col = base.rgb;
  float alpha = base.a;

  if (uChroma > 0.0) {
    vec2 dd = (p - 0.5) * uChroma * 0.014 + vec2(uChroma * 0.0025, 0.0);
    col.r = dev(toSrc(p + dd)).r;
    col.b = dev(toSrc(p - dd)).b;
  }
  if (uOil > 0.0) col = mix(col, kuwahara(s, int(1.0 + uOil * 5.0)), smoothstep(0.0, 0.2, uOil));

  // Flou global / bascule-décentrement (miniature)
  vec3 bcol = col;
  if (uHasBlurTex == 1) {
    bcol = textureLod(uBlurTex, clamp(s, 0.0, 1.0), 0.0).rgb;
    float w = uBlurAmt > 0.0 ? 1.0 : 0.0;
    if (uTilt > 0.0) {
      float dy = abs(ouv.y - uTiltPos);
      w = max(w, smoothstep(uTiltWidth * 0.5, uTiltWidth * 0.5 + 0.22, dy) * uTilt);
    }
    if (uBgMode != 3) col = mix(col, bcol, w);
  }
  // Arrière-plan (détourage IA)
  if (uHasMask == 1 && uBgMode > 0) {
    float m = textureLod(uMask, clamp(s, 0.0, 1.0), 0.0).a;
    if (uBgMode == 1) alpha *= m;
    else if (uBgMode == 2) col = mix(uBgColor, col, m);
    else if (uBgMode == 3) col = mix(bcol, col, m);
    else if (uBgMode == 4) col = mix(vec3(luma(col)), col, m);
    else if (uBgMode == 5) { vec2 c = ouv - vec2(0.5, 0.35); vec3 g = mix(uBgColor, uBgColor * 0.35, smoothstep(0.0, 0.85, length(c))); col = mix(g, col, m); }
  }
  // Halo lumineux
  if (uHasBloom == 1) {
    vec3 bl = textureLod(uBloomTex, clamp(s, 0.0, 1.0), 0.0).rgb;
    col = 1.0 - (1.0 - col) * (1.0 - bl * uBloom * 1.6);
  }
  // Contours / croquis / relief (Sobel sur l'image développée)
  if (uEdges > 0.0 || uSketch > 0.0 || uEmboss > 0.0) {
    vec2 t = uSrcTexel * uFxScale * 1.2;
    float tl = luma(devc(s + vec2(-1, -1) * t)), tc = luma(devc(s + vec2(0, -1) * t)), tr = luma(devc(s + vec2(1, -1) * t));
    float ml = luma(devc(s + vec2(-1, 0) * t)), mr = luma(devc(s + vec2(1, 0) * t));
    float bl2 = luma(devc(s + vec2(-1, 1) * t)), bc = luma(devc(s + vec2(0, 1) * t)), br = luma(devc(s + vec2(1, 1) * t));
    float gx = -tl - 2.0 * ml - bl2 + tr + 2.0 * mr + br;
    float gy = -tl - 2.0 * tc - tr + bl2 + 2.0 * bc + br;
    float e = clamp(length(vec2(gx, gy)) * 1.6, 0.0, 1.0);
    if (uEdges > 0.0) col *= 1.0 - smoothstep(0.18, 0.5, e) * uEdges;
    if (uSketch > 0.0) { float pencil = 1.0 - smoothstep(0.05, 0.6, e); pencil *= 0.92 + 0.08 * vnoise(ouv * uOut * 0.5); col = mix(col, vec3(pencil * 0.97 + 0.02), uSketch); }
    if (uEmboss > 0.0) { float em = 0.5 + (br - tl) * 2.5; col = mix(col, vec3(em) * mix(vec3(1.0), col * 1.4, 0.35), uEmboss); }
  }
  // Effets colorimétriques
  if (uPoster > 0.0) { float lv = mix(24.0, 2.0, uPoster); col = floor(col * lv + 0.5) / lv; }
  if (uSolar > 0.0) { float th = 1.0 - uSolar * 0.55; col = mix(col, 1.0 - col, step(th, col) * smoothstep(0.0, 0.1, uSolar)); }
  if (uSepia > 0.0) {
    vec3 sp = vec3(dot(col, vec3(0.393, 0.769, 0.189)), dot(col, vec3(0.349, 0.686, 0.168)), dot(col, vec3(0.272, 0.534, 0.131)));
    col = mix(col, sp, uSepia);
  }
  if (uDuo > 0.0) col = mix(col, mix(uDuoA, uDuoB, smoothstep(0.02, 0.98, luma(col))), uDuo);
  if (uInvert > 0.0) col = mix(col, 1.0 - col, uInvert);
  // Trame (demi-teinte)
  if (uHalftone > 0.0) {
    float cell = max(3.0, min(uOut.x, uOut.y) * (0.005 + 0.016 * uHalftone));
    vec2 q = ouv * uOut;
    float ca = 0.7071;
    mat2 R = mat2(ca, -ca, ca, ca);
    vec2 qr = R * q;
    vec2 ctr = (floor(qr / cell) + 0.5) * cell;
    vec2 cuv = (transpose(R) * ctr) / uOut;
    vec3 cc = devc(toSrc(warp(cuv)));
    float rad = sqrt(1.0 - luma(cc)) * cell * 0.62;
    float dist = length(qr - ctr);
    float ink = 1.0 - smoothstep(rad - 0.8, rad + 0.8, dist);
    col = mix(vec3(0.97, 0.96, 0.93), clamp(cc * 1.1 - 0.05, 0.0, 1.0), ink);
  }
  // Délavé (noirs relevés)
  if (uFade > 0.0) col = col * (1.0 - uFade * 0.28) + uFade * 0.13;
  // Fuite de lumière
  if (uLeak > 0.0) {
    vec2 a = ouv - vec2(1.05, 0.15); vec2 b = ouv - vec2(-0.1, 0.9);
    vec3 lk = vec3(1.0, 0.42, 0.12) * exp(-dot(a, a) * 4.0) + vec3(1.0, 0.18, 0.38) * exp(-dot(b, b) * 6.0) * 0.8;
    col = 1.0 - (1.0 - col) * (1.0 - clamp(lk * uLeak * 1.2, 0.0, 1.0));
  }
  // Vignettage
  if (uVig != 0.0) {
    vec2 c = ouv - 0.5;
    float roundK = (uVigRound + 1.0) * 0.5;
    c.x *= mix(1.0, uOut.x / uOut.y, roundK);
    float dd = length(c) * 1.4142 / mix(1.0, max(1.0, uOut.x / uOut.y), roundK * 0.6);
    float v = smoothstep(uVigMid, uVigMid + uVigFeather, dd);
    col = uVig > 0.0 ? col * (1.0 - v * uVig) : mix(col, vec3(1.0), v * -uVig);
  }
  // Lignes de balayage
  if (uScan > 0.0) {
    float lines = uOut.y / max(2.0, uOut.y / 300.0);
    col *= 1.0 - uScan * 0.32 * (0.5 + 0.5 * sin(ouv.y * lines * 3.14159));
  }
  // Grain argentique
  if (uGrain > 0.0) {
    float gs = max(1.0, uOut.y / 1400.0) * (0.55 + uGrainSize * 2.6);
    vec2 gp = ouv * uOut / gs;
    float n = vnoise(gp + uSeed) * 0.65 + hash(floor(gp * 1.7) + uSeed * 3.0) * 0.35;
    float lw = 1.0 - pow(abs(luma(col) * 2.0 - 1.0), 2.0) * 0.55;
    col += (n - 0.5) * uGrain * 0.26 * lw;
  }
  // Cadre & coins arrondis
  vec2 q = ouv * uOut;
  float pxSize = uOut.x / uView.z;
  if (uBorder > 0.0) {
    float bw = uBorder * 0.12 * min(uOut.x, uOut.y);
    vec2 qq = abs(q - uOut * 0.5) - (uOut * 0.5 - bw);
    float sd = max(qq.x, qq.y);
    col = mix(col, uBorderColor, smoothstep(-pxSize, pxSize, sd));
    alpha = mix(alpha, 1.0, smoothstep(-pxSize, pxSize, sd));
  }
  if (uRadius > 0.0) {
    float r = uRadius * 0.5 * min(uOut.x, uOut.y);
    vec2 qq = abs(q - uOut * 0.5) - (uOut * 0.5 - r);
    float sd = length(max(qq, 0.0)) + min(max(qq.x, qq.y), 0.0) - r;
    alpha *= 1.0 - smoothstep(-pxSize, pxSize, sd);
  }
  col = clamp(col, 0.0, 1.0);
  if (uDither == 1) col += (hash(gl_FragCoord.xy + fract(uSeed)) - 0.5) / 255.0;
  o = uPremult == 1 ? vec4(col * alpha, alpha) : vec4(col, alpha);
}`
