// A struck bar, built from its own vibration modes: a tuned fundamental, the 4:1 overtone
// that xylophone makers carve for, a fast bright partial and the knock of the mallet.
let ctx, out;
function open() {
  ctx = new AudioContext();
  out = ctx.createGain(); out.gain.value = .5;
  const room = ctx.createConvolver(), wet = ctx.createGain(), n = ctx.sampleRate * 2.6;
  const ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.4; }
  room.buffer = ir; wet.gain.value = .22;
  const soft = ctx.createDynamicsCompressor();
  out.connect(soft); out.connect(room).connect(wet).connect(soft); soft.connect(ctx.destination);
}
export function strike(semis, pan = 0, force = 1) {
  if (!ctx) open();
  ctx.resume();
  const t = ctx.currentTime + .005, f = 261.63 * 2 ** (semis / 12) * 2;
  const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(out);
  for (const [ratio, gain, decay] of [[1, .55, 1.5], [3.98, .16, .42], [10.1, .05, .12], [.5, .10, .9]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f * ratio; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * force, t + .003);
    g.gain.exponentialRampToValueAtTime(.0001, t + decay); o.connect(g).connect(p); o.start(t); o.stop(t + decay + .05);
  }
  const k = ctx.createBufferSource(), b = ctx.createBuffer(1, 900, ctx.sampleRate), d = b.getChannelData(0), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  for (let i = 0; i < 900; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 900) ** 4;
  k.buffer = b; lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = .22 * force; k.connect(lp).connect(g).connect(p); k.start(t);
}
