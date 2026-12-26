import '@fontsource-variable/ysabeau';
import { clock, EXAMPLE, LATE, load, n, type World } from '../shared/day.ts';
import { clamp, ease, mix, onFrame, start, still } from '../shared/clock.ts';
import type { Closure, Result } from '../../src/engine.ts';

const SPAN = 1590, canvas = document.querySelector<HTMLCanvasElement>('#cloth')!, gl = canvas.getContext('webgl2', { antialias: true, alpha: false })!;
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const world = await load(); await document.fonts.load('300 40px "Ysabeau Variable"');
const { day, airports } = world;

/* ---------- The loom: every airport is a band of the cloth, as deep as the number of aircraft that ever stood there at once. ---------- */
interface Stay { airport: number; from: number; to: number; lane: number }
const stays: Stay[][] = day.planes.map(p => [
  { airport: p.flights[0]!.from, from: -30, to: p.flights[0]!.off, lane: 0 },
  ...p.flights.map((f, i) => ({ airport: f.to, from: f.on, to: p.flights[i + 1]?.off ?? SPAN, lane: 0 })),
]);
const byAirport = airports.map(() => [] as Stay[]);
stays.flat().forEach(s => byAirport[s.airport]!.push(s));
const depth = byAirport.map(list => {
  const ends: number[] = [];
  for (const s of list.sort((a, b) => a.from - b.from)) { let l = ends.findIndex(e => e <= s.from); if (l < 0) l = ends.length; ends[l] = s.to; s.lane = l; }
  return ends.length;
});
const used = airports.map((_, i) => i).filter(i => depth[i]);
const group = (i: number) => airports[i]!.country === 'IN' ? 1 : airports[i]!.lon < 72 ? 0 : 2;
used.sort((a, b) => group(a) - group(b) || airports[b]!.lat - airports[a]!.lat);
const top = new Float32Array(airports.length); let H = 0;
used.forEach((a, k) => { if (k && group(a) !== group(used[k - 1]!)) H += 26; top[a] = H; H += depth[a]! + 2.6 + Math.min(16, depth[a]! * 0.2); });
const middle = (a: number) => top[a]! + depth[a]! / 2;
const laneY = (s: Stay) => top[s.airport]! + (s.lane % 2 ? depth[s.airport]! - (s.lane + 1) / 2 : s.lane / 2);

/* ---------- Threads as points: plain place, changed place, and what happened to that stretch. ---------- */
const FLIGHT = 30, STEP = 9, STRIDE = 8;
const buffer = gl.createBuffer()!; let points = 0, data = new Float32Array(0);
const owner: { plane: number; start: number; end: number }[] = [];
const hash = (x: number) => { const s = Math.sin(x * 127.1) * 43758.5; return s - Math.floor(s); };
const ink: Record<string, number> = { IGO: 0, AIC: 1, AXB: 2, AKJ: 3 };
function weave(result: Result) {
  const out: number[] = []; owner.length = 0;
  day.planes.forEach((p, i) => {
    const begin = out.length / STRIDE, dye = ink[p.airline] ?? 1, twist = hash(i);
    const put = (x0: number, y0: number, x1: number, y1: number, kind: number, a: number) => out.push(x0, y0, x1, y1, kind, a, dye, twist);
    stays[i]!.forEach((s, j) => {
      const o = result.outcomes[i]!, before = o[j - 1], after = o[j], f0 = p.flights[j - 1], f1 = p.flights[j];
      const y = laneY(s), a0 = s.from, b0 = s.to, a1 = before ? before.off + f0!.on - f0!.off : a0, b1 = Math.max(a1, after ? after.off : b0);
      const wait = after && after.late >= LATE ? after.root === i * 100 + j ? 1 : 2 : 0, steps = Math.max(2, Math.ceil((Math.max(b0, b1) - a0) / STEP));
      const edge = j === 0 || j === stays[i]!.length - 1;
      for (let k = 0; k <= steps; k++) { const x1 = mix(a1, b1, k / steps); put(mix(a0, b0, k / steps), y, x1, y, x1 >= Math.max(b0, a1) - STEP / 2 ? wait : 0, edge ? 0.6 : 0.8); } // Red only from the minute it should have left.
      if (!f1) return;
      const next = stays[i]![j + 1]!, y2 = laneY(next), y1 = f1.from === s.airport ? y : middle(f1.from), late = after!.late >= LATE ? after!.root === i * 100 + j ? 1 : 2 : 0;
      for (let k = 1; k < FLIGHT; k++) { const u = k / FLIGHT, e = u * u * u * (u * (6 * u - 15) + 10); put(mix(f1.off, f1.on, u), mix(y1, y2, e), after!.off + (f1.on - f1.off) * u, mix(y1, y2, e), late, 1); }
    });
    owner.push({ plane: i, start: begin, end: out.length / STRIDE });
    const last = out.slice(-STRIDE); out.push(...last.slice(0, 4), -1, ...last.slice(5)); // A break between threads.
  });
  /* Cut ends: where a flight would have crossed the closed hours, a loose end hangs into the hole. */
  for (const c of closures) {
    day.planes.forEach((p, i) => p.flights.forEach((f, j) => {
      if (result.outcomes[i]![j]!.why !== 'closed') return;
      const leaving = f.from === c.airport, x = leaving ? f.off : f.to === c.airport ? f.on : -1;
      if (x < c.start || x >= c.end) return;
      const r = hash(i * 7 + j), up = r > 0.5 ? -1 : 1, y = middle(c.airport) + up * depth[c.airport]! / 2 * 0.9, len = 9 + 26 * hash(i + j * 3), curl = (hash(i * 3 + j) - 0.5) * 30;
      for (let k = 0; k <= 9; k++) { const u = k / 9; const X = x + curl * u * u + Math.sin(u * 5 + r * 9) * 4 * u; put9(out, X, y, -up * len * u, r); }
      out.push(...out.slice(-STRIDE, -STRIDE + 4), -1, ...out.slice(-STRIDE + 5));
    }));
  }
  data = new Float32Array(out); points = out.length / STRIDE;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
}
// Loose ends carry kind 3 and their hanging length in the changed y, so the shader can hang them from the lip of the tear.
const put9 = (out: number[], x: number, y: number, hang: number, r: number) => out.push(x, y, x, hang, 3, 1, 0, r);

/* ---------- Shader ---------- */
const V = `#version 300 es
precision highp float;
layout(location=0) in vec4 p0; layout(location=1) in vec4 p1; layout(location=2) in vec4 p2; layout(location=3) in vec4 p3;
layout(location=4) in vec4 a1; layout(location=5) in vec4 a2;
uniform vec2 size; uniform vec4 view; uniform float flip, front, width, dim, hot, dpr, time;
uniform vec4 tear[5]; uniform float gape[5]; uniform int tears; uniform int pass; uniform float solo;
out float X; out vec2 uv; out vec4 col; out float len; flat out float tw;
float spring(float t){ return t<=0.?0.:1.-exp(-5.*t)*cos(9.*t); }
float lip(vec4 c,float x){ float u=clamp((x-c.x+16.)/(c.y-c.x+32.),0.,1.); return pow(sin(3.14159*u),.62); }
vec2 place(vec4 p, float kind){
  float when=min(p.x,p.z), k=spring((front-when)/150.);
  vec2 q=vec2(mix(p.x,p.z,k), kind==3.?p.y:p.y);
  // The front tugs everything it passes, then lets go.
  float d=(front-q.x)/46.; q.y+=sin(d*2.2)*exp(-d*d*.5)*3.2*step(.5,hot);
  for(int i=0;i<tears;i++){ float h=lip(tear[i],q.x)*gape[i], dy=q.y-tear[i].z, R=tear[i].w;
    q.y+=(dy>=0.?1.:-1.)*h*exp(-max(0.,abs(dy)-R)/90.); 
    if(kind==3.) q.y+=p.w*clamp(gape[i]/20.,0.,1.); }
  return q; }
vec2 screen(vec2 q){ vec2 s=(q-view.xy)*view.zw; return flip>.5?s.yx:s; }
void main(){
  float kind=a1.x;
  if(kind<0.||a2.x<0.){ gl_Position=vec4(2.); return; }
  kind = a2.x;
  vec2 A=screen(place(p1,kind)),B=screen(place(p2,kind)),Z=screen(place(p0,kind)),C=screen(place(p3,kind));
  vec2 c[4]=vec2[4](vec2(0,-1),vec2(0,1),vec2(1,-1),vec2(1,1)); vec2 q=c[gl_VertexID];
  vec2 d=B-A; float L=max(length(d),1e-4); d/=L;
  vec2 pd=A-Z; pd=length(pd)<1e-3||a1.x<0.?d:normalize(pd); vec2 nd=C-B; nd=length(nd)<1e-3?d:normalize(nd);
  vec2 t=normalize(q.x<.5?d+pd+1e-5:d+nd+1e-5), nrm=vec2(-t.y,t.x); float miter=1./max(.5,dot(nrm,vec2(-d.y,d.x)));
  float passed=smoothstep(0.,60.,front-min(p1.x,p1.z));
  float isLate=(kind==1.||kind==2.)?passed:0.;
  float w=width*mix(1.,kind==1.?1.6:1.4,isLate); if(kind==3.) w=width*1.25;
  vec2 P=(q.x<.5?A:B)+nrm*q.y*(w*.5+.7)*miter;
  vec3 dye = a1.z<.5?vec3(.16,.15,.52):a1.z<1.5?vec3(.0,.46,.50):a1.z<2.5?vec3(.80,.17,.50):vec3(.95,.55,.08);
  float a=a1.y; a*=mix(1., dim, smoothstep(0.,200.,front-min(p1.x,p1.z)));
  vec3 late=kind==1.?vec3(.43,.0,.10):vec3(.83,.04,.09);
  dye=mix(dye,late,isLate); a=mix(a,1.,isLate);
  if(pass==0&&(isLate>=.5||kind==3.)||pass==1&&(isLate<.5&&kind!=3.)){ gl_Position=vec4(2.); return; }
  if(pass==1&&kind!=3.) a*=mix(1.,.42,solo);
  if(pass==2){ w=width*mix(1.8,2.5,isLate); a=1.; if(isLate<.5) dye=vec3(.115,.10,.40); P=(q.x<.5?A:B)+nrm*q.y*(w*.5+.7)*miter; }
  if(pass==0) a*=mix(1.,.55,solo);
  X=mix(place(p1,kind).x,place(p2,kind).x,q.x);
  if(kind==3.){ dye=vec3(.95,.62,.56); a=clamp(gape[0]/12.,0.,1.); }
  // Threads thinner than a pixel become paler instead of flickering.
  float real=min(w,1.); a*=real; w=max(w,1.);
  col=vec4(dye,a); uv=vec2(q.y*(w*.5+.7),w*.5); len=(q.x<.5?0.:L)+p1.x*view.z; tw=a1.w;
  gl_Position=vec4(P/size*2.-1.,isLate>0.?-.1:0.,1.)*vec4(1,-1,1,1);
}`;
const F = `#version 300 es
precision highp float; precision highp int; in vec2 uv; in vec4 col; in float len; flat in float tw; in float X; out vec4 o; uniform int pass; uniform float edge;
void main(){ float e=1.-smoothstep(uv.y-.55,uv.y+.55,abs(uv.x)); if(e<.01) discard;
  // Seen close, a thread is twisted yarn and round.
  float big=smoothstep(1.6,3.4,uv.y); float r=clamp(uv.x/uv.y,-1.,1.);
  float ply=.5+.5*sin((len+uv.x*1.6)*(3.6/max(uv.y,1.))+tw*20.);
  vec3 c=col.rgb*mix(1.,(.50+.75*sqrt(1.-r*r*.9))*(.62+.62*ply),big)+big*.13*ply*(1.-r*r);
  float A=col.a*e*smoothstep(-6.,22.,X)*(1.-smoothstep(1500.,1575.,X)); o=vec4(pass==0?mix(vec3(.957,.788,.741),c,A):c,A); }`;
const program = (() => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)!); gl.attachShader(p, h); } gl.linkProgram(p); return p; })();
gl.useProgram(program);
const U = (name: string) => gl.getUniformLocation(program, name);
const u = Object.fromEntries(['size', 'view', 'flip', 'front', 'width', 'dim', 'hot', 'tears', 'time'].map(k => [k, U(k)]));

/* The dark behind the cloth. */
const holeP = (() => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, `#version 300 es
precision highp float; uniform vec2 size; uniform vec4 view,c; uniform float flip,g; out float e;
void main(){ int s=gl_VertexID/2; float x=mix(c.x-16.,c.y+16.,float(s)/60.), k=float(gl_VertexID%2)*2.-1.; float u=float(s)/60.;
 float h=pow(max(0.,sin(3.14159*u)),.62)*g; vec2 q=vec2(x,c.z+k*(h+c.w*.0)); vec2 S=(q-view.xy)*view.zw; if(flip>.5)S=S.yx; e=k; gl_Position=vec4(S/size*2.-1.,0,1)*vec4(1,-1,1,1);} `], [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in float e; out vec4 o; void main(){ o=vec4(mix(vec3(.10,.055,.20),vec3(.05,.02,.11),smoothstep(.3,1.,abs(e))),1.);} `]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)!); gl.attachShader(p, h); } gl.linkProgram(p); return p; })();

/* ---------- State ---------- */
let closures: Closure[] = [], result = world.plain, front = -200, gape = 0, playing = false, W = 0, HH = 0, flip = false, dpr = 1;
const base = { x: 0, y: 0, sx: 1, sy: 1 }, view = { ...base };
function layout() {
  dpr = Math.min(2, devicePixelRatio); W = innerWidth; HH = innerHeight; flip = W < 700; canvas.width = W * dpr; canvas.height = HH * dpr;
  const m = flip ? { a0: 90, a1: HH - 136, b0: 12, b1: W - 46 } : { a0: 118, a1: W - 26, b0: 84, b1: HH - 146 };
  base.sx = (m.a1 - m.a0) / SPAN; base.sy = (m.b1 - m.b0) / H; base.x = -m.a0 / base.sx; base.y = -m.b0 / base.sy;
  Object.assign(view, base); label();
}
const toScreen = (x: number, y: number) => { const a = (x - view.x) * view.sx, b = (y - view.y) * view.sy; return flip ? [b, a] : [a, b]; };
function change(next: Closure[]) { closures = next; result = next.length ? world.close(next) : world.plain; times = lateTimes(); weave(result); tell(); label(); }
const names = (c: Closure) => airports[c.airport]!.city;
const lateTimes = () => result.outcomes.flat().filter(o => o.late >= LATE).map(o => o.off).sort((a, b) => a - b);
let times: number[] = [], said = '', shown = -1;
/** The count climbs as the delay moves through the day, so the number and the picture always agree. */
function tell() {
  const c = closures.at(-1), closed = !!c && front >= c.start, done = front > SPAN, k = closed ? times.filter(t => t <= front).length : -1;
  const key = `${c?.airport}.${c?.start}.${c?.end}.${closed}.${done}.${chosen}`;
  if (key !== said) {
    said = key; shown = -1;
    $('#caption').innerHTML = `Wednesday 16 December 2026<br>${n(world.flights)} flights by ${n(day.planes.length)} aircraft`;
    $('#tale').innerHTML = closed ? `${names(c)} closes. <strong><span id="count"></span> flights</strong> leave late.` : 'One day of flying, in one cloth.';
    if (chosen < 0) $('#hint').textContent = !c ? 'Each thread is an aircraft. Pull across any airport to close it for those hours.' : done ? (result.late ? `${n(result.direct)} were held directly. The other ${n(result.knockOn)} left late because their aircraft was still stuck on an earlier flight.` : 'The gaps between flights absorb it.') : `Closed from ${clock(c.start)} to ${clock(c.end)}.`;
  }
  if (closed && k !== shown) { shown = k; $('#count').textContent = n(k); fit(); }
  if (!closed && shown !== -2) { shown = -2; fit(); }
}
function fit() { const el = $('#tale'), room = flip ? W - 32 : W - 28 - 330; el.style.fontSize = ''; el.style.whiteSpace = flip ? 'normal' : 'nowrap'; if (!flip && el.scrollWidth > room) el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * room / el.scrollWidth}px`; }
function label() {
  const spans: string[] = [];
  const put = (cls: string, x: number, y: number, text: string) => { const [a, b] = toScreen(x, y); spans.push(`<span class="${cls}" style="left:${a!.toFixed(1)}px;top:${b!.toFixed(1)}px">${text}</span>`); };
  if (!flip) {
    let last = -99;
    const order = used.filter(a => group(a) === 1).map(a => ({ a, y: middle(a) * view.sy })), taken: number[] = [];
    for (const { a, y } of [...order].sort((p, q) => depth[q.a]! - depth[p.a]!)) if (!taken.some(t => Math.abs(t - y) < 11.5)) { taken.push(y); const [, sy] = toScreen(0, middle(a)); spans.push(`<span class="city${depth[a]! > 24 ? ' big' : ''}" style="right:${W - 108}px;top:${sy}px">${airports[a]!.city}</span>`); }
    void last;
    for (const [g, text] of [[0, 'Gulf and west'], [2, 'Neighbours and east']] as const) { const list = used.filter(a => group(a) === g); if (list.length) { const [, sy] = toScreen(0, (top[list[0]!]! + top[list.at(-1)!]!) / 2); spans.push(`<span class="city abroad" style="right:${W - 108}px;top:${sy}px">${text}</span>`); } }
    for (let h = 0; h <= 1560; h += 120) { const [x] = toScreen(h, 0); spans.push(`<span class="hour" style="left:${x}px;top:64px">${clock(h)}</span>`); }
  } else {
    for (let h = 0; h <= 1560; h += 240) { const [, y] = toScreen(h, 0); spans.push(`<span class="city" style="left:${W - 38}px;top:${y}px">${clock(h)}</span>`); }
    for (const a of [...used].sort((p, q) => depth[q]! - depth[p]!).slice(0, 5)) { const [x] = toScreen(0, middle(a)); spans.push(`<span class="hour" style="left:${x}px;top:70px">${airports[a]!.code}</span>`); }
  }
  void put;
  $('#type').innerHTML = spans.join('') + '<span class="void" id="void"></span><span class="city here" id="here" hidden></span>';
}

/* ---------- One thread: every stop its aircraft made. ---------- */
let chosen = -1, solo = 0;
function longest() { let best = -1, m = 0; result.outcomes.forEach((o, i) => { const k = o.filter(x => x.late >= LATE).length; if (k > m) { m = k; best = i; } }); return best; }
function choose(plane: number) {
  if (plane === chosen) return; chosen = plane;
  said = ''; if (plane < 0) { $('#stops').innerHTML = ''; tell(); return; }
  const p = day.planes[plane]!, o = result.outcomes[plane]!;
  $('#stops').innerHTML = p.flights.map((f, j) => { const [x, y] = toScreen(o[j]!.off, laneY(stays[plane]![j]!)); return `<span class="${o[j]!.late >= LATE ? 'late' : ''}" style="left:${x}px;top:${y}px">${flip ? airports[f.from]!.code : airports[f.from]!.city} <i>${clock(o[j]!.off)}</i></span>`; }).join('');
  const late = o.filter(x => x.late >= LATE).length;
  $('#hint').innerHTML = `<b>${p.tail}</b>, ${world.airlines[p.airline]}. ${p.flights.length} flights${late ? `, ${late} of them late. The first left ${o.find(x => x.late >= LATE)!.late} minutes behind.` : ', all as flown.'}`;
}
function nearest(px: number, py: number) {
  const [a, b] = flip ? [py, px] : [px, py], t = a / view.sx + view.x, y = b / view.sy + view.y; let best = -1, d = 14 / view.sy;
  day.planes.forEach((p, i) => { const o = result.outcomes[i]!; for (let j = 0; j < p.flights.length; j++) { const f = p.flights[j]!, u = (t - o[j]!.off) / (f.on - f.off); if (u < 0 || u > 1) continue; const e = ease(u), q = Math.abs(mix(laneY(stays[i]![j]!), laneY(stays[i]![j + 1]!), e) - y) - (o[j]!.late >= LATE ? 4 / view.sy : 0); if (q < d) { d = q; best = i; } } });
  return best;
}
const point = (first: number) => { for (let k = 0; k < 6; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, STRIDE * 4, first * STRIDE * 4 + (k < 4 ? k * STRIDE * 4 : (k - 3) * STRIDE * 4 + 16)); } };

/* ---------- Drawing ---------- */
function draw(time: number) {
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.957, 0.788, 0.741, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const tears = closures.map(c => [c.start, c.end, middle(c.airport), depth[c.airport]! / 2]), g = gape / base.sy;
  gl.useProgram(holeP); gl.disable(gl.BLEND);
  if (g > 0.2) for (const t of tears) { gl.uniform2f(gl.getUniformLocation(holeP, 'size'), W, HH); gl.uniform4f(gl.getUniformLocation(holeP, 'view'), view.x, view.y, view.sx, view.sy); gl.uniform4f(gl.getUniformLocation(holeP, 'c'), t[0]!, t[1]!, t[2]!, t[3]!); gl.uniform1f(gl.getUniformLocation(holeP, 'flip'), +flip); gl.uniform1f(gl.getUniformLocation(holeP, 'g'), g); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 122); }
  gl.useProgram(program); gl.enable(gl.BLEND);
  gl.uniform2f(u.size!, W, HH); gl.uniform4f(u.view!, view.x, view.y, view.sx, view.sy); gl.uniform1f(u.flip!, +flip); gl.uniform1f(u.front!, front); gl.uniform1f(u.time!, time);
  gl.uniform1f(u.width!, Math.max(flip ? 0.75 : 1.2, view.sy * 0.78)); gl.uniform1f(u.dim!, closures.length ? 0.34 : 1); gl.uniform1f(u.hot!, playing ? 1 : 0); gl.uniform1i(u.tears!, tears.length);
  if (tears.length) { gl.uniform4fv(U('tear'), tears.flat()); gl.uniform1fv(U('gape'), tears.map(() => g)); }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  point(0);
  const every = Math.max(0, points - 3); solo += ((chosen >= 0 ? 1 : 0) - solo) * 0.12; gl.uniform1f(U('solo'), solo);
  gl.uniform1i(U('pass'), 0); gl.blendEquation(gl.MIN); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, every); gl.blendEquation(gl.FUNC_ADD); // The darker ink wins where threads cross, so the cloth keeps its colours.
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(U('pass'), 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, every);
  if (chosen >= 0) { const { start: s, end } = owner[chosen]!; point(s); gl.uniform1i(U('pass'), 2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, end - s - 2); point(0); }
  const v = document.getElementById('void'), c = closures.at(-1);
  if (v) { v.style.opacity = String(clamp((gape - 14) / 10)); if (c) { const [x, y] = toScreen((c.start + c.end) / 2, middle(c.airport)); v.style.left = `${x}px`; v.style.top = `${y}px`; v.innerHTML = `${names(c)} closed<br>${clock(c.start)} to ${clock(c.end)}`; } }
}

/* ---------- The opening: from one thread to the whole cloth, then the tear. ---------- */
let t0 = 0, intro = !still;
onFrame((now, dt) => {
  if (intro) {
    const t = now - t0, k = ease(t / 2.6), zoom = Math.exp(mix(Math.log(26), 0, k)), cx = 200, cy = middle(world.at('DEL')) - 10;
    const sx = base.sx * Math.pow(zoom, 0.72), sy = base.sy * zoom, [mx, my] = flip ? [HH * 0.45, W * 0.5] : [W * 0.5, HH * 0.45];
    const fx = mix(cx, base.x + mx / base.sx, k), fy = mix(cy, base.y + my / base.sy, k);
    view.sx = sx; view.sy = sy; view.x = fx - mx / sx; view.y = fy - my / sy;
    for (const q of ['#type', '#tale', '#hint', 'header']) $(q).style.opacity = String(clamp((t - 2) / 0.6));
    if (t > 3.4 && !closures.length) { change([{ airport: world.at(EXAMPLE.code), start: EXAMPLE.start, end: EXAMPLE.end }]); front = 40; playing = true; }
    if (t > 3.5 && k >= 1) intro = false;
  }
  if (playing) { const was = front; front += dt * (front < 280 ? 190 : 330); void was; tell(); if (front > SPAN + 120) { playing = false; front = 5000; tell(); if (result.late) choose(longest()); } }
  const c = closures[0], want = c && front > c.start ? (flip ? 38 : 42) : 0; gape += (want - gape) * Math.min(1, dt * 5);
  draw(now);
});
addEventListener('resize', layout);
if (still) { closures = [{ airport: world.at('DEL'), start: 90, end: 270 }]; result = world.close(closures); front = 5000; gape = 38; }
times = lateTimes(); weave(result); layout(); if (still) gape = flip ? 38 : 42; tell(); if (still) choose(longest());

/* ---------- Pull across an airport to tear it, pull an end to widen it, press the hole to mend it. ---------- */
let from: { x: number; a: number; moved: boolean; inside: boolean } | null = null;
const spot = (e: PointerEvent) => { const [px, py] = flip ? [e.clientY, e.clientX] : [e.clientX, e.clientY]; return [px / view.sx + view.x, py / view.sy + view.y] as const; };
const under = (e: PointerEvent) => { const [x, y] = spot(e); let best = used[0]!, d = 1e9; for (const a of used) { const q = Math.max(0, Math.abs(y - middle(a)) - depth[a]! / 2); if (group(a) === 1 && q < d) { d = q; best = a; } } return { x: clamp(Math.round(x / 15) * 15, 0, 1440), a: best, d: d * view.sy }; };
/** Which part of the present tear is under the pointer: an end, the hole, or nothing. */
function grip(e: PointerEvent) { const c = closures[0]; if (!c) return null; const [x, y] = spot(e), dy = Math.abs(y - middle(c.airport)) * view.sy; if (dy > gape + 6) return null; for (const end of ['start', 'end'] as const) if (Math.abs(x - c[end]) * view.sx < 16) return end; return x > c.start && x < c.end && dy < gape * 0.8 ? 'hole' : null; }
const settle = () => { intro = false; Object.assign(view, base); label(); for (const q of ['#type', '#tale', '#hint', 'header']) $(q).style.opacity = '1'; };
function tear(airport: number, s: number, e: number) { change([{ airport, start: s, end: e }]); front = e + 50; tell(); }
const run = () => { if (still) { front = 5000; tell(); if (result.late) choose(longest()); } else playing = true; };
const mend = () => { choose(-1); front = -200; playing = false; change([]); };
canvas.addEventListener('pointerdown', e => {
  settle(); const g = grip(e), u = under(e), c = closures[0]; canvas.setPointerCapture(e.pointerId); $('#here').hidden = true;
  if (g === 'hole') { from = { ...u, moved: false, inside: true }; return; }
  playing = false; choose(-1); from = g && c ? { x: g === 'start' ? c.end : c.start, a: c.airport, moved: false, inside: false } : { ...u, moved: false, inside: false };
});
canvas.addEventListener('pointermove', e => {
  if (!from) {
    if (intro) return; const g = grip(e), u = under(e), here = $('#here'); canvas.style.cursor = g === 'hole' ? 'pointer' : g ? (flip ? 'ns-resize' : 'ew-resize') : 'crosshair';
    if (!flip && e.pointerType === 'mouse') { here.hidden = u.d > 14; here.textContent = airports[u.a]!.city; here.style.right = `${W - 108}px`; here.style.top = `${toScreen(0, middle(u.a))[1]}px`; }
    if (!playing && !g) { const i = nearest(e.clientX, e.clientY); if (i >= 0) choose(i); } return;
  }
  const b = under(e), s = Math.min(from.x, b.x), t = Math.max(from.x, b.x); if (t - s < 30 || from.inside) return;
  const c = closures[0]; from.moved = true; if (!c || c.airport !== from.a || c.start !== s || c.end !== t) tear(from.a, s, t);
});
canvas.addEventListener('pointerup', () => { if (from?.inside) mend(); else if (from?.moved) run(); else if (closures.length && front < 5000) run(); from = null; });
canvas.addEventListener('pointerleave', () => { $('#here').hidden = true; });
/* The same with keys: up and down choose the airport, left and right move the hours, with Shift they widen them, Escape mends. */
const rowsDown = used.filter(a => group(a) === 1);
canvas.addEventListener('keydown', e => {
  const c = closures[0] ?? { airport: world.at(EXAMPLE.code), start: EXAMPLE.start, end: EXAMPLE.end }, i = rowsDown.indexOf(c.airport), h = e.key === 'ArrowRight' ? 30 : e.key === 'ArrowLeft' ? -30 : 0, v = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
  if (e.key === 'Escape') { settle(); mend(); return; } if (!h && !v) return; e.preventDefault(); settle(); choose(-1);
  const start_ = e.shiftKey ? c.start : clamp(c.start + h, 0, 1410), end = clamp(c.end + h, start_ + 30, 1440); tear(rowsDown[(i + v + rowsDown.length) % rowsDown.length]!, start_, end); run();
});
start();
