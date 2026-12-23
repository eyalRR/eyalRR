// Renders the README artwork from the same world the page uses.
// node scripts/render.cjs <frames-folder>   then   python scripts/encode.py <frames-folder>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const DOCS = path.join(__dirname, '../docs'), OUT = path.resolve(process.argv[2]), PAGES = 4;
const types = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(DOCS, path.normalize(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(d); }); });

async function setup() {
  const [{ BARS }, m] = await Promise.all([import('/projects.js'), import('/world.js')]);
  await m.loadType();
  const LOOP = 8, FPS = 12, W = 1680, H = 860, zoom = 1.12, eye = [0, 1.7, 0];
  const make = (w, h, names) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return { c, world: m.createWorld(c, { capture: true, names }) }; };
  const sea = make(W, H), bar = make(240, 790, true), flat = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = flat.getContext('2d');
  // Ripples start where each bar's tile sits under the header, one note after another.
  const depth = eye[1] * zoom / .5, step = W / H / 7 * depth / zoom, start = i => .4 + i * .5;
  const strikes = BARS.flatMap((b, i) => [0, -LOOP].map(o => [(i - 3) * step, -depth + .15, start(i) + o, 2 ** (b.semis / 12)]));
  const fade = (x0, y0, x1, y1, stops) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, a]) => f.addColorStop(p, `rgb(0 0 0 / ${a})`)); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, W, H); };
  window.header = (n, night) => {
    sea.world.draw({ time: n / FPS, night, loop: LOOP, mode: 1, eye, zoom, sunX: .42, strikes });
    g.globalCompositeOperation = 'copy'; g.drawImage(sea.c, 0, 0);
    fade(0, 0, 0, H, [[0, 0], [.10, .35], [.26, 1], [.80, 1], [.93, .5], [1, 0]]);
    fade(0, 0, W, 0, [[0, 0], [.05, .7], [.10, 1], [.90, 1], [.95, .7], [1, 0]]);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = night ? '#f4efe2' : '#22343a';
    g.font = '500 112px Rubik'; g.letterSpacing = '-2px'; g.fillText('Eyal Rabinovich', 60, 150);
    g.font = '400 42px Rubik'; g.letterSpacing = '0px'; g.fillStyle = night ? '#b7c8c7' : '#3d555c'; g.fillText('Image processing and web development', 66, 218);
    return flat.toDataURL('image/png');
  };
  window.tile = (i, n) => {
    const age = n / FPS, hit = Array(7).fill(0); hit[i] = n ? Math.exp(-(age - 1 / FPS) * 3.2) : 0;
    bar.world.draw({ mode: 2, only: i, hit }); return bar.c.toDataURL('image/png');
  };
  window.cover = () => { const s = make(1200, 630); s.world.draw({ time: 3, zoom: .92, pitch: -.31, eye: [0, 2.5, 1.8], strikes }); return s.c.toDataURL('image/jpeg', .9); };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const jobs = [];
  for (const night of [0, 1]) for (let n = 0; n < 96; n++) jobs.push([`sea-${night}-${String(n).padStart(2, '0')}.png`, `header(${n},${night})`]);
  for (let i = 0; i < 7; i++) for (let n = 0; n < 18; n++) jobs.push([`bar-${i + 1}-${String(n).padStart(2, '0')}.png`, `tile(${i},${n})`]);
  jobs.push(['cover.jpg', 'cover()']);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(Array.from({ length: PAGES }, async () => {
    const p = await browser.newPage(); await p.goto(`http://127.0.0.1:${server.address().port}/projects.js`); await p.evaluate(setup);
    for (let j; (j = jobs.shift());) if (!fs.existsSync(path.join(OUT, j[0]))) fs.writeFileSync(path.join(OUT, j[0]), Buffer.from((await p.evaluate(j[1])).split(',')[1], 'base64'));
  }));
  await browser.close(); server.close();
})();
