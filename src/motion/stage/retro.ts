/**
 * The retro look, reusable by any act: an old-console renderer that "upgrades" to photoreal. Every effect takes a 0→1
 * intensity driven by the scene, so pixel → real is continuous (docs/bean-to-cup-treatment.md):
 *   render scale   the world is drawn into one of four pre-allocated targets: 1/8 · 1/4 · 1/2 (no MSAA, nearest
 *                  upscale) · 1/1 (MSAA). Allocated once per size, so a step never allocates mid-scroll
 *   vertex snap    clip-space xy snapped to the 1/8 grid (onBeforeCompile)
 *   affine UVs     uv × w in the vertex shader, ÷ w in the fragment shader: the perspective correction cancels out
 *   colour         15-bit quantize + 4×4 ordered (Bayer) dither in the finish pass, in the layer's own pixel grid
 *   glitch         rows smear along x by luminance (a "pixel sort") — a pulse at every step
 * `retroLevel(level)` turns ONE number (0 = 1/8 old console … 1 = photoreal) into the step, the intensity and the glitch.
 */
import {
  HalfFloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderTarget, type Color, type Material, type Texture,
} from 'three';

import { retroLevel, STEPS } from '../levels';

/** The uniforms one layer shares between all its materials. */
export type RetroUniforms = { uSnap: { value: number }; uSnapRes: { value: Vector2 }; uAffine: { value: number } };
export const retroUniforms = (): RetroUniforms => ({ uSnap: { value: 1 }, uSnapRes: { value: new Vector2(160, 90) }, uAffine: { value: 1 } });

/** Patch a built-in material: vertex snapping + affine texture mapping of `map`. `extra` lets a caller add its own patch. */
export function retroMaterial<M extends Material>(material: M, u: RetroUniforms, extra?: (shader: { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> }) => void) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSnap; uniform vec2 uSnapRes; uniform float uAffine;\n#ifdef USE_MAP\nvarying vec3 vAffUv;\n#endif')
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 snapped = gl_Position;
          snapped.xy = floor(snapped.xy / snapped.w * uSnapRes * 0.5 + 0.5) / (uSnapRes * 0.5) * snapped.w;
          gl_Position = mix(gl_Position, snapped, uSnap);
        }
        #ifdef USE_MAP
          vAffUv = vec3(vMapUv * gl_Position.w, gl_Position.w);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uAffine;\n#ifdef USE_MAP\nvarying vec3 vAffUv;\n#endif')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
          vec2 retroUv = mix(vMapUv, vAffUv.xy / vAffUv.z, uAffine);
          diffuseColor *= texture2D(map, retroUv);
        #endif`);
    extra?.(shader as never);
  };
  material.customProgramCacheKey = () => `retro${extra ? `-${extra.name || 'x'}` : ''}`;
  return material;
}

/** One layer = the render targets of one group of objects (its own step, its own intensity). */
export class RetroLayer {
  readonly low: WebGLRenderTarget[];
  readonly uniforms = retroUniforms();
  step = 0;
  k = 1;
  glitch = 0;
  constructor(readonly top: WebGLRenderTarget) {
    this.low = [0, 1, 2].map(() => {
      const t = new WebGLRenderTarget(2, 2, { type: HalfFloatType, depthBuffer: true });
      t.texture.minFilter = t.texture.magFilter = NearestFilter;
      t.texture.generateMipmaps = false;
      return t;
    });
  }
  target() { return this.step >= 3 ? this.top : this.low[this.step]; }
  /** canvas size in device pixels → every step target */
  resize(width: number, height: number) {
    this.low.forEach((t, i) => t.setSize(Math.max(2, Math.round(width * STEPS[i])), Math.max(2, Math.round(height * STEPS[i]))));
    this.uniforms.uSnapRes.value.set(Math.max(2, width * STEPS[0]), Math.max(2, height * STEPS[0]));
  }
  set(level: number) {
    const s = retroLevel(level);
    this.step = s.step; this.k = s.k; this.glitch = s.glitch;
    this.uniforms.uSnap.value = s.k;
    this.uniforms.uAffine.value = s.k;
  }
  dispose() { this.low.forEach((t) => t.dispose()); }
}

/** The full-resolution target (MSAA 4) — share one between layers that never reach 1/1 at the same time. */
export function topTarget() {
  const t = new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4, depthBuffer: true });
  t.texture.minFilter = t.texture.magFilter = LinearFilter;
  t.texture.generateMipmaps = false;
  return t;
}

/**
 * The finish pass: composites up to two layers over a background, in display space.
 *   linear → ACES → sRGB, then per layer: glitch (row smear), 15-bit quantize + Bayer dither (its intensity k),
 *   background: a studio gradient (photoreal) mixed with a low-res "sky" (old console) by uSky,
 *   uBlock: screen-space mosaic of the whole picture · uFade: fade to the flat colour uFlat (Bayer-ordered when uBayer = 1).
 */
export function finishPass({ studio, sky, flat }: { studio: [Color, Color]; sky: [Color, Color]; flat: Color }) {
  const layer = () => ({ tex: { value: null as Texture | null }, size: { value: new Vector2(2, 2) }, k: { value: 1 }, glitch: { value: 0 }, on: { value: 0 } });
  const l0 = layer(), l1 = layer();
  const uniforms = {
    uT0: l0.tex, uS0: l0.size, uK0: l0.k, uG0: l0.glitch, uOn0: l0.on,
    uT1: l1.tex, uS1: l1.size, uK1: l1.k, uG1: l1.glitch, uOn1: l1.on,
    uRes: { value: new Vector2(2, 2) },
    uTime: { value: 0 },
    uSky: { value: 1 },                     // 1 = old-console sky, 0 = studio
    uSkyGrid: { value: new Vector2(160, 90) },
    uStudioA: { value: new Vector3(...studio[0].toArray()) },   // centre glow
    uStudioB: { value: new Vector3(...studio[1].toArray()) },   // edges
    uSkyA: { value: new Vector3(...sky[0].toArray()) },         // zenith
    uSkyB: { value: new Vector3(...sky[1].toArray()) },         // horizon
    uGlow: { value: new Vector2(0.62, 0.52) },                  // centre of the studio light (uv)
    uFlat: { value: new Vector3(...flat.toArray()) },
    uFade: { value: 0 },
    uBayer: { value: 1 },
    uBlock: { value: 1 },
    uExposure: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uT0; uniform vec2 uS0; uniform float uK0; uniform float uG0; uniform float uOn0;
      uniform sampler2D uT1; uniform vec2 uS1; uniform float uK1; uniform float uG1; uniform float uOn1;
      uniform vec2 uRes; uniform float uTime; uniform float uSky; uniform vec2 uSkyGrid;
      uniform vec3 uStudioA; uniform vec3 uStudioB; uniform vec3 uSkyA; uniform vec3 uSkyB; uniform vec2 uGlow;
      uniform vec3 uFlat; uniform float uFade; uniform float uBayer; uniform float uBlock; uniform float uExposure;

      float bayer(vec2 p) {                       // 4x4 ordered dither, 0…15/16
        vec2 q = mod(floor(p), 4.0);
        float i = q.x + q.y * 4.0;
        // the 4x4 Bayer matrix, row by row
        float m[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
        return m[int(i)] / 16.0;
      }
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      // 15-bit colour (5 bits a channel) with an ordered dither, mixed in by k
      vec3 retro(vec3 c, vec2 cell, float k) {
        if (k <= 0.001) return c;
        float d = bayer(cell) - 0.5;
        vec3 q = floor((c + d * (1.0 / 31.0)) * 31.0 + 0.5) / 31.0;
        return mix(c, q, k);
      }
      vec4 sampleLayer(sampler2D t, vec2 size, float g, vec2 uv) {
        vec4 c = texture2D(t, uv);
        if (g > 0.001) {                          // pixel-sort glitch: some rows smear toward their brightest texel
          float row = floor(uv.y * size.y);
          float h = hash(row * 1.37 + floor(uTime * 14.0));
          if (h > 1.0 - g * 0.55) {
            float reach = (0.02 + 0.10 * hash(row + 3.1)) * g;
            for (int i = 1; i <= 6; i++) {
              vec4 s = texture2D(t, uv - vec2(reach * float(i) / 6.0, 0.0));
              if (luma(s.rgb) > luma(c.rgb)) c = s;
            }
          }
        }
        return c;
      }
      vec3 shade(vec4 c) { return toSrgb(aces(c.rgb / max(c.a, 1e-4) * uExposure)); }

      void main() {
        vec2 uv = vUv;
        if (uBlock > 1.01) uv = (floor(uv * uRes / uBlock) + 0.5) * uBlock / uRes;

        // background: studio gradient (photoreal) ⟷ old-console sky in the 1/8 grid
        vec2 g = (floor(uv * uSkyGrid) + 0.5) / uSkyGrid;
        vec2 dv = (uv - uGlow) * vec2(uRes.x / uRes.y, 1.0);
        vec3 studio = mix(uStudioA, uStudioB, smoothstep(0.0, 0.95, length(dv)));
        vec3 sky = mix(uSkyB, uSkyA, smoothstep(0.38, 1.0, g.y));
        vec3 col = mix(studio, retro(sky, uv * uSkyGrid, 1.0), uSky);

        if (uOn1 > 0.5) {
          vec4 c = sampleLayer(uT1, uS1, uG1, uv);
          col = mix(col, retro(shade(c), uv * uS1, uK1), c.a);
        }
        if (uOn0 > 0.5) {
          vec4 c = sampleLayer(uT0, uS0, uG0, uv);
          col = mix(col, retro(shade(c), uv * uS0, uK0), c.a);
        }
        // fade to the flat colour: Bayer-ordered in the block grid (a pixel dissolve) or a plain cross-fade
        if (uFade > 0.0) {
          float cell = max(uBlock, 1.0) * 4.0;
          float b = bayer(floor(vUv * uRes / cell));
          float m = uBayer > 0.5 ? step(b + 0.03, uFade) : uFade;
          col = mix(col, uFlat, m);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const scene = new Scene();
  scene.add(new Mesh(new PlaneGeometry(2, 2), material));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return { scene, camera, material, uniforms, l0, l1 };
}
