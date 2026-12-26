import { MAP } from './story.ts';
import { KX, LAT0, LON0, PEAK } from './camera.ts';

const W = (MAP.east - MAP.west) * KX, H = MAP.north - MAP.south;
const HEAD = /* glsl */`precision highp float;
const vec2 SIZE=vec2(${W.toFixed(4)},${H.toFixed(4)});
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }`;

/** Real sunlight for the middle of December: x is east, y is up, z is south. */
const SUN = /* glsl */`uniform float minute;
vec3 sunAt(float lon,float lat){ float h=radians(((minute+240.)/60.-5.5+.075-12.)*15.+lon), p=radians(lat);
  return normalize(vec3(-.9185*sin(h), -.3954*sin(p)+cos(p)*.9185*cos(h), .3954*cos(p)+sin(p)*.9185*cos(h))); }
vec3 sunColour(float s){ float m=1./(max(s,0.)+.055); return 3.3*exp(-vec3(.045,.135,.36)*m*.62)*smoothstep(-.035,.09,s)*mix(1.,.80,smoothstep(.25,.7,s)); }
vec3 skyColour(float s){ return mix(vec3(.010,.017,.038),vec3(.085,.128,.20),smoothstep(-.2,.35,s))+vec3(.10,.050,.045)*exp(-pow((s-.02)/.13,2.)); }
// The air at the rim of the world: deep at night, burning towards a low sun, slate and a little warm by day.
vec3 airColour(vec3 v,float s){ vec3 S=sunAt(82.,24.); float low=exp(-pow((s-.01)/.17,2.)), to=max(0.,dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(S.x,0.,S.z))));
  vec3 day=vec3(.150,.188,.212)*smoothstep(-.08,.35,s), dusk=mix(vec3(.31,.18,.235),vec3(1.30,.52,.17),pow(to,1.5))*low*.85*(1.-smoothstep(.06,.30,S.y));
  vec3 a=vec3(.011,.017,.036)+day*(1.-low*.5)+dusk; vec3 deep=vec3(.006,.011,.021)+vec3(.010,.034,.052)*smoothstep(-.08,.35,s)+dusk*.10;
  // Below the horizon the open sea goes on, so the relief has no edge to fall off.
  return mix(a,deep,smoothstep(.10,.46,-v.y)); }`;
const FLAT = 'out vec2 G; void main(){ G=uv; gl_Position=vec4(position.xy,0.,1.); }';

/** Once, at the start: the slope and the hollows of the land. */
export const SHAPE = { vertexShader: FLAT, fragmentShader: /* glsl */`${HEAD} in vec2 G; uniform sampler2D heights; uniform vec2 texel;
void main(){ vec2 e=vec2(texel.x,0.),f=vec2(0.,texel.y); float h=texture(heights,G).x;
  vec3 n=normalize(vec3(-(texture(heights,G+e).x-texture(heights,G-e).x)/(2.*SIZE.x*texel.x),1.,-(texture(heights,G+f).x-texture(heights,G-f).x)/(2.*SIZE.y*texel.y)));
  float o=0.; for(int r=1;r<=3;r++){ float k=float(r*r)*2.+1.; o+=texture(heights,G+e*k).x+texture(heights,G-e*k).x+texture(heights,G+f*k).x+texture(heights,G-f*k).x-4.*h; }
  gl_FragColor=vec4(n.xz*.5+.5,clamp(1.-.30*o,.25,1.25)/1.25,1.); }` };

/** Every few frames: where the mountains stand in the way of the sun. */
export const SHADE = { vertexShader: FLAT, fragmentShader: /* glsl */`${HEAD} in vec2 G; uniform sampler2D heights; ${SUN}
void main(){ vec3 s=sunAt(${MAP.west}.+G.x*${MAP.east - MAP.west}.,${MAP.north}.-G.y*${H}.); if(s.y<-.06){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
  float l=length(s.xz), slope=max(s.y,0.)/l*1.15+.012, k=1., t=.03, y=texture(heights,G).x+.006; vec2 d=s.xz/l;
  for(int i=0;i<STEPS;i++){ float ray=y+slope*t, h=texture(heights,G+d*t/SIZE).x; k=min(k,1.+(ray-h)*(9./(t*1.6+.12))); if(k<0.||ray>${PEAK + 0.01}) break; t+=(.022+t*.085)*GROW; }
  gl_FragColor=vec4(smoothstep(0.,1.,clamp(k,0.,1.)),0.,0.,1.); }` };

export const LAND = { vertexShader: 'uniform sampler2D heights; out vec3 P; out vec2 G; void main(){ G=vec2(uv.x,1.-uv.y); vec3 p=position; p.y=texture(heights,G).x; P=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
  fragmentShader: /* glsl */`${HEAD} in vec3 P; in vec2 G; uniform sampler2D heights,albedo,lights,shape,shade; uniform vec3 eye; uniform vec4 shut[5]; uniform float hush; ${SUN}
void main(){
  vec2 hl=texture(heights,G).xy; float land=smoothstep(.35,.65,hl.y); vec3 sh=texture(shape,G).xyz; vec2 nx=sh.xy*2.-1.; vec3 N=vec3(nx.x,sqrt(max(.02,1.-dot(nx,nx))),nx.y), V=normalize(eye-P);
  float lon=${MAP.west}.+G.x*${MAP.east - MAP.west}., lat=${MAP.north}.-G.y*${H}.; vec3 S=sunAt(lon,lat);
  // The ground is cut from dark stone. The satellite picture only gives it its grain.
  vec3 sat=texture(albedo,G).rgb; float g=dot(sat,vec3(.3,.6,.1)), hh=hl.x/${PEAK};
  vec3 A=mix(vec3(.082,.069,.058),vec3(.195,.165,.138),smoothstep(0.,.35,hh)); A=mix(A,vec3(.40,.41,.43),smoothstep(.50,.80,hh+.25*(g-.3))); A=mix(A*(.62+1.5*g),sat*.55,.20);
  vec3 sun=sunColour(S.y), sky=skyColour(S.y), air=airColour(-V,sunAt(82.,24.).y);
  float nl=max(0.,dot(N,normalize(S+vec3(0.,.05,0.)))); vec3 c=A*(sun*nl*texture(shade,G).r+sky*sh.z*1.25*(.6+.4*N.y));
  // The sea: dark water, the sky in it, a broad glitter under the sun.
  vec2 w=P.xz*9.; vec3 wn=normalize(vec3((noise(w)-.5)*.12+(noise(w*3.1)-.5)*.10,1.,(noise(w+9.)-.5)*.12+(noise(w*3.1+4.)-.5)*.10));
  float fr=.03+.97*pow(1.-max(0.,dot(V,wn)),5.); vec3 sea=vec3(.006,.016,.023)*(sun*max(S.y,0.)*1.1+sky*2.4)+air*fr*.62+sun*pow(max(0.,dot(wn,normalize(S+V))),180.)*1.1;
  sea+=vec3(.022,.060,.060)*(sun*max(S.y,0.)+sky)*smoothstep(0.,.35,hl.y); c=mix(sea,c,land);
  // Lamps come on as the sky darkens. A closed airport takes its city with it, from the middle outwards.
  float night=1.-smoothstep(-.13,.03,S.y), off=0.; for(int i=0;i<5;i++){ float r=shut[i].z*min(1.,shut[i].w*1.15); if(shut[i].w>.004) off=max(off,(1.-smoothstep(r*.72,r+.02,length(P.xz-shut[i].xy)))*smoothstep(0.,.12,shut[i].w)); }
  float l=texture(lights,G).r; c+=mix(vec3(1.,.42,.12),vec3(1.,.66,.34),l*l)*(l*l*l*1.75+l*.34)*night*(1.-off*.985)*(1.-.72*hush); c*=1.-off*night*.4;
  float far=1.-exp(-pow(length(eye-P)/58.,3.6)); far=max(far,1.-smoothstep(0.,.15,min(min(G.x,1.-G.x)*1.9,G.y)+.02*(noise(G*22.)-.5))); gl_FragColor=vec4(mix(c,air,clamp(far,0.,1.)),1.); }` };

export const SKY = { vertexShader: 'out vec3 D; void main(){ D=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
  fragmentShader: /* glsl */`${HEAD} in vec3 D; ${SUN}
float cloud(vec2 p){ float a=.5,v=0.; for(int i=0;i<CLOUDS;i++){ v+=a*noise(p); p=p*2.07+vec2(p.y,-p.x)*.35; a*=.5; } return v; }
void main(){ vec3 d=normalize(D), S=sunAt(82.,24.); float s=S.y,u=max(d.y,0.); vec3 rim=airColour(d,s);
  vec3 top=vec3(.004,.007,.018)+vec3(.016,.046,.088)*smoothstep(-.12,.35,s)+vec3(.05,.045,.12)*exp(-pow((s+.03)/.12,2.)); vec3 c=mix(rim,top,1.-exp(-u*9.));
  vec2 q=vec2(atan(d.x,-d.z)*3.2+minute*.0012,u*26.); float cl=smoothstep(.44,.80,cloud(q))*smoothstep(.004,.05,u)*(1.-smoothstep(.20,.5,u)); c=mix(c,c*.8+sunColour(max(s,-.01)+.02)*vec3(.060,.056,.052)+vec3(.006,.008,.014),cl*.8);
  float a=max(0.,dot(d,S)); c+=vec3(1.6,.75,.3)*pow(a,60.)*.5*smoothstep(-.14,0.,s)+vec3(9.,6.,3.4)*smoothstep(.99955,.9998,a)*smoothstep(-.03,.02,s);
  vec3 g=floor(d*260.); float st=step(.9985,hash(g.xy+g.z*.37)); c+=st*hash(g.yz)*.5*(1.-smoothstep(-.2,-.06,s))*smoothstep(.02,.25,u); gl_FragColor=vec4(c,1.); }` };

/** A flight is a long exposure: each point of its trail remembers the minute it was flown, and cools from then on. */
export const TRAIL = { vertexShader: /* glsl */`precision highp float; in vec4 A,B; in vec2 kind; uniform vec2 size; uniform vec2 lit; uniform float thick,heroOn,whole,hush; out vec4 C; out float y; ${SUN}
void main(){ if(minute<A.w){ gl_Position=vec4(2.); return; } float t=position.x<.5?A.w:B.w, age=minute-t, tip=1.; vec3 p=mix(A.xyz,B.xyz,position.x);
  if(minute<B.w&&position.x>.5){ tip=.12; p=mix(A.xyz,B.xyz,(minute-A.w)/(B.w-A.w)); age=0.; }
  mat4 m=projectionMatrix*viewMatrix; vec4 a=m*vec4(A.xyz,1.),b=m*vec4(B.xyz,1.),c=m*vec4(p,1.); if(c.w<.2||a.w<.2||b.w<.2){ gl_Position=vec4(2.); return; }
  float late=step(.5,kind.x), knock=step(1.5,kind.x), one=abs(kind.y-lit.x)<.5?1.:0., two=abs(kind.y-lit.y)<.5?1.:0., me=max(one,two)*heroOn, day=smoothstep(-.1,.12,sunAt(p.x/${KX}+${LON0}.,${LAT0}.-p.z).y);
  float fresh=exp(-age/(55.*mix(.42,.95,late))), head=exp(-age/3.5);
  float w=thick*mix(.62,1.,late)*(1.+head*1.3)*mix(.35,1.,max(fresh,whole*late*.8))*clamp(20./c.w,.6,1.6)*tip; w=mix(w,thick*(lit.y<0.?2.3:1.5)*max(tip,.5),me);
  vec2 d=normalize((b.xy/b.w-a.xy/a.w)*size+1e-6); c.xy+=vec2(-d.y,d.x)*position.y*(w+.8*tip)/size*c.w;
  vec3 lamp=late<.5?vec3(1.,.80,.52):mix(vec3(1.,.13,.05),vec3(1.,.36,.07),knock), sunlit=late<.5?vec3(.95,.95,.93):mix(vec3(1.6,.12,.05),vec3(2.0,.52,.06),knock);
  float al=fresh*mix(.62,.95,late)+late*.10*exp(-age/500.)+.022*exp(-age/400.); al=mix(al,mix(.055,.62,late),whole); vec3 col=mix(lamp*(.75+head*4.2),sunlit*(1.+head*1.2),day);
  al=min(1.,al*mix(1.,mix(.42,1.,late),day))*mix(1.,.36,heroOn*(1.-me)); if(me>0.){ al=mix(al,1.,me); vec3 own=late>.5?mix(vec3(2.3,.80,.16),vec3(2.8,.80,.12),day):vec3(1.7,1.55,1.25); if(lit.y>=0.) own=one>.5?vec3(1.9,.62,.12):vec3(1.05,1.0,.86); col=mix(col,own*(1.+head),me); }
  al*=1.-.86*hush; C=vec4(col*al,al*mix(.25,.95,day))*exp(-pow(c.w/46.,4.)); y=position.y; gl_Position=c; }`,
  fragmentShader: 'precision highp float; in vec4 C; in float y; void main(){ gl_FragColor=C*(1.-smoothstep(.25,1.,abs(y))); }' };

/** Time lost, standing on the land: what began at this airport below, what arrived with its aircraft above. */
export const COLUMN = { vertexShader: /* glsl */`in vec4 at; in vec2 part; uniform vec2 size; uniform float thick,rise; out vec2 q; out float cut;
void main(){ float h=part.x*rise; mat4 m=projectionMatrix*viewMatrix; vec4 a=m*vec4(at.xyz,1.), b=m*vec4(at.xyz+vec3(0.,h,0.),1.), c=mix(a,b,position.x); c.x+=position.y*thick*clamp(230./c.w,5.,15.)/size.x*c.w; q=vec2(position.x,position.y); cut=part.y; gl_Position=c; }`,
  fragmentShader: /* glsl */`precision highp float; in vec2 q; in float cut; uniform float rise; void main(){ float e=1.-smoothstep(.34,.42,abs(q.y)), g=exp(-q.y*q.y*6.)*.30; vec3 c=q.x<cut?vec3(1.9,.20,.07):vec3(2.1,.66,.13); float a=(e*.96+g)*smoothstep(0.,.05,rise); gl_FragColor=vec4(c*a*(.55+.35*q.x),a*.94); }` };

/** An aircraft that should have left and has not. */
export const WAITING = { vertexShader: 'in vec4 at; uniform vec2 size; uniform float thick; out vec2 q; out float k; void main(){ q=vec2(position.x*2.-1.,position.y); k=at.w; vec4 c=projectionMatrix*viewMatrix*vec4(at.xyz,1.); c.xy+=q*thick*4.6*clamp(16./c.w,.7,2.4)/size*c.w; gl_Position=c; }',
  fragmentShader: 'precision highp float; in vec2 q; in float k; void main(){ float r=length(q), a=1.-smoothstep(.42,.62,r); vec3 c=k<.5?vec3(2.,.62,.12):vec3(1.9,.24,.08); gl_FragColor=vec4(c*(a+exp(-r*r*5.)*.5),a); }' };

export const GRADE = { vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: /* glsl */`precision highp float; in vec2 v; uniform sampler2D tDiffuse;
void main(){ vec3 c=texture(tDiffuse,v).rgb; float g=dot(c,vec3(.25,.6,.15)); c*=mix(vec3(.93,.97,1.10),vec3(1.08,1.,.88),smoothstep(.02,.6,g)); vec2 q=v-.5; c*=1.-dot(q,q)*.7; c*=.84;
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/170.; gl_FragColor=vec4(c,1.); }` };
