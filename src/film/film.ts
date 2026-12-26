import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { KX, LAT0, LON0, PEAK, place } from './camera.ts';
import { mix } from './motion.ts';
import { bow, climb, seed, tall, type Screen } from './screen.ts';
import { COLUMN, GRADE, LAND, SHADE, SHAPE, SKY, TRAIL, WAITING } from './shaders.ts';
import { MAP, onMap, type Tale, type Wait } from './story.ts';
import albedoUrl from './maps/albedo.webp'; import heightUrl from './maps/height.webp'; import lightsUrl from './maps/lights.webp';

const FULL = { sharp: 1.6, samples: 4, mesh: [620, 574], shade: [1024, 948], steps: 34, grow: 1, every: 2, clouds: 5, points: 36, bloom: 1 } as const;
const LIGHT = { sharp: 1, samples: 0, mesh: [300, 278], shade: [512, 474], steps: 18, grow: 1.9, every: 4, clouds: 3, points: 20, bloom: 0.5 } as const;
const WAITS = 700;

const picture = async (url: string) => { const i = new Image(); i.src = url; await i.decode(); return i; };

/** The film drawn with WebGL, over a relief of the land. */
export async function openFilm(canvas: HTMLCanvasElement, light: boolean): Promise<Screen> {
  const q = light ? LIGHT : FULL, [hi, al, li] = await Promise.all([heightUrl, albedoUrl, lightsUrl].map(picture));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;

  const W = hi!.width, H = hi!.height, c2 = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' })!; c2.drawImage(hi!, 0, 0);
  const px = c2.getImageData(0, 0, W, H).data, field = new Float32Array(W * H), packed = new Uint16Array(W * H * 2);
  for (let i = 0; i < W * H; i++) { field[i] = Math.pow((px[i * 4]! * 256 + px[i * 4 + 1]!) / 65535, 1.7) * PEAK; packed[i * 2] = THREE.DataUtils.toHalfFloat(field[i]!); packed[i * 2 + 1] = THREE.DataUtils.toHalfFloat(px[i * 4 + 2]! / 255); }
  const heights = new THREE.DataTexture(packed, W, H, THREE.RGFormat, THREE.HalfFloatType); heights.minFilter = heights.magFilter = THREE.LinearFilter; heights.needsUpdate = true;
  const texture = (image: HTMLImageElement, colour = false) => { const t = new THREE.Texture(image); t.flipY = false; t.anisotropy = light ? 2 : 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const lift = (lon: number, lat: number) => { const x = Math.round((lon - MAP.west) / (MAP.east - MAP.west) * (W - 1)), y = Math.round((MAP.north - lat) / (MAP.north - MAP.south) * (H - 1)); return x < 0 || y < 0 || x >= W || y >= H ? 0 : field[y * W + x]!; };

  const rise = { value: 0 }, minute = { value: 0 }, eye = { value: new THREE.Vector3() }, shut = { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, size = { value: new THREE.Vector2(1, 1) }, thick = { value: 1 };
  // Two flat passes over the land: its shape once, its shadows whenever the sun has moved.
  const flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), flatQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flatScene = new THREE.Scene(); flatScene.add(flatQuad); flatQuad.frustumCulled = false;
  const pass = (to: THREE.WebGLRenderTarget, material: THREE.Material) => { flatQuad.material = material; renderer.setRenderTarget(to); renderer.render(flatScene, flatCamera); renderer.setRenderTarget(null); };
  const shape = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }), shade = new THREE.WebGLRenderTarget(q.shade[0], q.shade[1], { depthBuffer: false });
  const shapeM = new THREE.ShaderMaterial({ ...SHAPE, uniforms: { heights: { value: heights }, texel: { value: new THREE.Vector2(1 / W, 1 / H) } } }), shadeM = new THREE.ShaderMaterial({ ...SHADE, defines: { STEPS: q.steps, GROW: q.grow.toFixed(2) }, uniforms: { heights: { value: heights }, minute } });
  pass(shape, shapeM);

  const land = new THREE.Mesh(new THREE.PlaneGeometry((MAP.east - MAP.west) * KX, MAP.north - MAP.south, q.mesh[0], q.mesh[1]).rotateX(-Math.PI / 2).translate(((MAP.west + MAP.east) / 2 - LON0) * KX, 0, LAT0 - (MAP.south + MAP.north) / 2),
    new THREE.ShaderMaterial({ ...LAND, uniforms: { heights: { value: heights }, albedo: { value: texture(al!, true) }, lights: { value: texture(li!) }, shape: { value: shape.texture }, shade: { value: shade.texture }, eye, shut, minute, hush: rise } })); land.frustumCulled = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ ...SKY, side: THREE.BackSide, depthWrite: false, defines: { CLOUDS: q.clouds }, uniforms: { minute } })); sky.frustumCulled = false;

  const corners = new THREE.BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]), 3), strip = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', corners); g.setIndex([0, 2, 1, 1, 2, 3]); return g; };
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide } as const;
  const trailU = { minute, size, thick, lit: { value: new THREE.Vector2(-1, -1) }, heroOn: { value: 0 }, whole: { value: 0 }, hush: rise };
  const trails = new THREE.Mesh(strip(), new THREE.ShaderMaterial({ ...TRAIL, ...over, uniforms: trailU })); trails.frustumCulled = false; trails.renderOrder = 2;
  const spots = new THREE.InstancedBufferAttribute(new Float32Array(WAITS * 4), 4).setUsage(THREE.DynamicDrawUsage), lampG = strip(); lampG.setAttribute('at', spots);
  const lamps = new THREE.Mesh(lampG, new THREE.ShaderMaterial({ ...WAITING, ...over, depthTest: false, uniforms: { size, thick } })); lamps.frustumCulled = false; lamps.renderOrder = 3;

  const columns = new THREE.Mesh(strip(), new THREE.ShaderMaterial({ ...COLUMN, ...over, depthTest: false, uniforms: { size, thick, rise } })); columns.frustumCulled = false; columns.renderOrder = 4; columns.visible = false;
  const scene = new THREE.Scene(); scene.add(sky, land, trails, lamps, columns);
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 600), target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.samples }), composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.28, 0.5, 1); composer.addPass(bloom); composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, ...GRADE }));

  // Every effect is made ready now, behind the opening, so that none has to be made in the middle of the film.
  await renderer.compileAsync(scene, camera);
  let waits: Wait[] = [], tale: Tale | null = null, shaded = -1e9, frame = 0;
  return {
    lift,
    tell(t) {
      tale = t; waits = t.waits.filter(w => onMap(t.airports[w.airport]!)); shut.value.forEach(v => v.set(0, 0, 0, 0));
      t.change.closures.forEach((c, i) => { const a = t.airports[c.airport]!, [x, z] = place(a.lon, a.lat); shut.value[i]?.set(x, z, 2.1, 0); });
      const N = q.points, A: number[] = [], B: number[] = [], K: number[] = [];
      t.day.planes.forEach((p, i) => p.flights.forEach((f, j) => {
        const a = t.airports[f.from]!, b = t.airports[f.to]!, o = t.result.outcomes[i]![j]!; if (!onMap(a) && !onMap(b)) return;
        const [ax, az] = place(a.lon, a.lat), [bx, bz] = place(b.lon, b.lat), up = climb(Math.hypot(ax - bx, az - bz)), ga = lift(a.lon, a.lat), gb = lift(b.lon, b.lat), side = bow(i, j), kind = o.late < 15 ? 0 : o.root === i * 100 + j ? 1 : 2;
        const spot = (u: number): [number, number, number] => { const e = Math.sin(Math.PI * u); return [ax + (bx - ax) * u - (bz - az) * side * e, Math.max(0.02, mix(ga, gb, u)) + 0.02 + up * Math.pow(e, 0.55), az + (bz - az) * u + (bx - ax) * side * e]; };
        for (let k = 0; k < N; k++) { const u = k / N, v = (k + 1) / N; A.push(...spot(u), o.off + (f.on - f.off) * u); B.push(...spot(v), o.off + (f.on - f.off) * v); K.push(kind, o.flownBy); }
      }));
      const g = trails.geometry; g.dispose(); const next = strip(); next.setAttribute('A', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); next.setAttribute('B', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); next.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(K), 2)); next.instanceCount = K.length / 2; trails.geometry = next;
      const list = t.hurts.filter(h => onMap(t.airports[h.airport]!)).reverse(), most = t.hurts[0]?.minutes ?? 1, at = new Float32Array(list.length * 4), part = new Float32Array(list.length * 2);
      list.forEach((h, k) => { const a = t.airports[h.airport]!, [x, z] = place(a.lon, a.lat); at.set([x, lift(a.lon, a.lat), z, 0], k * 4); part.set([tall(h.minutes, most), h.direct / Math.max(1, h.minutes)], k * 2); });
      columns.geometry.dispose(); const c = strip(); c.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); c.setAttribute('part', new THREE.InstancedBufferAttribute(part, 2)); c.instanceCount = list.length; columns.geometry = c;
    },
    size(w, h) {
      // During development, the recorder may ask for every pixel of a 4K picture.
      const r = Math.min(devicePixelRatio, (import.meta.env.DEV && (globalThis as { __sharp?: number }).__sharp) || q.sharp); renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); bloom.setSize(w * r * q.bloom, h * r * q.bloom);
      size.value.set(w * r / 2, h * r / 2); thick.value = r; camera.aspect = w / h;
    },
    draw(m) {
      minute.value = m.minute; camera.fov = m.pose.fov; camera.updateProjectionMatrix(); camera.position.set(...m.pose.eye); camera.lookAt(...m.pose.aim); eye.value.copy(camera.position);
      m.dark.forEach((d, i) => { if (shut.value[i]) shut.value[i]!.w = d; }); trailU.heroOn.value = m.hero; trailU.whole.value = m.whole; trailU.lit.value.set(...m.lit); rise.value = m.rise; columns.visible = m.rise > 0.002;
      const n = new Map<number, number>(); let k = 0;
      if (tale) for (const w of waits) { if (w.from > m.minute || k >= WAITS) break; if (m.minute >= w.to) continue; const i = n.get(w.airport) ?? 0, a = tale.airports[w.airport]!, [x, z] = place(a.lon, a.lat), [dx, dz] = seed(i); n.set(w.airport, i + 1); spots.setXYZW(k++, x + dx, lift(a.lon, a.lat) + 0.05, z + dz, w.direct ? 1 : 0); }
      lampG.instanceCount = k; spots.needsUpdate = true; lamps.visible = k > 0;
      if (Math.abs(m.minute - shaded) > 12 || (frame++ % q.every === 0 && Math.abs(m.minute - shaded) > 0.4)) { shaded = m.minute; pass(shade, shadeM); }
      composer.render();
    },
    dispose() { trails.geometry.dispose(); lampG.dispose(); land.geometry.dispose(); shape.dispose(); shade.dispose(); target.dispose(); composer.dispose(); heights.dispose(); renderer.dispose(); },
  };
}
