import '@fontsource/spectral/latin-200.css'; import '@fontsource/spectral/latin-300.css'; import '@fontsource/spectral/latin-400.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clock, EXAMPLE, LATE, load, n } from '../shared/day.ts';
import { clamp, ease, mix, onFrame, start, still } from '../shared/clock.ts';
import heightUrl from './maps/height.png'; import albedoUrl from './maps/albedo.jpg'; import lightsUrl from './maps/lights.jpg';

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const world = await load(), { day, airports } = world, DEL = world.at(EXAMPLE.code);
const closure = { airport: DEL, start: EXAMPLE.start, end: EXAMPLE.end }, result = world.close([closure]);

/* ---------- Land ---------- */
const L0 = 60, L1 = 101, B0 = 2, B1 = 40, KX = 0.927, PEAK = 1.75, LAT0 = 21, LON0 = 80;
const at = (lon: number, lat: number) => [(lon - LON0) * KX, -(lat - LAT0)] as const;
const picture = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
const loader = new THREE.TextureLoader();
const [hi, albedo, lights] = await Promise.all([picture(heightUrl), loader.loadAsync(albedoUrl), loader.loadAsync(lightsUrl)]);
const W = hi.width, H = hi.height, c2 = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true })!;
c2.drawImage(hi, 0, 0);
const px = c2.getImageData(0, 0, W, H).data, field = new Float32Array(W * H), packed = new Uint16Array(W * H * 2);
for (let i = 0; i < W * H; i++) { const v = (px[i * 4]! * 256 + px[i * 4 + 1]!) / 65535; field[i] = Math.pow(v, 1.7) * PEAK; packed[i * 2] = THREE.DataUtils.toHalfFloat(field[i]!); packed[i * 2 + 1] = THREE.DataUtils.toHalfFloat(px[i * 4 + 2]! / 255); }
const heights = new THREE.DataTexture(packed, W, H, THREE.RGFormat, THREE.HalfFloatType); heights.minFilter = heights.magFilter = THREE.LinearFilter; heights.flipY = false; heights.needsUpdate = true;
const ground = (lon: number, lat: number) => { const x = Math.round((lon - L0) / (L1 - L0) * (W - 1)), y = Math.round((B1 - lat) / (B1 - B0) * (H - 1)); return x < 0 || y < 0 || x >= W || y >= H ? 0 : field[y * W + x]!; };
for (const t of [albedo, lights]) { t.flipY = false; t.anisotropy = 8; } albedo.colorSpace = THREE.SRGBColorSpace;

const SUN = /* glsl */`
uniform float minute;
const float DEC=-.4065; // Sun's declination on 16 December.
// Direction to the sun at a place: x east, y up, z south.
vec3 sunAt(float lon,float lat){ float utc=(minute+240.)/60.-5.5, H=radians((utc+.075-12.)*15.+lon), p=radians(lat);
  return normalize(vec3(-cos(DEC)*sin(H), sin(p)*sin(DEC)+cos(p)*cos(DEC)*cos(H), -(cos(p)*sin(DEC)-sin(p)*cos(DEC)*cos(H)))); }
vec3 sunColour(float s){ float m=1./(max(s,0.)+.055); return 3.5*exp(-vec3(.045,.13,.34)*m*.62)*smoothstep(-.035,.09,s); }
vec3 skyColour(float s){ return mix(vec3(.013,.021,.045),vec3(.105,.15,.235),smoothstep(-.2,.35,s))+vec3(.13,.065,.05)*exp(-pow((s-.02)/.13,2.)); }`;
const shared = { minute: { value: 60 }, heights: { value: heights }, eye: { value: new THREE.Vector3() }, shut: { value: new THREE.Vector4() }, dark: { value: 0 } };
const HAZE = /* glsl */`
vec3 hazeColour(vec3 v,float s){ vec3 S=sunAt(82.,24.); float low=exp(-pow((s-.01)/.17,2.)); float to=max(0.,dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(S.x,0.,S.z))));
  vec3 day=vec3(.42,.43,.43)*smoothstep(-.08,.35,s); vec3 dusk=mix(vec3(.34,.20,.25),vec3(1.25,.55,.20),pow(to,1.5))*low*.85; dusk*=1.-smoothstep(.06,.30,S.y); return vec3(.012,.019,.04)+day*vec3(1.02,.93,.80)*.95*(1.-low*.55)+dusk; }`;
const land = new THREE.Mesh(new THREE.PlaneGeometry((L1 - L0) * KX, B1 - B0, 620, 574).rotateX(-Math.PI / 2).translate(((L0 + L1) / 2 - LON0) * KX, 0, LAT0 - (B0 + B1) / 2), new THREE.ShaderMaterial({
  uniforms: { ...shared, albedo: { value: albedo }, lights: { value: lights } },
  vertexShader: /* glsl */`uniform sampler2D heights; out vec3 P; out vec2 G; void main(){ G=vec2(uv.x,1.-uv.y); vec3 p=position; p.y=texture(heights,G).x; P=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */`precision highp float; in vec3 P; in vec2 G; uniform sampler2D heights,albedo,lights; uniform vec3 eye; uniform vec4 shut; uniform float dark; ${SUN} ${HAZE}
  const vec2 SIZE=vec2(${(41 * KX).toFixed(4)},38.);
  float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
  float shadow(vec3 p,vec3 s){ float flat_=length(s.xz); vec2 d=s.xz/flat_; float slope=max(s.y,.0)/flat_*1.15+.012, k=1., t=.02+.02*hash(gl_FragCoord.xy);
    for(int i=0;i<34;i++){ vec2 q=G+d*t/SIZE; float h=texture(heights,q).x, ray=p.y+.006+slope*t; k=min(k,1.+(ray-h)*(9./(t*1.6+.12))); if(k<0.||ray>1.76) break; t+=.022+t*.085; } return smoothstep(0.,1.,clamp(k,0.,1.)); }
  void main(){
    vec2 e=vec2(1./${W}.,0.), f=vec2(0.,1./${H}.); vec2 hl=texture(heights,G).xy; float landness=smoothstep(.35,.65,hl.y);
    float dx=texture(heights,G+e).x-texture(heights,G-e).x, dz=texture(heights,G+f).x-texture(heights,G-f).x;
    vec3 N=normalize(vec3(-dx/(2.*SIZE.x*e.x),1.,-dz/(2.*SIZE.y*f.y)));
    float lon=${L0}.+G.x*41., lat=${B1}.-G.y*38.; vec3 S=sunAt(lon,lat); vec3 V=normalize(eye-P);
    vec3 A=texture(albedo,G).rgb; float g=dot(A,vec3(.3,.6,.1)); A=mix(vec3(g)*vec3(1.10,1.0,.88),A,.50); A=min(A*1.22,vec3(.46,.45,.44)); 
    float occ=clamp(1.-.55*(texture(heights,G+e*7.).x+texture(heights,G-e*7.).x+texture(heights,G+f*7.).x+texture(heights,G-f*7.).x-4.*hl.x),.35,1.25);
    float sh=S.y>-.06?shadow(P,S):0.; vec3 sun=sunColour(S.y), sky=skyColour(S.y);
    float nl=max(0.,dot(N,normalize(S+vec3(0,.10,0))));
    vec3 c=A*(sun*nl*sh+sky*occ*(.6+.4*N.y));
    // Sea: dark water, the sky in it, and a broad glitter under the sun.
    vec2 w=P.xz*9.; vec3 wn=normalize(vec3((noise(w)-.5)*.10+(noise(w*3.1)-.5)*.10,1.,(noise(w+9.)-.5)*.10+(noise(w*3.1+4.)-.5)*.10));
    float fr=.03+.97*pow(1.-max(0.,dot(V,wn)),5.); vec3 HZ=hazeColour(-V,S.y);
    vec3 sea=vec3(.008,.017,.023)*(sun*max(S.y,0.)*1.1+sky*2.)+HZ*fr*.7+sun*pow(max(0.,dot(wn,normalize(S+V))),260.)*1.6;
    sea+=vec3(.03,.075,.075)*(sun*max(S.y,0.)+sky)*smoothstep(.0,.35,hl.y)*.9;
    c=mix(sea,c,landness);
    // Lamps come on as the sky darkens. The closed airport takes its city with it.
    float night=1.-smoothstep(-.13,.03,S.y), l=texture(lights,G).r; float far=length((P.xz-shut.xy)); float off=dark*(1.-smoothstep(shut.z*.70,shut.z,far));
    vec3 lamp=mix(vec3(1.,.42,.12),vec3(1.,.66,.34),l*l)*(l*l*l*1.75+l*.34); c+=lamp*night*(1.-off*.985); c*=1.-off*night*.35;
    float dist=length(eye-P), hz=1.-exp(-pow(dist/56.,3.4)); vec2 b=min(G,1.-G); hz=max(hz,1.-smoothstep(0.,.075,min(b.x,b.y)));
    c=mix(c,hazeColour(-V,S.y),clamp(hz,0.,1.)); gl_FragColor=vec4(c,1.); }`,
}));

/* ---------- Sky ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: shared,
  vertexShader: `out vec3 D; void main(){ D=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
  fragmentShader: /* glsl */`precision highp float; in vec3 D; ${SUN} ${HAZE} float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
  void main(){ vec3 d=normalize(D), S=sunAt(82.,24.); float s=S.y, u=max(d.y,0.); vec3 hz=hazeColour(d,s); vec3 zen=vec3(.004,.007,.018)+vec3(.045,.10,.165)*smoothstep(-.12,.4,s)+vec3(.05,.05,.13)*exp(-pow((s+.03)/.12,2.));
   vec3 c=mix(hz,zen,1.-exp(-u*7.5)); float a=max(0.,dot(d,S)); c+=vec3(1.6,.75,.3)*pow(a,60.)*.5*smoothstep(-.14,.0,s)+vec3(9.,6.,3.4)*smoothstep(.99955,.9998,a)*smoothstep(-.03,.02,s);
   vec3 g=floor(d*260.); float st=step(.9985,h3(g))*h3(g+3.); c+=st*.5*(1.-smoothstep(-.2,-.06,s))*smoothstep(.02,.25,u); gl_FragColor=vec4(c,1.); }` }));

/* ---------- Flights as long exposures: every point of a trail knows the minute it was flown. ---------- */
const N = 36, A: number[] = [], B: number[] = [], K: number[] = [];
const inside = (i: number) => airports[i]!.lon > L0 + 2 && airports[i]!.lon < L1 - 1 && airports[i]!.lat > B0 + 1 && airports[i]!.lat < B1 - 1;
day.planes.forEach((p, i) => p.flights.forEach((f, j) => {
  const a = airports[f.from]!, b = airports[f.to]!, o = result.outcomes[i]![j]!; if (!inside(f.from) && !inside(f.to)) return;
  const [ax, az] = at(a.lon, a.lat), [bx, bz] = at(b.lon, b.lat), dist = Math.hypot(ax - bx, az - bz), up = 0.10 + Math.min(0.62, dist * 0.055), ga = ground(a.lon, a.lat), gb = ground(b.lon, b.lat);
  const bend = (((i * 37 + j * 11) % 17) / 17 - 0.5) * 0.09, kind = o.late < LATE ? 0 : o.root === i * 100 + j ? 1 : 2;
  const spot = (u: number) => { const e = Math.sin(Math.PI * u); return [ax + (bx - ax) * u - (bz - az) * bend * e, Math.max(0.02, mix(ga, gb, u)) + 0.02 + up * Math.pow(e, 0.55), az + (bz - az) * u + (bx - ax) * bend * e]; };
  for (let k = 0; k < N; k++) { const u = k / N, v = (k + 1) / N, q = spot(u), r = spot(v), d = f.on - f.off; A.push(...q, o.off + d * u); B.push(...r, o.off + d * v); K.push(kind, k === 0 ? 1 : 0); }
}));
const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]), 3)); quad.setIndex([0, 2, 1, 1, 2, 3]);
quad.setAttribute('A', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); quad.setAttribute('B', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); quad.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(K), 2)); quad.instanceCount = K.length / 2;
const trailUniforms = { ...shared, size: { value: new THREE.Vector2() }, tail: { value: 55 }, thick: { value: 1 } };
const trails = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: trailUniforms, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`in vec4 A,B; in vec2 kind; uniform vec2 size; uniform float tail,thick; out vec4 C; out float y; ${SUN}
  void main(){ float t=position.x<.5?A.w:B.w, age=minute-t; vec3 p=mix(A.xyz,B.xyz,position.x);
    if(minute<A.w){ gl_Position=vec4(2.); return; }
    float tip=1.; if(minute<B.w&&position.x>.5){ tip=.12; float k=(minute-A.w)/(B.w-A.w); p=mix(A.xyz,B.xyz,k); age=0.; }
    float late=step(.5,kind.x); vec4 a=projectionMatrix*viewMatrix*vec4(A.xyz,1.), b=projectionMatrix*viewMatrix*vec4(B.xyz,1.), c=projectionMatrix*viewMatrix*vec4(p,1.);
    vec2 d=(b.xy/b.w-a.xy/a.w)*size; d=normalize(d+1e-6); vec2 nn=vec2(-d.y,d.x);
    float fresh=exp(-age/(tail*mix(.42,.95,late))), head=exp(-age/3.5);
    float s=sunAt((p.x/.927)+80.,21.-p.z).y, day=smoothstep(-.1,.12,s);
    float w=thick*mix(.62,.95,late)*(1.+head*1.3)*mix(.35,1.,fresh)*clamp(20./c.w,.6,1.6)*tip; c.xy+=nn*position.y*(w+.8*tip)/size*c.w;
    vec3 lampy=late<.5?vec3(1.,.80,.52):kind.x<1.5?vec3(1.,.13,.05):vec3(1.,.34,.07); vec3 lit=late<.5?vec3(1.0,.98,.94):kind.x<1.5?vec3(1.05,.045,.015):vec3(1.7,.36,.02);
    float al=fresh*mix(.62,.95,late)+late*.10*exp(-age/500.)+.022*exp(-age/400.); vec3 col=mix(lampy*(.75+head*4.2),lit*(1.+head*1.2),day); al=min(1.,al*mix(1.,mix(.55,1.,late),day));
    float haze=exp(-pow(c.w/40.,4.)); C=vec4(col*al,al*mix(.25,.95,day))*haze; y=position.y; gl_Position=c; }`,
  fragmentShader: `precision highp float; in vec4 C; in float y; void main(){ gl_FragColor=C*(1.-smoothstep(.25,1.,abs(y))); }` }));
trails.frustumCulled = false; trails.renderOrder = 2;

/* ---------- Aircraft that should have left and have not: they gather round their airport as waiting lamps. ---------- */
interface Wait { airport: number; from: number; to: number; kind: number }
const waits: Wait[] = []; day.planes.forEach((p, i) => p.flights.forEach((f, j) => { const o = result.outcomes[i]![j]!; if (o.late >= 5 && inside(f.from)) waits.push({ airport: f.from, from: f.off, to: o.off, kind: o.root === i * 100 + j ? 1 : 2 }); }));
waits.sort((a, b) => a.from - b.from);
const MAX = 400, wp = new Float32Array(MAX * 4), waitGeo = new THREE.InstancedBufferGeometry(); waitGeo.setAttribute('position', quad.getAttribute('position')); waitGeo.setIndex([0, 2, 1, 1, 2, 3]);
const wa = new THREE.InstancedBufferAttribute(wp, 4); wa.setUsage(THREE.DynamicDrawUsage); waitGeo.setAttribute('at', wa);
const lamps = new THREE.Mesh(waitGeo, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: trailUniforms, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `in vec4 at; uniform vec2 size; uniform float thick; out vec2 q; out float k; void main(){ q=vec2(position.x*2.-1.,position.y); k=at.w; vec4 c=projectionMatrix*viewMatrix*vec4(at.xyz,1.); c.xy+=q*thick*4.6*clamp(16./c.w,.7,2.4)/size*c.w; gl_Position=c; }`,
  fragmentShader: `precision highp float; in vec2 q; in float k; void main(){ float r=length(q), a=1.-smoothstep(.42,.62,r), g=exp(-r*r*5.)*.5; vec3 c=k<1.5?vec3(1.9,.20,.08):vec3(2.,.62,.12); gl_FragColor=vec4(c*(a+g),a); }` }));
lamps.frustumCulled = false; lamps.renderOrder = 3;
const perAirport = new Map<number, number>();
function gather(minute: number) {
  perAirport.clear(); let k = 0;
  for (const w of waits) { if (minute < w.from || minute >= w.to || k >= MAX) continue; const i = perAirport.get(w.airport) ?? 0; perAirport.set(w.airport, i + 1); const a = airports[w.airport]!, [x, z] = at(a.lon, a.lat), r = 0.10 * Math.sqrt(i + 0.6), t = i * 2.39996; wp.set([x + r * Math.cos(t), ground(a.lon, a.lat) + 0.05, z + r * Math.sin(t), w.kind], k++ * 4); }
  waitGeo.instanceCount = k; wa.needsUpdate = true;
}

/* ---------- Picture ---------- */
const canvas = $<HTMLCanvasElement>('#land'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); scene.add(sky, land, trails, lamps); const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 600);
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, gain: { value: 1 } }, vertexShader: `out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: /* glsl */`precision highp float; in vec2 v; uniform sampler2D tDiffuse; vec3 film(vec3 x){ x*=.82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec3 c=texture(tDiffuse,v).rgb; float yy=dot(c,vec3(.25,.6,.15)); c*=mix(vec3(.93,.97,1.10),vec3(1.09,1.0,.87),smoothstep(.02,.6,yy)); vec2 q=v-.5; c*=1.-dot(q,q)*.55; c=film(c); c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/170.; gl_FragColor=vec4(c,1.); }` }));

let phone = false;
const BAR = () => phone ? 190 : 158;
function layout() { phone = innerWidth < 700; const w = innerWidth, h = innerHeight - BAR(); phone = w < 700; const r = Math.min(devicePixelRatio, 1.6); renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); trailUniforms.size.value.set(w * r, h * r).multiplyScalar(0.5); trailUniforms.thick.value = r; camera.aspect = w / h; camera.fov = phone ? 46 : 33; camera.updateProjectionMatrix(); }
/** The camera leans in on the closed airport, then draws back to watch the delay travel. It turns slowly with the sun. */
function look(minute: number, near: number) {
  const turn = mix(-0.62, 0.42, clamp(minute / 1080)), [dx, dz] = at(airports[DEL]!.lon, airports[DEL]!.lat);
  const wide = phone ? { x: 0.0, z: -0.6, d: 37, e: 0.66 } : { x: 0.6, z: 0.3, d: 31, e: 0.52 }, tight = phone ? { d: 21, e: 0.5 } : { d: 17.5, e: 0.36 };
  const tx = mix(wide.x, dx + 0.7, near), tz = mix(wide.z, dz + 0.9, near), d = mix(wide.d, tight.d, near), e = mix(wide.e, tight.e, near), a = turn * mix(1, 0.75, near);
  camera.position.set(tx + Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, tz + Math.cos(a) * Math.cos(e) * d); camera.lookAt(tx, mix(0.2, 0.5, near), tz); shared.eye.value.copy(camera.position);
}

/* ---------- Words, hour, sun ---------- */
const lateBy = (minute: number) => { let d = 0, k = 0; result.outcomes.forEach((l, i) => l.forEach((o, j) => { if (o.late >= LATE && o.off <= minute) o.root === i * 100 + j ? d++ : k++; })); return [d, k] as const; };
function words(m: number): string {
  if (m < closure.start) return 'Before dawn, the first flights leave.';
  if (m < 180) return 'Delhi closes at 05:30.';
  if (m < closure.end) return `${perAirport.get(DEL) ?? 0} aircraft are waiting on the ground there.`;
  const [d, k] = lateBy(m);
  if (m < 420) return 'It opens again at 08:30. The delay is already in the air.';
  if (m < 1200) return `${n(d + k)} flights late so far. ${n(k)} of them only because their own aircraft came in late.`;
  return `${n(result.late)} flights left late, from three closed hours at one airport.`;
}
const elevation = (m: number) => { const Hh = ((m + 240) / 60 - 5.5 + 0.075 - 12) * 15 + 79, r = Math.PI / 180; return Math.sin(21 * r) * Math.sin(-0.4065) + Math.cos(21 * r) * Math.cos(0.4065) * Math.cos(Hh * r); };
const END = 1500, arc = Array.from({ length: 101 }, (_, i) => [i / 100 * 560, 40 - elevation(i / 100 * END) * 44] as const);
$('#sky').innerHTML = `<svg viewBox="0 0 560 78" aria-hidden="true"><path d="M0 40H560" stroke="#fff6e8" stroke-opacity=".38"/><path d="M${arc.map(p => p.join(' ')).join('L')}" fill="none" stroke="#fff6e8" stroke-opacity=".75" stroke-width="1.2"/><path id="cut" stroke="#ff7a3c" stroke-width="4" fill="none"/><circle id="disc" r="9" fill="#ffe2ae"/></svg>`;
$('#cut').setAttribute('d', `M${arc.filter((_, i) => i / 100 * END >= closure.start && i / 100 * END <= closure.end).map(p => p.join(' ')).join('L')}`);
const NAMED = ['DEL', 'BOM', 'BLR', 'CCU', 'HYD', 'MAA', 'GAU', 'SXR'].map(world.at), v = new THREE.Vector3();
$('#places').innerHTML = NAMED.map(a => `<span class="${a === DEL ? 'shut' : ''}">${airports[a]!.city}</span>`).join('');
function dress(m: number, near: number) {
  $('#hour').textContent = clock(m); const t = words(m); if ($('#sub').textContent !== t) $('#sub').textContent = t;
  const s = elevation(m), disc = $('#disc'); disc.setAttribute('cx', String(m / END * 560)); disc.setAttribute('cy', String(40 - s * 44)); disc.setAttribute('fill', s < 0 ? '#1a2233' : '#ffe2ae'); disc.setAttribute('stroke', '#fff6e8');
  $('#sky').setAttribute('aria-valuetext', clock(m));
  NAMED.forEach((a, i) => { const p = airports[a]!, [x, z] = at(p.lon, p.lat), el = $('#places').children[i] as HTMLElement; v.set(x, ground(p.lon, p.lat), z).project(camera); const X = (v.x + 1) / 2 * innerWidth, Y = (1 - v.y) / 2 * (innerHeight - BAR()); const shut = a === DEL && m >= closure.start && m < closure.end;
    el.className = a === DEL ? 'shut' : ''; el.style.opacity = a === DEL ? String(m >= closure.start - 4 && m < 400 ? 1 : 0.0) : String(near > 0.4 ? 0.0 : 0.85); if (a === DEL) { const text = shut ? 'Delhi, closed' : 'Delhi'; if (el.textContent !== text) el.textContent = text; el.style.transform = `translate(${X}px,${Y - 74}px)`; } else el.style.transform = `translate(${X + 13}px,${Y - 9}px)`; });
}

/* ---------- Time ---------- */
let minute = 58, auto = true, near = 0, dark = 0, t = 0;
const pace = (m: number) => m < 88 ? 13 : m < 96 ? 9 : m < 270 ? 42 : m < 330 ? 30 : m < 1290 ? 105 : 70;
onFrame((_, dt) => {
  t += dt; if (auto) { minute += pace(minute) * dt; if (minute >= END) { minute = END; auto = false; } }
  near += ((minute > 70 && minute < 285 ? 1 : 0) - near) * (1 - Math.exp(-dt * (minute < 285 ? 1.15 : 0.9)));
  dark += ((minute >= closure.start && minute < closure.end ? 1 : 0) - dark) * (1 - Math.exp(-dt * 6));
  const a = airports[DEL]!, [x, z] = at(a.lon, a.lat); shared.shut.value.set(x, z, 2.1, 0); shared.dark.value = dark; shared.minute.value = minute;
  look(minute, ease(near)); gather(minute); composer.render(); dress(minute, near);
});
const drag = (e: PointerEvent) => { const r = $('#sky').getBoundingClientRect(); auto = false; minute = clamp((e.clientX - r.left) / r.width) * END; };
$<HTMLElement>('#sky').addEventListener('pointerdown', e => { ($('#sky') as HTMLElement).setPointerCapture(e.pointerId); drag(e); });
$<HTMLElement>('#sky').addEventListener('pointermove', e => { if (e.buttons) drag(e); });
$<HTMLElement>('#sky').addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 15 : e.key === 'ArrowLeft' ? -15 : 0; if (d) { auto = false; minute = clamp(minute + d, 0, END); } });
if (still) { auto = false; minute = 262; near = 1; dark = 1; }
void ease; addEventListener('resize', layout); layout(); start();
