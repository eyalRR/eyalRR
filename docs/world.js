import { BARS, LENGTHS } from './projects.js';
import { ICONS } from './icons.js';

// One fragment shader draws everything: sky, ridges, water and bars are all traced per pixel.
const FRAG = `#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 res; uniform float time, night, loopT; uniform int mode; uniform int only;
uniform vec3 eye; uniform float pitch, zoom;
uniform vec4 strikes[24];               // x, z, start, note frequency
uniform float hit[7]; uniform float len[7]; uniform vec3 stain[7];
uniform float hover, sunX;
uniform sampler2D labels;
const float PI = 3.14159265;
const float BW = .41, BH = .085, GAP = 1.02, BAR_Y = .20, BAR_FRONT = -1.15, BAR_LEN = 3.1;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }

vec3 sunDir(){ return normalize(vec3(sunX, mix(.135, .165, night), -1.)); }

vec3 sky(vec3 rd, bool mirror){
  float e = max(rd.y, 0.), az = rd.x / max(-rd.z, .05);
  vec3 s = sunDir();
  vec3 low = mix(vec3(.965,.885,.755), vec3(.135,.235,.275), night);
  vec3 mid = mix(vec3(.925,.925,.865), vec3(.065,.125,.165), night);
  vec3 top = mix(vec3(.70,.835,.835), vec3(.035,.058,.085), night);
  vec3 c = mix(low, mid, smoothstep(0., .17, e)); c = mix(c, top, smoothstep(.12, .62, e));
  float d = acos(clamp(dot(rd, s), -1., 1.));
  vec3 disc = mix(vec3(1.,.86,.60), vec3(.96,.92,.80), night);
  c += disc * (mix(.34, .30, night) * exp(-d*7.) + mix(.12, .10, night) * exp(-d*2.4));
  float cloud = smoothstep(.50, .80, fbm(vec2(az*2.2, e*15.) + 3.)) * smoothstep(.05,.16,e) * smoothstep(.55,.25,e);
  c = mix(c, mix(vec3(1.,.965,.90), vec3(.17,.25,.29), night), cloud * .55);
  if(night > .01 && !mirror){
    vec2 g = vec2(az, e) * 95.; vec2 id = floor(g); float h = hash(id);
    vec2 o = vec2(hash(id+3.1), hash(id+7.7)) - .5;
    float tw = .65 + .35 * sin(2.*PI*(time/loopT*floor(1.+h*40.-36.) + h*9.));
    c += night * step(.955, h) * smoothstep(.10, .0, length(fract(g)-.5-o*.7)) * tw * smoothstep(.1,.3,e) * .85;
  }
  float r = .088, px = 1.2 / res.y;
  float face = smoothstep(r+px, r-px, d);
  vec3 sunC = mix(mix(vec3(.985,.80,.50), vec3(1.,.90,.68), smoothstep(-r, r, rd.y - s.y)), vec3(.97,.94,.84) - .13*fbm(vec2(az,e)*26.), night);
  c = mix(c, sunC, face);
  for(int k=0;k<5;k++){                    // ridges, far to near
    float fk = float(k), q = az*(1.5+fk*.55) + fk*13.7;
    float peak = 1. - abs(2.*noise(vec2(q*1.6, fk)) - 1.);
    float h = (.165 - fk*.026) * (.30 + .75*peak*fbm(vec2(q*1.3, 4.)) * 1.5) + .012*fbm(vec2(q*9., fk));
    h *= .78 + .30*smoothstep(.0, .75, abs(az - .28));
    float m = smoothstep(px*1.5, -px*1.5, e - h);
    vec3 far = mix(vec3(.70,.80,.765), vec3(.115,.215,.245), night), near = mix(vec3(.215,.42,.425), vec3(.030,.072,.090), night);
    vec3 rc = mix(far, near, fk/4.);
    rc = mix(rc, low, .62 * exp(-max(e,0.)/(.022+.004*fk)));       // mist in the valleys
    float strata = abs(fract((h-e)*95.) - .5) * 2.;                 // contour lines, as on a map
    if(!mirror) rc += mix(.055, .035, night) * smoothstep(.86, 1., strata) * smoothstep(0., .02, h-e);
    rc += disc * .16 * exp(-d*5.) ;
    c = mix(c, rc, m);
  }
  return c;
}

float swell(vec2 p, float t){
  float w = 2.*PI/loopT, h = 0.;
  h += .0120*sin(dot(p, vec2( .9, 1.7)) + 2.*w*t);
  h += .0085*sin(dot(p, vec2(-1.8,2.3)) + 3.*w*t);
  h += .0050*sin(dot(p, vec2( 3.9,3.1)) - 4.*w*t);
  h += .0032*sin(dot(p, vec2(-5.2,6.7)) + 6.*w*t);
  h += .0018*sin(dot(p, vec2( 9.1,11.3)) - 8.*w*t);
  return h;
}
float water(vec2 p, float t){
  float h = swell(p, t);
  for(int i=0;i<24;i++){
    vec4 s = strikes[i]; float age = t - s.z;
    if(age < 0. || age > 9.) continue;
    float r = length(p - s.xy), back = 2.3*age - r;     // distance behind the wavefront
    if(back < -.3) continue;
    h += .058 * cos(6.2*s.w*back) * smoothstep(-.3,.25,back) * exp(-back*1.05) * exp(-age*.36) / sqrt(.6 + r*.55);
  }
  return h;
}

// Ray against a rounded box (after Inigo Quilez, MIT)
float rbox(vec3 ro, vec3 rd, vec3 size, float rad){
  vec3 m = 1./rd, n = m*ro, k = abs(m)*(size+rad), t1 = -n-k, t2 = -n+k;
  float tN = max(max(t1.x,t1.y),t1.z), tF = min(min(t2.x,t2.y),t2.z);
  if(tN > tF || tF < 0.) return -1.;
  float t = max(tN, 0.);
  for(int i=0;i<14;i++){ vec3 q = abs(ro+rd*t) - size; float d = length(max(q,0.)) + min(max(q.x,max(q.y,q.z)),0.) - rad;
    if(d < .0006) return t; t += d; if(t > tF) return -1.; }
  return t;
}
vec3 rnormal(vec3 p, vec3 size){ vec3 q = abs(p) - size; return normalize(sign(p) * max(q, 1e-4)); }

vec3 barSize(int i){ return vec3(BW, BH, len[i]*BAR_LEN*.5); }
vec3 barPos(int i){ float bob = .012*sin(2.*PI*2.*time/loopT + float(i)*.8);
  return vec3((float(i)-3.)*GAP, BAR_Y + bob - .07*hit[i], BAR_FRONT - len[i]*BAR_LEN*.5); }

vec3 wood(int i, vec3 q, vec3 n, vec3 rd, vec3 l, vec3 lightC, vec3 amb){
  vec3 s = barSize(i); float fi = float(i);
  vec2 g = vec2(q.x*5.2 + q.y*2., q.z*.42) + fi*9.3;
  float warp = fbm(g*vec2(.8,1.)), rings = sin((q.x*7. + warp*7.5 + fi)*4.2);
  float fine = fbm(vec2(q.x*95. + q.y*40., q.z*2.4) + fi*5.);
  float pore = smoothstep(.62,.80, noise(vec2(q.x*150., q.z*5.) + fi*3.));
  vec3 base = pow(stain[i], vec3(2.2));
  base *= .84 + .17*rings*.55 + .36*(fine-.42); base = mix(base, base*.55, pore*.42);
  base += .035*vec3(.9,.55,.25) * smoothstep(.2,.9,rings);      // oak showing through the stain
  bool top = n.y > .6;
  float ink = 0.; vec3 inkC = vec3(0);
  if(top){ vec2 uv = vec2(q.x/(2.*BW)+.5, .5 - q.z/(2.*s.z)); uv.x = (clamp(uv.x,.0,1.) + fi)/7.;
    vec4 tx = texture(labels, uv); ink = tx.a; inkC = pow(tx.rgb/max(tx.a,.01), vec3(2.2)); }
  float dif = max(dot(n,l),0.);
  vec3 c = base * (amb*(.62+.38*n.y) + lightC*dif);
  c = mix(c, inkC*(amb+lightC*dif)*.85, ink*.93);
  for(int k=0;k<4;k++){                                           // brass pins at the still points of the bar
    vec2 pc = vec2((k<2?-1.:1.)*(BW-.085), (k%2==0?-1.:1.)*s.z*(1.-2.*.224)*1.);
    float d = length(q.xz - pc);
    if(top){ c *= mix(.45, 1., smoothstep(.034,.062,d)); float a = smoothstep(.034,.030,d);
      vec2 o = (q.xz-pc)/.034; c = mix(c, vec3(.80,.60,.30)*(amb*.7 + lightC*(.35+.5*max(dot(normalize(vec3(o.x,1.1,o.y)),l),0.))), a); } }
  float fr = .035 + .5*pow(1.-max(dot(n,-rd),0.),5.);
  vec3 h = normalize(l-rd); c += lightC*(.42*pow(max(dot(n,h),0.),70.)*(.7+.5*fine))*(1.-ink*.85);
  if(mode==0) c += fr * pow(sky(normalize(reflect(rd,n)*vec3(1,1,1)+vec3(0,.02,0)), true), vec3(2.2)) * (n.y>.3?.55:.35) * (1.-ink*.8);
  float edge = smoothstep(.72,1., max(abs(q.x)/BW, abs(q.z)/s.z));
  c += hit[i]*vec3(1.,.66,.28)*(.10+.55*edge*edge)*(1.-ink*.6);
  if(abs(hover-fi)<.5) c += vec3(.9,.7,.4)*.07*(.4+edge);
  return c;
}

float bars(vec3 ro, vec3 rd, out int id){ float best = 1e5; id = -1;
  for(int i=0;i<7;i++){ vec3 s = barSize(i); float t = rbox(ro-barPos(i), rd, s-.03, .03); if(t > 0. && t < best){ best = t; id = i; } } return best; }

vec3 shadeBar(int id, vec3 p, vec3 rd){
  vec3 q = p - barPos(id), n = rnormal(q, barSize(id)-.03);
  vec3 l = normalize(sunDir()+vec3(-.15,.42,.25));
  vec3 lc = mix(vec3(1.42,1.17,.86), vec3(.42,.52,.60), night), am = mix(vec3(.52,.60,.62), vec3(.16,.22,.27), night);
  return wood(id, q, n, rd, l, lc, am);
}

vec3 scene(vec3 ro, vec3 rd){
  int id; float tb = mode==0 ? bars(ro, rd, id) : 1e5;
  if(mode!=0) id = -1;
  float tw = rd.y < -.0005 ? -ro.y/rd.y : 1e5;
  if(id >= 0 && tb < tw) return shadeBar(id, ro+rd*tb, rd);
  if(tw > 9e4) return pow(sky(rd, false), vec3(2.2));
  vec3 p = ro + rd*tw; float t = time;
  float e = .012 + tw*.0035, h = water(p.xz,t);
  vec2 grad = vec2(water(p.xz+vec2(e,0),t)-h, water(p.xz+vec2(0,e),t)-h)/e;
  float calm = 1./(1.+tw*.055);
  vec3 n = normalize(vec3(-grad.x*calm, 1., -grad.y*calm));
  vec3 rf = reflect(rd, n); rf.y = abs(rf.y)+.004; rf = normalize(rf);
  float fr = .03 + .97*pow(1.-max(dot(n,-rd),0.), 4.2);
  vec3 deep = mix(vec3(.030,.165,.195), vec3(.006,.026,.038), night), shallow = mix(vec3(.13,.40,.40), vec3(.018,.085,.10), night);
  vec3 body = mix(deep, shallow, clamp(.38 + h*7. - grad.y*.9, 0., 1.));
  vec3 refl = pow(sky(rf, true), vec3(2.2));
  if(mode==0){ int r; float tr = bars(p+vec3(0,.002,0), rf, r); if(r >= 0) refl = mix(refl, shadeBar(r, p+rf*tr, rf)*.75, .9);
    float occ = 1.; for(int i=0;i<7;i++){ vec3 b = barPos(i), s = barSize(i); vec2 d = abs(p.xz-b.xz-vec2(-.06,.05))-s.xz; occ *= 1.-.5*smoothstep(.22,-.12,length(max(d,0.))+min(max(d.x,d.y),0.)); }
    body *= occ; refl *= mix(1., occ, .35); }
  vec3 c = mix(body, refl, clamp(fr, 0., .94));
  vec3 s = sunDir();                                                // light road
  float g = pow(max(dot(rf, s),0.), 420.)*mix(3.4,1.9,night) + pow(max(dot(rf, s),0.), 90.)*mix(.20,.24,night);
  c += mix(vec3(1.,.76,.42), vec3(.80,.86,.80), night)*g*mix(.75,.55,night);
  float v = p.z*2.6 + h*15., w = fwidth(v);                         // threads: rows of water, bent by its height
  float line = smoothstep(w*1.5, w*.35, abs(fract(v)-.5)) * smoothstep(.55,.12,w);
  float az = p.x/max(-p.z+ro.z,.1);
  vec3 lineC = mix(mix(vec3(.80,.93,.88), vec3(.24,.52,.55), night), mix(vec3(1.,.86,.58), vec3(.85,.86,.72), night), exp(-pow((az-s.x)*4.5,2.)));
  c = mix(c, lineC, line*mix(.42,.40,night)*(.45+smoothstep(.0,.05,abs(h))*.55));
  float mist = 1.-exp(-tw*.016); vec3 mc = pow(mix(vec3(.95,.90,.79), vec3(.125,.215,.25), night), vec3(2.2));
  return mix(c, mc, mist*.55);
}

vec3 tone(vec3 c){ c *= 1.02; c = c/(1.+max(max(c.r,c.g),c.b)*.10); return pow(max(c,0.), vec3(1./2.2)); }

void main(){
  vec3 acc = vec3(0); float al = 0.; const int AA = 2;
  int n = mode==0 ? 1 : AA;
  for(int a=0;a<n*n;a++){
    vec2 o = n==1 ? vec2(.5) : (vec2(a%n, a/n)+.5)/float(n);
    vec2 f = floor(gl_FragCoord.xy) + o;
    if(mode==2){                                                   // one bar, seen flat, for the README
      int i = only; vec3 s = barSize(i); float u = 2.*(BW+.09)/res.x;
      vec3 ro = vec3((f.x-res.x*.5)*u, 3., -(f.y - res.y)*u - s.z - .06), rd = normalize(vec3(0,-1.,-.16)); ro.z += .48;
      float t = rbox(ro, rd, s-.03, .03);
      if(t>0.){ vec3 p = ro+rd*t, nn = rnormal(p, s-.03);
        acc += tone(wood(i, p, nn, rd, normalize(vec3(-.45,.85,-.42)), vec3(1.08,.98,.82), vec3(.36,.40,.42))); al += 1.; }
    } else {
      vec2 uv = (f - .5*res)/res.y;
      vec3 rd = normalize(vec3(uv.x, uv.y, -zoom)); float cp = cos(pitch), sp = sin(pitch);
      rd = vec3(rd.x, cp*rd.y - sp*rd.z, sp*rd.y + cp*rd.z);
      acc += tone(scene(eye, rd)); al += 1.;
    }
  }
  if(mode==2){ frag = vec4(acc, al)/float(n*n); return; }
  vec3 c = acc/al; c += (hash(gl_FragCoord.xy)-.5)/255.;
  frag = vec4(c, 1.);
}`;

const VERT = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0, 1); }';
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

export const barX = i => (i - 3) * 1.02;
export const BAR = { halfWidth: .41, y: .285, front: -1.15, length: 3.1 };

export async function loadType() {
  const url = f => `url(${new URL(f, import.meta.url)})`;
  await Promise.all([
    new FontFace('Rubik', url('rubik-latin-wght-normal.woff2'), { weight: '300 900' }),
    new FontFace('Rubik', url('rubik-hebrew-wght-normal.woff2'), { weight: '300 900', unicodeRange: 'U+0590-05FF' }),
  ].map(async f => document.fonts.add(await f.load())));
}

// The inlay on each bar. `tall` stretches it along the bar, so it looks upright when seen at an angle.
// In the README, where there is no card to read, the name is set under it.
function inlays({ tall, names }) {
  const W = 256, H = 1024, c = document.createElement('canvas');
  c.width = W * 7; c.height = H;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  BARS.forEach((b, i) => {
    const h = LENGTHS[i] * BAR.length / (2 * BAR.halfWidth) * W, size = W * .9;    // h: the bar's true length in these units
    g.save(); g.translate(W * i, 0); g.scale(1, H / h);
    g.save(); g.translate(W / 2, h * (names ? .45 : .5)); g.scale(size / 100, size / 100 * tall); g.translate(-50, -50); ICONS[i](g); g.restore();
    if (names) {
      g.fillStyle = b.ink; g.font = '500 50px Rubik';
      const words = b.name.split(' '), y = h * (1 - .112);
      words.forEach((w, n) => g.fillText(w, W / 2, y + (n - (words.length - 1) / 2) * 53, W * .9));
    }
    g.restore();
  });
  return c;
}

export function createWorld(canvas, { capture = false, tall = 1, names = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: capture, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'p')); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, inlays({ tall, names }));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
  const at = Object.fromEntries(['res', 'time', 'night', 'loopT', 'mode', 'only', 'eye', 'pitch', 'zoom', 'strikes', 'hit', 'len', 'stain', 'hover', 'sunX'].map(n => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1fv(at.len, LENGTHS); gl.uniform3fv(at.stain, BARS.flatMap(b => rgb(b.stain)));
  const waves = new Float32Array(96);
  return {
    gl,
    draw({ time = 0, night = 0, loop = 24, mode = 0, only = 0, eye = [0, 1.5, 0], pitch = 0, zoom = 1.2, strikes = [], hit = Array(7).fill(0), hover = -1, sunX = .4 }) {
      waves.fill(0); for (let i = 0; i < 24; i++) waves.set(strikes[i] || [0, 0, 1e6, 1], i * 4);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.res, canvas.width, canvas.height); gl.uniform1f(at.time, time); gl.uniform1f(at.night, night); gl.uniform1f(at.loopT, loop);
      gl.uniform1i(at.mode, mode); gl.uniform1i(at.only, only); gl.uniform3fv(at.eye, eye); gl.uniform1f(at.pitch, pitch); gl.uniform1f(at.zoom, zoom);
      gl.uniform4fv(at.strikes, waves); gl.uniform1fv(at.hit, hit); gl.uniform1f(at.hover, hover); gl.uniform1f(at.sunX, sunX);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
