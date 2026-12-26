import '@fontsource-variable/archivo/wdth.css';
import * as THREE from 'three';
import { clock, EXAMPLE, LATE, load } from '../shared/day.ts';
import { clamp, onFrame, start, still } from '../shared/clock.ts';
import type { Result } from '../../src/engine.ts';

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const world = await load(), { day, airports } = world;
await document.fonts.load('800 100px "Archivo Variable"');

/* Every flight. An aircraft's flights hang side by side, so a delay that travels reads as a run of flaps. */
const flights = day.planes.flatMap((p, plane) => p.flights.map((f, flight) => ({ plane, flight, f }))).sort((a, b) => day.planes[a.plane]!.flights[0]!.off - day.planes[b.plane]!.flights[0]!.off || a.plane - b.plane || a.flight - b.flight);

const morning = [...flights]; let place = new Map<number, number>(), nth = new Map<number, number>();
const file = () => { place = new Map(flights.map((x, i) => [x.plane * 100 + x.flight, i])); nth = new Map([...new Set(flights.map(x => x.plane))].map((p, i) => [p, i])); }; file();
const shade = (i: number) => nth.get(flights[i]!.plane)! % 2 ? 5 : 0;
const busy = (() => { const c = airports.map(() => 0); flights.forEach(({ f }) => { c[f.from]!++; c[f.to]!++; }); return c.map((n, i) => [n, i] as const).filter(([, i]) => airports[i]!.country === 'IN').sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => x[1]); })();

/* ---------- Letters ---------- */
const SET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-+', AC = 8, CW = 256, CH = 384, atlas = Object.assign(document.createElement('canvas'), { width: AC * CW, height: Math.ceil(SET.length / AC) * CH }), g = atlas.getContext('2d')!;
g.fillStyle = '#000'; g.fillRect(0, 0, atlas.width, atlas.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
[...SET].forEach((ch, i) => { const x = (i % AC) * CW + CW / 2, y = Math.floor(i / AC) * CH; g.save(); g.font = '780 330px "Archivo Variable"'; g.translate(x, y + CH * 0.5 + 118); const w = g.measureText(ch).width; g.scale(Math.min(1.12, 214 / w), 1); g.fillText(ch, 0, 0); g.restore(); });
const letters = new THREE.CanvasTexture(atlas); letters.anisotropy = 8; letters.flipY = false; letters.generateMipmaps = true; letters.minFilter = THREE.LinearMipmapLinearFilter;
const Y = 0, K = 1, R = 2, WHITE = 3, OFF = 4, face = (ch: string, style: number) => style * 64 + Math.max(0, SET.indexOf(ch));

/* ---------- Flaps. One instance per flap; the vertex shader draws its three moving parts. ---------- */
interface Flap { x: number; y: number; w: number; h: number; now: number; next: number; t: number; speed: number; queue: number[]; big: number }
const flaps: Flap[] = [];
const add = (big: number): Flap => { const f = { x: 0, y: 0, w: 1, h: 1, now: face(' ', OFF), next: face(' ', OFF), t: 9, speed: big ? 11 : 4.6 + ((flaps.length * 7919) % 97) / 60, queue: [] as number[], big }; flaps.push(f); return f; };
const COLS = 13, code = [0, 1, 2].map(() => add(2)), rows = [0, 1, 2, 3].map(() => Array.from({ length: COLS }, () => add(1))), wall = flights.map(() => add(0));
/** A real flap passes every letter in between. Long journeys are cut short so that the words arrive together. */
function turn(f: Flap, to: number) {
  const last = f.queue.at(-1) ?? f.next; if (last === to) return; if (!f.big) { f.queue = [to]; return; }
  const a = last % 64, b = to % 64, style = to >> 6, n = (b - a + SET.length) % SET.length, steps = Math.min(n, f.big > 1 ? 9 : 7); f.queue = [];
  for (let k = steps - 1; k > 0; k--) f.queue.push(style * 64 + (b - k + SET.length) % SET.length); f.queue.push(to);
}
const write = (row: Flap[], text: string, style: number, blank = style) => [...text.padEnd(COLS).slice(0, COLS)].forEach((ch, i) => turn(row[i]!, face(ch, ch === ' ' ? blank : style)));

const geo = new THREE.InstancedBufferGeometry(), vs: number[] = [], ix: number[] = [];
for (let part = 0; part < 3; part++) { const b = vs.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) vs.push(u!, v!, part); ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vs), 3)); geo.setIndex(ix); geo.instanceCount = flaps.length;
const boxes = new THREE.InstancedBufferAttribute(new Float32Array(flaps.length * 4), 4), states = new THREE.InstancedBufferAttribute(new Float32Array(flaps.length * 4), 4); states.setUsage(THREE.DynamicDrawUsage);
geo.setAttribute('box', boxes); geo.setAttribute('state', states);
const uniforms = { letters: { value: letters }, view: { value: new THREE.Vector2() }, time: { value: 0 } };
const COMMON = /* glsl */`
precision highp float; uniform vec2 view; 
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
// One long lamp above the board, a little left of centre.
float lampAt(vec2 p){ vec2 q=(p/view)*vec2(1.,1.); return .40+.88*exp(-pow((q.x-.36)*1.25,2.)-pow((q.y+.06)*1.15,2.)); }`;
const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms,
  vertexShader: /* glsl */`in vec4 box,state; out vec2 q; out vec3 world_; flat out float part,ang; flat out vec4 B,S; out vec3 N;
  void main(){ part=position.z; B=box; S=state; float t=state.z; ang=3.14159*clamp(t,0.,1.2); vec2 half_=vec2(box.z,box.w*.5); vec3 p; N=vec3(0,0,1);
    q=position.xy; float jitter=(state.w-.5);
    if(part<.5) p=vec3(q.x*half_.x,-q.y*half_.y,0.);            // new letter, upper half
    else if(part<1.5) p=vec3(q.x*half_.x,-half_.y-q.y*half_.y,0.); // old letter, lower half
    else { float a=t>=1.&&t<8.?ang:min(ang,3.14159); float r=(1.-q.y)*half_.y; p=vec3(q.x*half_.x,-half_.y+cos(a)*r,sin(a)*r+.6); N=vec3(0.,sin(a),cos(a)); if(cos(a)<0.) N=-N; }
    p.z+=part<1.5?0.:.4; p.z+=jitter*q.y*(part<.5?0.:1.)*min(3.,box.w*.03);
    p.xy+=vec2(box.x,-box.y); world_=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */`${COMMON} uniform sampler2D letters; in vec2 q; in vec3 world_,N; flat in float part,ang; flat in vec4 B,S;
  float box2(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
  void main(){
    float t=S.z, a=min(ang,3.14159); bool turned=part>1.5&&a>1.5708; if(part>1.5&&t>=8.) discard;
    float id=part<.5?S.y:part<1.5?S.x:turned?S.y:S.x; 
    vec2 px=vec2(q.x*B.z, (part<.5||(part>1.5&&!turned))?q.y*B.w*.5: part<1.5? B.w*.5+q.y*B.w*.5 : B.w-q.y*B.w*.5); // place on the whole card
    bool upper=px.y<B.w*.5; float cy=upper?B.w*.25:B.w*.75; float R=min(B.z*.045,7.);
    float d=box2(px-vec2(B.z*.5,cy),vec2(B.z*.5,B.w*.25-B.w*.0045-.25),R);
    // Notches beside the axle.
    float big=smoothstep(26.,60.,B.w); vec2 n=vec2(min(px.x,B.z-px.x),abs(px.y-B.w*.5)); float pin=box2(n,vec2(B.z*.030,B.w*.040),1.); bool axle=big>.5&&pin<0.; if(axle&&part>1.5) discard; if(!axle) d=max(d,-(pin-1.6)*big-(1.-big)*9.); else d=-1.;
    float aa=fwidth(px.x)+.001, mask=1.-smoothstep(-aa*.6,aa*.6,d); if(mask<.02) discard;
    if(axle){ float k=(px.y-B.w*.5)/(B.w*.04); vec3 st=vec3(.20,.19,.17)*(.25+.95*exp(-pow((k+.35)*1.9,2.)))*lampAt(vec2(world_.x,-world_.y))*1.5; gl_FragColor=vec4(pow(st,vec3(1./2.2)),1.); return; }
    float style=floor(id/64.), ch=mod(id,64.); vec2 cell=vec2(mod(ch,8.),floor(ch/8.)); vec2 uvc=vec2(px.x/B.z,px.y/B.w);
    float want=B.z/B.w/.6667; uvc.x=(uvc.x-.5)*max(1.,want)+.5; uvc.y=(uvc.y-.5)*max(1.,1./want)+.5; 
    float ink=0.; if(ch>.5&&uvc.x>0.&&uvc.x<1.&&uvc.y>0.&&uvc.y<1.) ink=texture(letters,(cell+uvc)/vec2(8.,${(atlas.height / CH).toFixed(1)})).r; ink=smoothstep(.35,.65,ink);
    vec3 yellow=vec3(1.,.545,.0), black=vec3(.0065,.0058,.005), red=vec3(.70,.016,.008), white=vec3(.86,.82,.72);
    vec3 card=style<.5?yellow:style<1.5?black:style<2.5?red:style<3.5?white:style<4.5?vec3(.020,.018,.016):style<5.5?vec3(.93,.43,.0):black, let_=style<.5?black:style<1.5?yellow:style<2.5?vec3(.95,.92,.85):black;
    float grain=noise(world_.xy*1.7)*.5+noise(world_.xy*.35)*.5, wear=mix(1.,.93+.14*grain,big); card*=1.+(hash(B.xy)-.5)*.10;
    vec3 base=mix(card,let_,ink);
    // Light: matt paint, a satin sheen that sweeps over a card as it falls.
    float L=lampAt(vec2(world_.x,-world_.y)); float card_=hash(B.xy+(upper?0.:3.7)+floor(id/64.)*.13); vec3 nn=normalize(N+vec3((card_-.5)*.075,(hash(B.yx+(upper?1.:5.))-.5)*.11,0.)+vec3((noise(world_.xy*.9)-.5)*.03,(noise(world_.xy*.9+7.)-.5)*.03,0.)); vec3 l=normalize(vec3(-.12,.80,.62));
    float diff=max(0.,dot(nn,l))*1.18+.22; vec3 v=normalize(vec3(0.,.02,1.)), r=reflect(-l,nn); float sheen=pow(max(0.,dot(r,v)),18.)*.20+pow(max(0.,dot(r,v)),120.)*.30;
    vec2 lp=vec2(world_.x,-world_.y)/view-vec2(.36,.02)+nn.xy*vec2(1.6,2.1); float gloss=exp(-lp.x*lp.x*5.-lp.y*lp.y*9.)*(part>1.5?.4:1.); float y=(px.y/B.w); float bow=upper?mix(1.06,.94,y*2.):mix(1.05,.90,(y-.5)*2.);
    vec3 c=base*diff*L*wear*bow+vec3(1.,.93,.80)*(sheen*L*(ink>.5?.5:.32)+gloss*(style>.5&&style<1.5||style>3.5?.026:.040)*(ink>.5?.45:1.)*mix(.55,1.,big)*(1.+.8*grain));
    // Shadows: the hood over the upper card, the falling card over what lies behind it, the crease at the axle.
    c*=1.-.78*exp(-px.y/(B.w*.060+1.2))*(upper?1.:0.); c*=1.-.35*exp(-px.x/(B.z*.03+.6)); 
    if(part<.5&&t<8.) c*=mix(.30,1.,smoothstep(.0,1.35,a)); 
    if(part>.5&&part<1.5&&t<8.){ float reach=clamp((a-.5)/1.07,0.,1.)*1.05; float down=(y-.5)*2.; c*=1.-.72*(1.-smoothstep(reach-.32,reach+.02,down))*step(.01,reach); }
    c*=1.-.55*exp(-abs(px.y-B.w*.5)/(B.w*.010+.5))*(upper?.8:.35);
    float rim=smoothstep(1.6,.0,abs(d+1.2)); c+=rim*base*.35*L*(upper?.6:1.)*big;
    // Edges of the cards stacked behind.
    c*=1.-.25*big*step(B.w-3.2,px.y)*step(.5,fract(px.y*.7));
    c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.92)*.7); gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`,
}));
mesh.frustumCulled = false; mesh.renderOrder = 1;
/* The steel sheet the flaps are set into. */
const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...uniforms, wells: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } }, depthWrite: false,
  vertexShader: `out vec2 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=vec2(p.x,-p.y); gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: /* glsl */`${COMMON} in vec2 w; uniform vec4 wells[3]; void main(){ float L=lampAt(w), br=noise(vec2(w.x*.02,w.y*2.4))*.6+noise(vec2(w.x*.006,w.y*.9))*.4; vec3 c=vec3(.017,.0155,.0135)*(.72+.5*br)*L*1.5;
   for(int i=0;i<3;i++){ vec4 b=wells[i]; vec2 d=abs(w-(b.xy+b.zw*.5))-b.zw*.5; float s=length(max(d,0.))+min(max(d.x,d.y),0.); float in_=1.-smoothstep(-.5,.5,s); vec3 deep=vec3(.0035)*(1.-.0*s); c=mix(c,deep,in_); float lip=smoothstep(1.8,.4,abs(s-1.)); c+=lip*vec3(.16,.14,.11)*L*(w.y>b.y+b.w*.5?1.:.18); }
   gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }` }));
const scene = new THREE.Scene(); scene.add(back, mesh);
const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('#board'), antialias: true }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const FOV = 24, camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);

/* ---------- Where everything hangs ---------- */
let W = 0, H = 0, cols = 90, dist = 1; const wellsBox = (back.material as THREE.ShaderMaterial).uniforms.wells!.value as THREE.Vector4[];
function layout() {
  W = innerWidth; H = innerHeight; const phone = W < 700, m = phone ? 14 : 24, top = phone ? 40 : 46, gap = phone ? 3 : 5;
  const put = (f: Flap, x: number, y: number, w: number, h: number) => Object.assign(f, { x, y, w, h });
  const codeW = phone ? W - 2 * m : Math.min(W * 0.46, 660), codeH = phone ? 178 : Math.min(H * 0.375, 340), cw = (codeW - 2 * gap) / 3;
  code.forEach((f, i) => put(f, m + i * (cw + gap), top, cw, codeH)); wellsBox[0]!.set(m - 5, top - 5, codeW + 10, codeH + 10);
  const rx = phone ? m : m + codeW + 22, ry = phone ? top + codeH + 16 : top, rw = W - m - rx, rh = phone ? 172 : codeH, w = (rw - (COLS - 1) * 3) / COLS, h = (rh - 3 * gap) / 4;
  rows.forEach((r, j) => r.forEach((f, i) => put(f, rx + i * (w + 3), ry + j * (h + gap), w, h))); wellsBox[1]!.set(rx - 5, ry - 5, rw + 10, rh + 10);
  const fx = m, fy = (phone ? ry + rh : top + codeH) + (phone ? 16 : 22), fw = W - m - fx, fh = H - (phone ? 50 : 44) - fy;
  cols = Math.ceil(Math.sqrt(flights.length * fw / fh)); const lines = Math.ceil(flights.length / cols), sx = fw / cols, sy = fh / lines, g2 = phone ? 0.9 : 1.6;
  wall.forEach((f, i) => put(f, fx + (i % cols) * sx, fy + Math.floor(i / cols) * sy, sx - g2, sy - g2)); wellsBox[2]!.set(fx - 5, fy - 5, fw + 9, fh + 9);
  
  flaps.forEach((f, i) => boxes.setXYZW(i, f.x, f.y, f.w, f.h)); boxes.needsUpdate = true;
  dist = H / 2 / Math.tan(FOV * Math.PI / 360); camera.aspect = W / H; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W, H, false); uniforms.view.value.set(W, H);
  back.scale.set(W * 1.4, H * 1.4, 1); back.position.set(W / 2, -H / 2, -3);
}

/* ---------- What the board says ---------- */
let shownAt = 0; let result: Result = world.plain, home = world.at(EXAMPLE.code), from = EXAMPLE.start, until = EXAMPLE.end, front = -1, waveFrom = 0, counted = -1, pointed = -1;
/**
 * Like any departure board, it re-sorts when things change. Every delay chain becomes a column: the flight where it began on top,
 * the flights it made late below, longest chains first. All other flights fill the remaining flaps in their morning order.
 */
let deep = 0;
function sort() {
  const chains = new Map<number, number[]>(), at = new Map(morning.map((x, i) => [x.plane * 100 + x.flight, i]));
  result.outcomes.flat().filter(o => o.late >= LATE).sort((a, b) => a.off - b.off).forEach(o => { const k = o.plane * 100 + o.flight, l = chains.get(o.root) ?? chains.set(o.root, []).get(o.root)!; k === o.root ? l.unshift(at.get(k)!) : l.push(at.get(k)!); });
  const list = [...chains.values()].sort((a, b) => b.length - a.length), next = new Array<number>(morning.length).fill(-1), taken = new Set<number>(); let row = 0;
  for (let b = 0; b < list.length; b += cols) { const bank = list.slice(b, b + cols); bank.forEach((c, x) => c.forEach((f, y) => { const slot = (row + y) * cols + x; if (slot < next.length) { next[slot] = f; taken.add(f); } })); row += bank[0]!.length; }
  deep = row * cols; let k = 0; for (let i = 0; i < next.length; i++) if (next[i]! < 0) { while (taken.has(k)) k++; next[i] = k++; }
  flights.splice(0, flights.length, ...next.map(i => morning[i]!)); file();
}
const styleOf = (i: number) => { const x = flights[i]!, o = result.outcomes[x.plane]![x.flight]!; return o.late < LATE ? shade(i) : o.root === x.plane * 100 + x.flight ? R : K; };
const upper = (s: string) => s.toUpperCase().replace(/[^A-Z0-9 :+-]/g, ' ').replace(/ +/g, ' ');
const spell = (c: string, style: number) => code.forEach((f, i) => turn(f, face(c[i] ?? ' ', style)));
function headline() {
  write(rows[0]!, upper(airports[home]!.city), Y); write(rows[1]!, 'CLOSED', R); write(rows[3]!, 'FLIGHTS LATE', K); write(rows[2]!, `${clock(from)}-${clock(until)}`, Y);
}
function close(sweep: boolean) { result = world.close([{ airport: home, start: from, end: until }]); sort(); headline(); spell(airports[home]!.code, K); shownAt = t; counted = -1; waveFrom = 0; front = sweep ? waveFrom : flights.length; if (!sweep) wall.forEach((f, i) => turn(f, face(' ', styleOf(i)))); $('#say').textContent = `${airports[home]!.city} closed from ${clock(from)} to ${clock(until)}. ${result.late} flights leave late, ${result.knockOn} of them because their aircraft came in late.`; }
/** Point at a flap and the whole board speaks about that flight. Its aircraft's other flights turn white. */
function speak(i: number) {
  if (i === pointed) return; const old = pointed; pointed = i;
  if (old >= 0) day.planes[flights[old]!.plane]!.flights.forEach((_, j) => { const k = place.get(flights[old]!.plane * 100 + j)!; turn(wall[k]!, face(' ', styleOf(k))); });
  if (i < 0) { headline(); counted = -1; return; }
  const { plane, flight, f } = flights[i]!, o = result.outcomes[plane]![flight]!, style = styleOf(i);
  day.planes[plane]!.flights.forEach((_, j) => { const k = place.get(plane * 100 + j)!; turn(wall[k]!, face(' ', WHITE)); });
  spell(airports[f.from]!.code, style % 5 === 0 ? Y : style); write(rows[0]!, upper(`TO ${airports[f.to]!.city}`), Y); { const p = day.planes[plane]!, k = result.outcomes[plane]!.filter(x => x.late >= LATE).length; write(rows[1]!, upper(k ? `${p.tail} ${k} LATE` : p.tail), WHITE); }
  write(rows[2]!, o.late >= LATE ? `${clock(f.off)} ${clock(o.off)}` : clock(f.off), Y); write(rows[3]!, o.late >= LATE ? `+${o.late} MIN` : 'AS FLOWN', o.late >= LATE ? style : Y);
}
function worst() { let best = 0, m = 0; result.outcomes.forEach((l, i) => { const k = l.filter(o => o.late >= LATE).length; if (k > m) { m = k; best = i; } }); return place.get(best * 100 + result.outcomes[best]!.findIndex(o => o.late >= LATE))!; }

let t = 0, stage = 0; const aim = { x: 0, y: 0 }, lean = { x: -0.5, y: 0.2 };
onFrame((now, dt) => {
  t = now; uniforms.time.value = now;
  if (stage === 0) { // The board wakes: a diagonal of flaps runs across it.
    wall.forEach((f, i) => { const d = (i % cols) / cols * 0.75 + Math.floor(i / cols) / (flights.length / cols) * 0.5; if (t > 0.15 + d && f.next === face(' ', OFF) && !f.queue.length) turn(f, face(' ', shade(i))); });
    if (t > 0.35 && !code[0]!.queue.length && code[0]!.next === face(' ', OFF)) { spell('DAY', Y); write(rows[0]!, '16 DEC 2026', Y); write(rows[1]!, `${flights.length} FLIGHTS`, Y); write(rows[2]!, `${day.planes.length} AIRCRAFT`, Y); write(rows[3]!, 'AS FLOWN', Y); }
    if (t > 2.5) { stage = 1; close(true); }
  } else if (stage === 1) {
    if (t > 4 && front < flights.length) { const was = Math.floor(front); front = Math.min(flights.length, front + dt * (front < deep ? deep / 3.4 : 1300)); for (let i = was; i < Math.floor(front); i++) { const f = wall[i]!, s = styleOf(i); f.queue = [face(' ', K), face(' ', K + 5), face(' ', s)]; } }
    if (front >= flights.length && t > 9.8) { stage = 2; speak(worst()); }
  }
  if (stage >= 1 && pointed < 0 && t - shownAt > 1.35) {
    let c = 0; const end = Math.floor(front); for (let i = 0; i < end; i++) if (result.outcomes[flights[i]!.plane]![flights[i]!.flight]!.late >= LATE) c++;
    if (c !== counted && (counted < 0 || end >= flights.length || Math.floor(t * 8) !== Math.floor((t - dt) * 8))) { counted = c; const s = String(Math.min(999, c)).padStart(3); code.forEach((f, i) => { const to = face(s[i]!, K); if ((f.queue.at(-1) ?? f.next) !== to) f.queue = [to]; }); }
  }
  flaps.forEach((f, i) => {
    if (f.t < 9) { f.t += dt * f.speed; if (f.t >= (f.queue.length ? 1 : 1.7)) { f.now = f.next; f.t = 9; } }
    if (f.t >= 9 && f.queue.length) { f.now = f.next; f.next = f.queue.shift()!; f.t = f.now === f.next ? 9 : 0; }
    const p = f.t >= 9 ? 9 : f.t < 1 ? Math.pow(f.t, 1.7) : 1 - Math.abs(Math.sin((f.t - 1) * 9)) * 0.055 * Math.exp(-(f.t - 1) * 5);
    states.setXYZW(i, f.now, f.next, p, ((i * 7919) % 97) / 97);
  }); states.needsUpdate = true;
  lean.x += (aim.x - lean.x) * Math.min(1, dt * 3); lean.y += (aim.y - lean.y) * Math.min(1, dt * 3);
  camera.position.set(W / 2 + lean.x * W * 0.085, -H / 2 + lean.y * H * 0.07, dist); camera.lookAt(W / 2, -H / 2, 0); renderer.render(scene, camera);
});

/** After a change by hand every flap turns, in a quick ripple from the letters down. */
function flick() { wall.forEach((f, i) => { const to = f.queue.at(-1) ?? f.next; f.queue = [face(' ', K), to]; f.t = 9; f.speed = 7 - 3.2 * Math.floor(i / cols) / (flights.length / cols); }); }
/* ---------- Hands ---------- */
const canvas = $<HTMLCanvasElement>('#board'); const hit = (e: PointerEvent, list: Flap[]) => list.findIndex(f => e.clientX >= f.x && e.clientX < f.x + f.w + 3 && e.clientY >= f.y && e.clientY < f.y + f.h + 3);
canvas.addEventListener('pointermove', e => { aim.x = e.clientX / W - 0.5; aim.y = 0.5 - e.clientY / H; if (stage < 2) return; const i = hit(e, wall); if (i >= 0) speak(i); else if (pointed >= 0) speak(-1); });
const next = (d: number) => { home = busy[(busy.indexOf(home) + d + busy.length) % busy.length]!; pointed = -1; stage = 2; close(false); flick(); };
canvas.addEventListener('pointerdown', e => {
  const c = hit(e, code); if (c >= 0) { next(e.clientY < code[c]!.y + code[c]!.h / 2 ? -1 : 1); return; }
  const k = hit(e, rows[2]!); if (k >= 0) { const f = rows[2]![k]!, d = e.clientY < f.y + f.h / 2 ? 30 : -30; pointed = -1; if (k < 5) from = clamp(from + d, 0, until - 30); else if (k > 5) until = clamp(until + d, from + 30, 1440); stage = 2; close(false); }
});
addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next(1); if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next(-1); });
addEventListener('resize', () => { layout(); if (stage) { sort(); wall.forEach((f, i) => { f.queue = []; f.now = f.next = face(' ', styleOf(i)); f.t = 9; }); front = flights.length; } }); layout();
if (still) { stage = 2; close(false); flaps.forEach(f => { const to = f.queue.at(-1) ?? f.next; f.now = f.next = to; f.queue = []; f.t = 9; }); }
start();
