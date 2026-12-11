/**
 * Act `bean-to-cup` — the 3D parts of «من الحباية للفنجان» (docs/bean-to-cup-treatment.md), on the shared stage.
 * One module, two hosts (one Act object each, built from the same retro pass and the same builders):
 *   hero      a roasted bean spinning in a foggy old-console world; bridge `hero.p` drives the graphics upgrade
 *             1/8 → 1/4 → 1/2 → 1 (glitch at each step), then the fall into the film
 *   desserts  "character select": the selected dessert photoreal on a turntable, the other one waiting at the side as
 *             a low-poly 1/8 version (its own layer). A switch steps one down and the other up (time-driven, ~1.1 s)
 * Solid 3D → the act's own targets (retro.ts), the `scene` is the finish pass. Colours from tokens only.
 */
import {
  AmbientLight, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Mesh, MeshStandardMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Vector3,
  type BufferGeometry, type Material, type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Act } from '../stage';
import { prepareWorld } from '../prepare';
import { desserts as dBridge, hero as hBridge, poster } from '../bridge';
import { idle } from '../../near';
import { finishPass, RetroLayer, retroMaterial, retroUniforms, topTarget } from '../retro';
import { heroLevel, smooth } from '../../levels';
import { beanGeometry, beanMaterial, cheesecake, floorTexture, mottleTexture, tiramisu, turntable, type Dessert, type Palette } from '../models';
import { token } from './util';

export type Shot = 'hero' | 'desserts';

const lin = (name: string, host: Element) => token(name, host).convertSRGBToLinear();
function palette(host: Element): Palette {
  const k = ['bean', 'groove', 'crust', 'cream', 'berry', 'lotus', 'sponge', 'cocoa', 'plate', 'wood', 'caramel', 'espresso', 'deep'] as const;
  return Object.fromEntries(k.map((n) => [n, lin(`--color-3d-${n}`, host)])) as Palette;
}

/** the linear colour that ACES maps to `display` (so fogged objects melt exactly into the sky the finish pass draws) */
function beforeAces(display: Color) {
  const aces = (x: number) => Math.min(Math.max((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0), 1);
  const target = display.clone().convertSRGBToLinear();
  const inv = (y: number) => { let lo = 0, hi = 4; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (aces(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  return new Color(inv(target.r), inv(target.g), inv(target.b));
}

/** one PMREM studio environment per renderer (both hosts share it) */
let studio: { renderer: WebGLRenderer; texture: Texture } | null = null;
function environment(renderer: WebGLRenderer) {
  if (studio?.renderer !== renderer) {
    const pm = new PMREMGenerator(renderer);
    studio = { renderer, texture: pm.fromScene(new RoomEnvironment(), 0.04).texture };
    pm.dispose();
  }
  return studio.texture;
}

/** studio lights; `dir` −1 builds them mirrored (RTL), so the whole world is a mirror image */
function lights(world: Scene, p: Palette, host: Element, dir: number) {
  const cream = lin('--color-3d-cream-page', host), latte = lin('--color-3d-latte', host);
  const hemi = new HemisphereLight(cream, p.deep, 0.5);
  const key = new DirectionalLight(cream, 2.4);
  key.position.set(-2.5 * dir, 3.5, 4);
  const rim = new DirectionalLight(latte, 5);
  rim.position.set(2 * dir, 1.6, -4);
  const fill = new AmbientLight(latte, 0.08);
  [hemi, key, rim, fill].forEach((l) => { l.layers.enableAll(); world.add(l); });
  return { key, rim };
}

const texturesOf = (materials: Material[]) =>
  materials.flatMap((m) => ['map'].map((k) => (m as unknown as Record<string, Texture | null>)[k]).filter(Boolean) as Texture[]);

export async function createBeanToCupAct(host: HTMLElement, shot: Shot): Promise<Act> {
  return shot === 'hero' ? heroAct(host) : await dessertAct(host);
}

/* ======================================================================= hero */
function heroAct(host: HTMLElement): Act {
  const p = palette(host);
  const deep = token('--color-3d-deep', host), espresso = token('--color-3d-espresso', host);
  const caramel = token('--color-3d-caramel', host), latte = token('--color-3d-latte', host);
  const horizon = espresso.clone().lerp(caramel, 0.45);
  const fin = finishPass({ studio: [espresso.clone().lerp(latte, 0.18), deep], sky: [deep, horizon], flat: deep });
  const world = new Scene();
  const fog = new Fog(beforeAces(horizon), 3, 12);
  world.fog = fog;
  const camera = new PerspectiveCamera(32, 1, 0.1, 80);
  const top = topTarget();
  const layer = new RetroLayer(top);
  const u = layer.uniforms;

  const map = mottleTexture(7, 0.25);
  const mBean = beanMaterial(u, map);
  const hiGeo = beanGeometry(96, p), loGeo = beanGeometry(14, p);
  const beanHi = new Mesh(hiGeo, mBean), beanLo = new Mesh(loGeo, mBean);
  const bean = new Group();
  bean.add(beanHi, beanLo);
  bean.scale.setScalar(0.62);
  world.add(bean);

  // a swarm of beans drifting in the fog (one instanced draw)
  const SWARM = 56;
  const swarm = new InstancedMesh(loGeo, mBean, SWARM);
  const seeds = Array.from({ length: SWARM }, (_, i) => {
    const r = (n: number) => (Math.sin(i * 91.7 + n * 13.1) * 43758.5453) % 1;
    const f = (n: number) => Math.abs(r(n));
    return { x: (f(1) - 0.5) * 14, y: (f(2) - 0.3) * 5, z: -2.5 - f(3) * 11, s: 0.12 + f(4) * 0.16, a: f(5) * 6, v: 0.2 + f(6) * 0.5 };
  });
  world.add(swarm);

  const floorMap = floorTexture(p);
  floorMap.repeat.set(26, 26);
  const mFloor = retroMaterial(new MeshStandardMaterial({ color: 0xffffff, map: floorMap, roughness: 0.95, transparent: true }), u);
  const floorGeo = new PlaneGeometry(70, 70, 14, 14);
  const floor = new Mesh(floorGeo, mFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.15;
  world.add(floor);
  const { key } = lights(world, p, host, hBridge.dir);

  const o = new Object3D();
  const look = new Vector3(), ndc = new Vector3();
  let spin = 0.6, time = 0, tall = false, ready = false, renderer: WebGLRenderer | null = null;
  const targets = (): WebGLRenderTarget[] => [...layer.low, top];

  return {
    host,
    scene: fin.scene,
    camera: fin.camera,
    async prepare(r) {
      renderer = r;
      world.environment = environment(r);
      world.environmentIntensity = 0.55;
      await prepareWorld(r, { world, camera, target: top, textures: [map, floorMap] });
      targets().forEach((t) => r.initRenderTarget(t));
      ready = true;
    },
    ready: () => ready,
    update(_t, ms) {
      const still = hBridge.still || poster.on;
      const pr = hBridge.p;
      const level = heroLevel(pr);
      layer.set(hBridge.still ? 1 : level);
      const k = layer.k;
      if (!still) { time += ms / 1000; spin += (ms / 1000) * 0.7; }

      // the low-poly bean until the 1/2 → 1/1 step (hidden by the glitch)
      beanHi.visible = layer.step >= 3;
      beanLo.visible = !beanHi.visible;
      const fall = hBridge.still ? 0 : smooth(0.78, 1, pr);
      const x = tall ? 0 : 1.15 * hBridge.dir, y = tall ? 0.78 : 0.05;
      bean.position.set(x, y + Math.sin(time * 1.1) * 0.05 - fall * 3.4, 0);
      const yaw = poster.on ? 0.6 : spin + pr * 5.5;               // the stills: the 3/4 front view the page opens on
      bean.rotation.set(0.35 + fall * 2.2, yaw * hBridge.dir, 0.42 * hBridge.dir);

      seeds.forEach((s, i) => {
        o.position.set(s.x * hBridge.dir, s.y + Math.sin(time * s.v + s.a) * 0.25 - fall * (4 + s.v * 4), s.z);
        o.rotation.set(s.a + time * s.v, (s.a * 2 + time * s.v * 0.7) * hBridge.dir, s.a * hBridge.dir);
        o.scale.setScalar(s.s);
        o.updateMatrix();
        swarm.setMatrixAt(i, o.matrix);
      });
      swarm.instanceMatrix.needsUpdate = true;

      mFloor.opacity = smooth(0.05, 0.5, k);
      floor.visible = mFloor.opacity > 0.01;
      fog.near = 2.5 + (1 - k) * 30;
      fog.far = 11 + (1 - k) * 70;
      key.intensity = 2.4 + (1 - k) * 0.6;

      const mx = poster.on ? 0 : hBridge.mx, my = poster.on ? 0 : hBridge.my;
      camera.position.set(mx * 0.25, 0.25 + my * 0.12, tall ? 6.6 : 5.2);
      look.set(0, tall ? 0.45 : 0, 0);
      camera.lookAt(look);

      const t = layer.target();
      fin.l0.tex.value = t.texture;
      fin.l0.size.value.set(t.width, t.height);
      fin.l0.k.value = k;
      fin.l0.glitch.value = hBridge.still ? 0 : layer.glitch;
      fin.l0.on.value = 1;
      fin.uniforms.uSky.value = k;
      fin.uniforms.uTime.value = time;
      ndc.copy(bean.position).project(camera);
      fin.uniforms.uGlow.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
    },
    prerender(r) {
      const before = r.getRenderTarget();
      r.setRenderTarget(layer.target());
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(world, camera);
      r.setRenderTarget(before);
    },
    resize(width, height) {
      tall = host.clientWidth / host.clientHeight < 0.9;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      top.setSize(width, height);
      layer.resize(width, height);
      fin.uniforms.uRes.value.set(width, height);
      fin.uniforms.uSkyGrid.value.set(Math.max(2, width / 8), Math.max(2, height / 8));
      if (renderer) targets().forEach((t) => renderer!.initRenderTarget(t));
    },
    dispose() {
      [hiGeo, loGeo, floorGeo].forEach((g) => g.dispose());
      [mBean, mFloor, fin.material].forEach((m) => m.dispose());
      [map, floorMap].forEach((t) => t.dispose());
      swarm.dispose();
      layer.dispose(); top.dispose();
    },
  };
}

/* ======================================================================= desserts */
/** built in idle-time chunks (one dessert at a time): it is made while the film plays, without a long frame */
async function dessertAct(host: HTMLElement): Promise<Act> {
  const p = palette(host);
  const deep = token('--color-3d-deep', host), espresso = token('--color-3d-espresso', host), latte = token('--color-3d-latte', host);
  const fin = finishPass({ studio: [espresso.clone().lerp(latte, 0.12), deep], sky: [deep, deep], flat: deep });
  fin.uniforms.uSky.value = 0;
  const world = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  const top = topTarget();
  const layers = [new RetroLayer(top), new RetroLayer(top)];
  const timeU = { value: 0 };

  // each dessert: a smooth and a low-poly build, both on its own layer's uniforms
  type Slot = { hi: Dessert; lo: Dessert; root: Group; level: number };
  const slots: Slot[] = [];
  for (const [i, build] of [cheesecake, tiramisu].entries()) {
    await idle();
    const hi = build(true, p, layers[i].uniforms, timeU);
    await idle();
    const lo = build(false, p, layers[i].uniforms, timeU);
    const root = new Group();
    root.add(hi.group, lo.group);
    root.traverse((o) => o.layers.set(i + 1));
    world.add(root);
    slots.push({ hi, lo, root, level: 0 });
  }
  await idle();
  const tableU = retroUniforms();
  const table = turntable(p, tableU);
  table.group.traverse((o) => o.layers.set(3));
  world.add(table.group);
  const { key } = lights(world, p, host, dBridge.dir);
  key.position.set(-3.6 * dBridge.dir, 3.2, 2.2);                    // from the side: the layers read as layers
  key.intensity = 1.9;
  fin.uniforms.uExposure.value = 0.86;                               // the cream stays cream, not white

  const all: Material[] = [...slots.flatMap((s) => [...s.hi.materials, ...s.lo.materials]), ...table.materials];
  const geometries: BufferGeometry[] = [...slots.flatMap((s) => [...s.hi.geometries, ...s.lo.geometries]), ...table.geometries];
  const textures = [...new Set(texturesOf(all))];

  let selected = dBridge.selected, from = selected, t = 1, rot = 0.6, time = 0, tall = false, ready = false, cut = 0;
  let renderer: WebGLRenderer | null = null;
  const at = new Vector3(), side = new Vector3(), look = new Vector3();
  const targets = (): WebGLRenderTarget[] => [...layers.flatMap((l) => l.low), top];

  return {
    host,
    scene: fin.scene,
    camera: fin.camera,
    async prepare(r) {
      renderer = r;
      world.environment = environment(r);
      world.environmentIntensity = 0.6;
      camera.layers.enableAll();                                       // compile + warm every layer at once
      await prepareWorld(r, { world, camera, target: top, textures });
      targets().forEach((x) => r.initRenderTarget(x));
      ready = true;
    },
    ready: () => ready,
    update(_t, ms) {
      const still = dBridge.still || poster.on;
      const dt = ms / 1000;
      if (dBridge.selected !== selected) {                             // a switch: run the downgrade / upgrade
        from = selected; selected = dBridge.selected; t = still ? 1 : 0; cut = still ? 1 : 0;
      }
      t = Math.min(1, t + dt / 1.1);
      cut = Math.max(0, cut - dt / 0.4);
      if (!still) { time += dt; rot += dt * 0.35; timeU.value += dt; }

      const enter = dBridge.still ? 1 : dBridge.enter;
      const arrive = smooth(0.3, 1, enter);
      slots.forEach((s, i) => {
        const want = i === selected ? smooth(0.45, 1, t) : (i === from && t < 1 ? 1 - smooth(0, 0.55, t) : 0);
        s.level = still ? (i === selected ? 1 : 0) : i === selected ? Math.min(want, arrive) : want;
        layers[i].set(s.level);
        s.hi.group.visible = layers[i].step >= 2;
        s.lo.group.visible = !s.hi.group.visible;
        s.hi.setFlavour?.(dBridge.flavour);
        s.lo.setFlavour?.(dBridge.flavour);
      });
      // never both at 1/1: the shared full-resolution target belongs to the selected one
      const other = 1 - selected;
      if (layers[other].step >= 3 && layers[selected].step >= 3) layers[other].step = 2;

      // places: the selected one on the turntable, the other waiting at the end side
      const move = smooth(0.2, 0.8, t);
      const dir = dBridge.dir;
      side.set(tall ? 0.95 * dir : 2.7 * dir, tall ? 2.35 : 1.05, tall ? -1.2 : -1.4);
      slots.forEach((s, i) => {
        const onTable = i === selected ? move : i === from ? 1 - move : 0;
        at.set(0, table.top, 0).lerp(side, 1 - onTable);
        s.root.position.copy(at);
        s.root.scale.setScalar(0.5 + 0.5 * onTable);
        s.root.rotation.set(0.15 * (1 - onTable), onTable > 0.5 ? rot : -0.6 * dir + time * 0.25, 0);
      });
      table.group.rotation.y = rot;
      const lead = layers[selected].uniforms;
      tableU.uSnap.value = lead.uSnap.value; tableU.uAffine.value = lead.uAffine.value; tableU.uSnapRes.value.copy(lead.uSnapRes.value);

      const mx = poster.on ? 0 : dBridge.mx, my = poster.on ? 0 : dBridge.my;
      camera.position.set(mx * 0.3, (tall ? 2.6 : 1.75) + my * 0.15, tall ? 7.6 : 4.9);
      look.set(0, tall ? 0.8 : 0.5, 0);                               // tall: the dessert in the lower half, under the title
      camera.lookAt(look);

      const a = layers[selected], b = layers[other];
      const ta = a.target(), tb = b.target();
      fin.l0.tex.value = ta.texture; fin.l0.size.value.set(ta.width, ta.height); fin.l0.k.value = a.k; fin.l0.glitch.value = still ? 0 : a.glitch; fin.l0.on.value = 1;
      fin.l1.tex.value = tb.texture; fin.l1.size.value.set(tb.width, tb.height); fin.l1.k.value = b.k; fin.l1.glitch.value = still ? 0 : b.glitch;
      fin.l1.on.value = poster.on ? 0 : 1;
      fin.uniforms.uTime.value = time;
      // arrival: a pixel dissolve out of the flat colour the film ended on · reduced motion: a plain cross-fade on a switch
      const fade = still ? cut : 1 - smooth(0, 0.32, enter);
      fin.uniforms.uFade.value = fade;
      fin.uniforms.uBayer.value = still ? 0 : 1;
      fin.uniforms.uBlock.value = still ? 1 : 1 + 23 * (1 - smooth(0, 0.3, enter));
      fin.uniforms.uGlow.value.set(0.5, tall ? 0.42 : 0.4);
    },
    prerender(r) {
      const before = r.getRenderTarget();
      r.setClearColor(0x000000, 0);
      const order = [1 - selected, selected];                           // the waiting one first, so the shared target is free
      for (const i of order) {
        camera.layers.set(i + 1);
        if (i === selected) camera.layers.enable(3);                    // the turntable belongs to the selected one
        r.setRenderTarget(layers[i].target());
        r.clear();
        r.render(world, camera);
      }
      camera.layers.enableAll();
      r.setRenderTarget(before);
    },
    resize(width, height) {
      tall = host.clientWidth / host.clientHeight < 0.9;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      top.setSize(width, height);
      layers.forEach((l) => l.resize(width, height));
      tableU.uSnapRes.value.copy(layers[0].uniforms.uSnapRes.value);
      fin.uniforms.uRes.value.set(width, height);
      if (renderer) targets().forEach((x) => renderer!.initRenderTarget(x));
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      all.forEach((m) => m.dispose());
      textures.forEach((x) => x.dispose());
      fin.material.dispose();
      layers.forEach((l) => l.dispose()); top.dispose();
    },
  };
}
