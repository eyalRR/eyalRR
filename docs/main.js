import { BARS, LENGTHS } from './projects.js';
import { BAR, barX, createWorld, loadType } from './world.js';
import { strike } from './sound.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');
const LOOP = 24, canvas = $('world');
await loadType();
let world = null;
try { world = createWorld(canvas, { tall: 1.7 }); } catch (e) { console.error(e); }
if (!world) document.body.classList.add('plain');

let night = dark.matches, dusk = +night, hover = -1, strikes = [], hits = Array(7).fill(0), cam, clock = 0, last = 0, scale = 1, slow = 0, tune = 0, cardTop = 0;
const lean = { x: 0, y: 0, tx: 0, ty: 0 };

function setNight(on) { night = on; root.classList.toggle('night', on); $('light').textContent = on ? 'Day' : 'Night'; wake(); }
$('light').onclick = () => setNight(!night);
dark.addEventListener('change', e => setNight(e.matches));

function frame() {                       // place the bars large and just below the middle, on any screen
  const aspect = innerWidth / innerHeight, tall = Math.min(1, Math.max(0, (1.25 - aspect) / .7));
  const zoom = .82 - .25 * tall, down = .445 + .245 * tall;
  const low = Math.atan((Math.min(.72 - .08 * tall, cardTop / innerHeight) - .5) / zoom);   // where the front edge goes
  let near = 2, far = 40, y, z, front;
  for (let n = 0; n < 24; n++) {         // back off until the row fits the width
    const dist = (near + far) / 2; y = Math.sin(down) * dist; z = -2.5 + Math.cos(down) * dist;
    front = Math.atan((y - .05) / (z - BAR.front));
    const depth = Math.hypot(y - .05, z - BAR.front) * Math.cos(low);
    if (3.52 * zoom / depth > .48 * Math.min(aspect, 1.7)) near = dist; else far = dist;
  }
  cam = { sunX: .4 - .2 * tall, zoom, pitch: low - front - lean.y * .02, eye: [lean.x * .35, y + lean.y * .12, z] };
}
function resize() {
  cardTop = $('card').getBoundingClientRect().top - 14;
  const dpr = Math.min(devicePixelRatio || 1, 2) * scale;
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr); frame(); wake();
}
addEventListener('resize', resize);
new ResizeObserver(resize).observe($('card'));

function pick(px, py) {
  const u = (px - innerWidth / 2) / innerHeight, v = -(py - innerHeight / 2) / innerHeight, c = Math.cos(cam.pitch), s = Math.sin(cam.pitch);
  const dy = c * v + s * cam.zoom, dz = s * v - c * cam.zoom;
  if (dy > -.001) return { bar: -1 };
  const t = (cam.eye[1] - BAR.y) / -dy, x = cam.eye[0] + u * t, z = cam.eye[2] + dz * t, i = Math.round(x / 1.02) + 3;
  const on = i >= 0 && i < 7 && Math.abs(x - barX(i)) < .47 && z < BAR.front + .12 && z > BAR.front - LENGTHS[i] * BAR.length - .12;
  return { bar: on ? i : -1, x, z };
}
const ripple = (x, z, f) => { strikes.push([x, z, clock, f]); if (strikes.length > 24) strikes.shift(); };

function play(i, z = BAR.front - LENGTHS[i] * BAR.length / 2, force = 1) {
  const b = BARS[i];
  strike(b.semis, (i - 3) / 5, force); ripple(barX(i), z, 2 ** (b.semis / 12)); hits[i] = 1;
  $('name').textContent = b.name; $('text').textContent = b.text;
  $('open').href = b.url; $('open').textContent = 'Open project';
  wake();
}

let held = -1;
canvas.addEventListener('pointerdown', e => {
  stopTune(); const p = pick(e.clientX, e.clientY); held = p.bar;
  if (p.bar >= 0) play(p.bar, p.z); else if (p.x !== undefined && p.z > -40) { ripple(p.x, p.z, 1.2); wake(); }
});
canvas.addEventListener('pointermove', e => {
  lean.tx = e.clientX / innerWidth * 2 - 1; lean.ty = e.clientY / innerHeight * 2 - 1;
  const p = pick(e.clientX, e.clientY); hover = p.bar; canvas.style.cursor = p.bar >= 0 ? 'pointer' : '';
  if (e.buttons && p.bar >= 0 && p.bar !== held) { held = p.bar; play(p.bar, p.z, .8); }   // drag for a glissando
  wake();
});
canvas.addEventListener('pointerleave', () => { hover = -1; wake(); });
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ'].indexOf(e.code);
  if (i >= 0) { stopTune(); play(i); }
});
BARS.forEach((b, i) => {
  const k = document.createElement('button'); k.type = 'button'; k.textContent = b.name;
  k.onclick = () => { stopTune(); play(i); }; k.onfocus = () => { hover = i; wake(); }; k.onblur = () => { hover = -1; wake(); };
  $('keys').append(k);
});

// Ode to Joy, Beethoven. In C it fits the seven bars.
const TUNE = [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, [2, 1.5], [1, .5], [1, 2], 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, [1, 1.5], [0, .5], [0, 2]];
function stopTune() { clearTimeout(tune); tune = 0; $('tune').textContent = 'Play a tune'; }
$('tune').onclick = () => {
  if (tune) return stopTune();
  let n = 0; $('tune').textContent = 'Stop';
  const next = () => { if (n >= TUNE.length) return stopTune(); const [i, beats] = [TUNE[n++]].flat().concat(1); play(i, undefined, .85); tune = setTimeout(next, beats * 400); };
  next();
};

let queued = false;
function wake() { if (world && !queued) { queued = true; requestAnimationFrame(tick); } }
function tick(now) {
  queued = false;
  const dt = Math.min(.05, (now - last) / 1000 || .016), gap = now - last; last = now;
  if (!still.matches) clock += dt;
  const ease = still.matches ? 1 : 1 - Math.exp(-dt * 2.6);
  dusk += (night - dusk) * ease;
  if (!still.matches) { lean.x += (lean.tx - lean.x) * ease; lean.y += (lean.ty - lean.y) * ease; }
  hits = hits.map(h => h < .01 ? 0 : h * Math.exp(-dt * 3.2));
  frame();
  world.draw({ time: clock, night: dusk, loop: LOOP, strikes: still.matches ? [] : strikes, hit: hits, hover, ...cam });
  slow = gap > 30 && gap < 400 ? slow + 1 : Math.max(0, slow - .5);            // drop resolution before dropping frames
  if (slow > 24 && scale > .4) { slow = 0; scale *= .8; resize(); }
  if (!document.hidden && (!still.matches || hits.some(Boolean))) wake();
}
document.addEventListener('visibilitychange', wake);
setNight(night); resize();
window.ready = true;
