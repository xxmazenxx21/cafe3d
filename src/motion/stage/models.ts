/**
 * Procedural models for the `bean-to-cup` act. No files: every shape is built here, in a smooth (photoreal) and a
 * low-poly (old console) version. TODO(model): scanned cheesecake.glb / tiramisu.glb can replace the dessert builders
 * (same group layout: one Group per dessert, its base at y = 0, about 1.2 units wide).
 * Colours come in as arguments (token() in the act), never as hex here.
 */
import {
  BufferAttribute, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedBufferAttribute,
  InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NearestFilter,
  Object3D, PlaneGeometry, RepeatWrapping, Shape, SphereGeometry, SRGBColorSpace, Vector2, BoxGeometry,
  type BufferGeometry, type Material, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { retroMaterial, type RetroUniforms } from './retro';

export type Palette = Record<'bean' | 'groove' | 'crust' | 'cream' | 'berry' | 'lotus' | 'sponge' | 'cocoa' | 'plate' | 'wood' | 'caramel' | 'espresso' | 'deep', Color>;

/* ---------- textures (small canvases, uploaded in the act's prepare step) ---------- */
function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, nearest = false): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  if (nearest) { t.magFilter = NearestFilter; t.minFilter = NearestFilter; t.generateMipmaps = false; }
  return t;
}
const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const css = (c: Color, l = 0) => { const h = c.clone().offsetHSL(0, 0, l); return `#${h.getHexString()}`; };

/** mottled grey-white noise: the base colour comes from the material, this only breaks it up */
export function mottleTexture(seed = 7, contrast = 0.22) {
  return canvasTexture(128, (g, s) => {
    const r = rand(seed);
    g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = Math.round(255 * (1 - r() * contrast));
      g.fillStyle = `rgb(${v},${v},${v})`;
      const w = 1 + r() * 6;
      g.globalAlpha = 0.35 + r() * 0.5;
      g.beginPath(); g.ellipse(r() * s, r() * s, w, w * (0.4 + r()), r() * 3, 0, Math.PI * 2); g.fill();
    }
  });
}

/** the old-console floor: chunky tiles in the brand browns, nearest filtered (it wobbles with the affine UVs) */
export function floorTexture(p: Palette) {
  return canvasTexture(64, (g, s) => {
    const h = s / 2;
    g.fillStyle = css(p.espresso); g.fillRect(0, 0, s, s);
    g.fillStyle = css(p.deep, 0.02); g.fillRect(0, 0, h, h); g.fillRect(h, h, h, h);
    g.fillStyle = css(p.caramel, -0.12);
    g.fillRect(0, 0, s, 2); g.fillRect(0, 0, 2, s); g.fillRect(0, h, s, 2); g.fillRect(h, 0, 2, s);
  }, true);
}

/** ladyfinger cross-sections on the tiramisu's sides: rows of soaked oval biscuits */
function spongeTexture(p: Palette) {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = css(p.sponge, -0.04); g.fillRect(0, 0, s, s);
    const r = rand(11);
    for (let x = 0; x < 5; x++) {
      const cx = (x + 0.5) * (s / 5);
      g.fillStyle = css(p.sponge, 0.03 + r() * 0.04);
      g.beginPath(); g.ellipse(cx, s / 2, s / 11, s / 2.6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = css(p.sponge, 0.1);
      for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4; g.fillRect(cx + (r() - 0.5) * s / 6, r() * s, 2, 2); }
      g.globalAlpha = 1;
    }
  });
}

/* ---------- the bean ---------- */
/**
 * A roasted coffee bean: an ellipsoid with a flat front, and an S-shaped groove down the middle of the flat side.
 * Long axis = y. `seg` 96 → smooth, 14 → old console. Vertex colours darken the groove.
 */
export function beanGeometry(seg: number, p: Palette): BufferGeometry {
  const geo = new SphereGeometry(1, seg, Math.round(seg * 0.66));
  const pos = geo.attributes.position as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.7, y = pos.getY(i), z = pos.getZ(i) * 0.52;
    if (z > 0) z *= 0.58;                                         // the flat side
    const s = 0.075 * Math.sin(y * 2.9);                          // S-curve of the groove
    const d = x - s;
    const front = Math.min(Math.max(z / 0.12, 0), 1);
    const ends = 1 - Math.min(Math.max((Math.abs(y) - 0.7) / 0.28, 0), 1);
    const depth = 0.17 * Math.exp(-((d / 0.075) ** 2)) * front * ends;
    z -= depth;
    x += 0.04 * Math.sin(y * 3.1 + 1.0) * (1 - Math.abs(y));      // a touch of asymmetry
    pos.setXYZ(i, x, y, z);
    const t = Math.min(depth / 0.12, 1);
    const c = p.bean.clone().lerp(p.groove, t * 0.9);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function beanMaterial(u: RetroUniforms, map: Texture) {
  return retroMaterial(new MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, map, roughness: 0.36, metalness: 0,
    clearcoat: 0.55, clearcoatRoughness: 0.32, sheen: 0.4, sheenRoughness: 0.5,
  }), u);
}

/* ---------- desserts ---------- */
export type Dessert = { group: Group; materials: Material[]; geometries: BufferGeometry[]; update?(time: number, still: boolean): void; setFlavour?(f: number): void };

/** a time uniform + an extra vertex patch for animated instances (drips, cocoa dust) */
function animated(name: string, u: RetroUniforms, material: Material, timeU: { value: number }, body: string) {
  const patch = (shader: { vertexShader: string; uniforms: Record<string, unknown> }) => {
    shader.uniforms.uTime = timeU;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; attribute float aPhase;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
  };
  Object.defineProperty(patch, 'name', { value: name });
  return retroMaterial(material, u, patch as never);
}

function sector(radius: number, angle: number) {
  const s = new Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, radius, -angle / 2, angle / 2, false);
  s.lineTo(0, 0);
  return s;
}

/**
 * Cheesecake slice: biscuit base, cream-cheese body, a glossy sauce top, sauce drips down the back arc.
 * Strawberry or lotus: setFlavour(0 | 1) blends the sauce colour.
 */
export function cheesecake(hi: boolean, p: Palette, u: RetroUniforms, timeU: { value: number }): Dessert {
  const R = 1.25, A = 0.78;
  const curveSegments = hi ? 40 : 6;
  const bevel = hi ? { bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 } : { bevelEnabled: false };
  const shape = sector(R, A);
  const layer = (depth: number) => {
    const g = new ExtrudeGeometry(shape, { depth, curveSegments, ...bevel });
    g.rotateX(-Math.PI / 2);                                       // extrusion goes up (y)
    g.translate(-R * 0.55, 0, 0);                                  // centre the slice on its own middle
    return g;
  };
  const crust = layer(0.16), body = layer(0.58), sauce = layer(0.05);
  body.translate(0, 0.16, 0);
  sauce.scale(1.01, 1, 1.01);
  sauce.translate(0, 0.74, 0);
  const crumb = mottleTexture(3, 0.3);
  crumb.repeat.set(3, 3);
  const mCrust = retroMaterial(new MeshStandardMaterial({ color: p.crust, map: crumb, roughness: 0.92 }), u);
  const mBody = retroMaterial(new MeshStandardMaterial({ color: p.cream, map: mottleTexture(5, 0.08), roughness: 0.62 }), u);
  const mSauce = retroMaterial(new MeshPhysicalMaterial({ color: p.berry, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), u);

  // drips: capsules hanging from the rim of the back arc, growing slowly down the side (vertex shader)
  const DRIPS = hi ? 9 : 5;
  const dripGeo = new CapsuleGeometry(0.035, 0.12, hi ? 4 : 1, hi ? 8 : 4);
  dripGeo.translate(0, -0.095, 0);                                 // the top of the drop at y = 0
  const mDrip = animated('drip', u, new MeshPhysicalMaterial({ color: p.berry, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), timeU, `
    float life = fract(uTime * 0.05 + aPhase);
    float grow = smoothstep(0.0, 0.85, life) * (1.0 - smoothstep(0.9, 1.0, life));
    transformed.y *= 0.35 + 2.6 * grow;
    transformed.xz *= 1.0 - 0.35 * grow;`);
  const drips = new InstancedMesh(dripGeo, mDrip, DRIPS);
  const phase = new Float32Array(DRIPS);
  const m = new Matrix4();
  for (let i = 0; i < DRIPS; i++) {
    const a = -A / 2 + A * ((i + 0.5) / DRIPS) + (Math.sin(i * 7.3) * 0.03);
    m.makeTranslation(Math.cos(a) * (R + 0.02) - R * 0.55, 0.79, -Math.sin(a) * (R + 0.02));
    drips.setMatrixAt(i, m);
    phase[i] = (i * 0.618) % 1;
  }
  dripGeo.setAttribute('aPhase', new InstancedBufferAttribute(phase, 1));

  const group = new Group();
  group.add(new Mesh(crust, mCrust), new Mesh(body, mBody), new Mesh(sauce, mSauce), drips);
  const berry = p.berry.clone(), lotus = p.lotus.clone();
  return {
    group, materials: [mCrust, mBody, mSauce, mDrip], geometries: [crust, body, sauce, dripGeo],
    setFlavour(f) { mSauce.color.copy(berry).lerp(lotus, f); (mDrip as MeshPhysicalMaterial).color.copy(mSauce.color); },
  };
}

/**
 * Tiramisu square: sponge · cream · sponge · cream · cocoa (5 layers), cocoa dust falling on top (instanced quads).
 */
export function tiramisu(hi: boolean, p: Palette, u: RetroUniforms, timeU: { value: number }): Dessert {
  const W = 1.15;
  const box = (h: number) => (hi ? new RoundedBoxGeometry(W, h, W, 3, 0.03) : new BoxGeometry(W, h, W));
  const heights = [0.2, 0.15, 0.2, 0.15, 0.04];
  const sponge = spongeTexture(p);
  const mSponge = retroMaterial(new MeshStandardMaterial({ color: 0xffffff, map: sponge, roughness: 0.85 }), u);
  const mCream = retroMaterial(new MeshStandardMaterial({ color: p.cream, map: mottleTexture(9, 0.07), roughness: 0.55 }), u);
  const cocoaMap = mottleTexture(13, 0.45);
  cocoaMap.repeat.set(2, 2);
  const mCocoa = retroMaterial(new MeshStandardMaterial({ color: p.cocoa, map: cocoaMap, roughness: 0.98 }), u);
  const group = new Group();
  const geometries: BufferGeometry[] = [];
  let y = 0;
  heights.forEach((h, i) => {
    const g = box(h);
    g.translate(0, y + h / 2, 0);
    geometries.push(g);
    group.add(new Mesh(g, i === 4 ? mCocoa : i % 2 ? mCream : mSponge));
    y += h;
  });

  // cocoa dust: small quads falling onto the top, looping (motion in the vertex shader, one draw call)
  const DUST = hi ? 320 : 90;
  const dustGeo = new PlaneGeometry(0.018, 0.018);
  const phase = new Float32Array(DUST);
  const mDust = animated('dust', u, new MeshBasicMaterial({ color: p.cocoa }), timeU, `
    float life = fract(uTime * 0.11 + aPhase);
    transformed.y += (1.0 - life) * 1.3;
    transformed.x += sin(uTime * 1.3 + aPhase * 40.0) * 0.02 * (1.0 - life);`);
  const dust = new InstancedMesh(dustGeo, mDust, DUST);
  const r = rand(5);
  const o = new Object3D();
  for (let i = 0; i < DUST; i++) {
    o.position.set((r() - 0.5) * W * 0.9, y + 0.01, (r() - 0.5) * W * 0.9);
    o.rotation.set(r() * 6, r() * 6, r() * 6);
    o.updateMatrix();
    dust.setMatrixAt(i, o.matrix);
    phase[i] = r();
  }
  dustGeo.setAttribute('aPhase', new InstancedBufferAttribute(phase, 1));
  group.add(dust);
  geometries.push(dustGeo);
  return { group, materials: [mSponge, mCream, mCocoa, mDust], geometries };
}

/** plate + turntable under the selected dessert */
export function turntable(p: Palette, u: RetroUniforms) {
  const profile = [[0, 0], [1.25, 0], [1.55, 0.06], [1.62, 0.1], [1.6, 0.12], [1.3, 0.07], [0, 0.07]].map(([x, y]) => new Vector2(x, y));
  const plateGeo = new LatheGeometry(profile, 72);
  const plate = new Mesh(plateGeo, retroMaterial(new MeshPhysicalMaterial({ color: p.plate, roughness: 0.25, clearcoat: 0.8 }), u));
  const baseGeo = new CylinderGeometry(2.1, 2.2, 0.22, 72);
  baseGeo.translate(0, -0.11, 0);
  const base = new Mesh(baseGeo, retroMaterial(new MeshStandardMaterial({ color: p.wood, roughness: 0.55, metalness: 0.1 }), u));
  const group = new Group();
  group.add(base, plate);
  return { group, top: 0.07, materials: [plate.material, base.material] as Material[], geometries: [plateGeo, baseGeo] };
}
