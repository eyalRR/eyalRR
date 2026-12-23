"""Draws the profile header: a sea of interfering waves and seven wooden bars.

pip install numpy fonttools brotli && python scripts/draw_header.py
"""
from pathlib import Path

import numpy as np
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "assets"

W, SEA_H = 1680, 640        # the header, in SVG units (shown at half size)
BAR_W, BAR_H = 240, 700     # one tile per bar
HORIZON = 330
SUN_X, SUN_R = 1235, 128
FRAMES, LOOP = 12, 14       # keyframes, seconds

# name, syllable, semitones above C, stain
BARS = [
    ("Nature Sounds", "דו", 0, "ocean"),
    ("Market Bot", "רה", 2, "teal"),
    ("Model Registry", "מי", 4, "sage"),
    ("Dividends", "פה", 5, "sand"),
    ("Falafel 3D", "סול", 7, "oak"),
    ("GenAI Course", "לה", 9, "teal"),
    ("Course Site", "סי", 11, "ocean"),
]
# face, lit edge, shaded edge, ink
STAINS = {
    "ocean": ("#2f5f78", "#5587a0", "#1d4256", "#f7f2e6"),
    "teal": ("#3b7f7e", "#66a5a2", "#235654", "#f7f2e6"),
    "sage": ("#a3b395", "#c5d1b8", "#76876a", "#22302f"),
    "sand": ("#dcc59c", "#efdfc0", "#b0966a", "#2b3236"),
    "oak": ("#b98a5c", "#d8b088", "#86603b", "#221a14"),
}
THEMES = {
    "light": {"ink": "#263238", "soft": "#52656d", "sea": "#2f6b80", "far": "#7fa7a4", "sun": "#e8d3a6", "glint": "#c39a55"},
    "dark": {"ink": "#f4efe2", "soft": "#a9bab9", "sea": "#4f9aa8", "far": "#3f6d70", "sun": "#d9c08d", "glint": "#ecd9ae"},
}


class Type:
    def __init__(self, file, weight):
        self.font = instantiateVariableFont(TTFont(ROOT / "fonts" / file), {"wght": weight})
        self.glyphs, self.cmap = self.font.getGlyphSet(), self.font.getBestCmap()
        self.upm = self.font["head"].unitsPerEm

    def path(self, text, size, x=0, y=0, anchor="start", track=0):
        s = size / self.upm
        names = [self.cmap[ord(c)] for c in text]
        width = sum(self.glyphs[n].width * s + track for n in names) - track
        x -= {"start": 0, "middle": width / 2}[anchor]
        pen = SVGPathPen(self.glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        for n in names:
            self.glyphs[n].draw(TransformPen(pen, (s, 0, 0, -s, x, y)))
            x += self.glyphs[n].width * s + track
        return pen.getCommands()


def sea_lines(phase):
    """Rows of water, displaced by the sum of one circular wave per bar."""
    rows, xs = 34, np.linspace(-20, W + 20, 141)
    lines = []
    for r in range(rows):
        depth = (r + 0.4) / rows                      # 0 at the horizon, 1 at the bars
        y0 = HORIZON + (SEA_H - 34 - HORIZON) * depth ** 1.55
        far = 5.2 * (1 - depth) ** 1.3                # distance behind the bars
        spread = 1 + 1.3 * (1 - depth)                # perspective
        world = (xs - W / 2) / BAR_W * spread
        z = np.zeros_like(xs)
        for i, (_, _, semis, _) in enumerate(BARS):
            f = 2 ** (semis / 12)
            dist = np.hypot(world - (i - 3), far + 0.35)
            z += np.cos(4.1 * f * dist - phase) / np.sqrt(dist + 0.6)
        z *= 1 - 0.55 * np.abs(xs / W * 2 - 1) ** 3      # calmer towards the edges
        lines.append((depth, y0 - z * (0.5 + 5.0 * depth ** 1.25), xs))
    return lines


def d(xs, ys):
    return "M" + " ".join(f"{x:.0f} {y:.1f}" for x, y in zip(xs, ys))


def sea(theme, moving):
    c = THEMES[theme]
    frames = [sea_lines(2 * np.pi * k / FRAMES) for k in range(FRAMES if moving else 1)]
    rows = []
    for r, (depth, ys, xs) in enumerate(frames[0]):
        motion = ""
        if moving:
            keys = ";".join(d(xs, f[r][1]) for f in frames + frames[:1])
            motion = f'<animate attributeName="d" dur="{LOOP}s" repeatCount="indefinite" values="{keys}"/>'
        rows.append(f'<path d="{d(xs, ys)}" stroke-width="{1.1 + 1.9 * depth:.2f}" opacity="{0.4 + 0.55 * depth:.2f}">{motion}</path>')
    name, line = Type("rubik-latin-wght-normal.woff2", 500), Type("rubik-latin-wght-normal.woff2", 400)
    a, b = (SUN_X - 210) / W, (SUN_X + 210) / W
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {SEA_H}" width="{W}" height="{SEA_H}">
<defs>
<linearGradient id="w" gradientUnits="userSpaceOnUse" x1="0" x2="{W}" y1="0" y2="0"><stop stop-color="{c['sea']}" stop-opacity="0"/><stop offset=".07" stop-color="{c['sea']}"/><stop offset="{a:.3f}" stop-color="{c['far']}"/><stop offset="{(a + b) / 2:.3f}" stop-color="{c['glint']}"/><stop offset="{b:.3f}" stop-color="{c['far']}"/><stop offset=".94" stop-color="{c['sea']}"/><stop offset="1" stop-color="{c['sea']}" stop-opacity="0"/></linearGradient>
<linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop stop-color="{c['sun']}"/><stop offset="1" stop-color="{c['sun']}" stop-opacity=".55"/></linearGradient>
<clipPath id="h"><path d="M0 0H{W}V{HORIZON}H0z"/></clipPath>
</defs>
<circle cx="{SUN_X}" cy="{HORIZON - 34}" r="{SUN_R}" fill="url(#s)" clip-path="url(#h)"/>
<g fill="none" stroke="url(#w)" stroke-linejoin="round">{''.join(rows)}</g>
<path fill="{c['ink']}" d="{name.path('Eyal Rabinovich', 104, 58, 150, track=-2)}"/>
<path fill="{c['soft']}" d="{line.path('Image processing and web development', 40, 63, 218)}"/>
</svg>'''


def grain(rng, x, y, w, h, tone):
    out = []
    ys = np.linspace(y, y + h, 9)
    bow = rng.normal(0, 7)
    for gx in np.sort(rng.uniform(x + 6, x + w - 6, 17)):
        wob = np.cumsum(rng.normal(0, 1.1, 9)) + bow * np.sin(np.linspace(0, np.pi, 9))
        px = np.clip(gx + wob, x + 3, x + w - 3)
        out.append(f'<path d="{d(px, ys)}" stroke="{tone}" stroke-width="{rng.uniform(.8, 2.6):.1f}" opacity="{rng.uniform(.10, .34):.2f}"/>')
    return "".join(out)


def bar(i):
    name, note, semis, stain = BARS[i]
    face, lit, shade, ink = STAINS[stain]
    length = 664 * 2 ** (-semis / 24)     # a uniform bar's pitch goes as 1 / length squared
    w, x, y = 196, (BAR_W - 196) / 2, 8
    node = 0.224 * length                 # where a free bar does not move, so where it is pinned
    cx, mid = BAR_W / 2, y + length / 2
    label = Type("rubik-latin-wght-normal.woff2", 500).path(name, 46, 0, 16, "middle")
    # Hebrew reads right to left, glyphs are placed left to right
    syllable = Type("rubik-hebrew-wght-normal.woff2", 500).path(note[::-1], 50, cx, y + length - node / 2 + 22, "middle")
    pins = "".join(f'<circle cx="{cx}" cy="{p:.1f}" r="10" fill="{shade}"/><circle cx="{cx}" cy="{p - 1.5:.1f}" r="7" fill="#e9d9b4"/>' for p in (y + node, y + length - node) for cx in (x + 30, x + w - 30))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {BAR_W} {BAR_H}" width="{BAR_W}" height="{BAR_H}">
<defs><linearGradient id="f" x1="0" x2="1" y1="0" y2="0"><stop stop-color="{lit}"/><stop offset=".07" stop-color="{face}"/><stop offset=".9" stop-color="{face}"/><stop offset="1" stop-color="{shade}"/></linearGradient>
<clipPath id="c"><rect x="{x}" y="{y}" width="{w}" height="{length:.1f}" rx="16"/></clipPath></defs>
<rect x="{x}" y="{y + 9}" width="{w}" height="{length:.1f}" rx="16" fill="{shade}"/>
<rect x="{x}" y="{y}" width="{w}" height="{length:.1f}" rx="16" fill="url(#f)"/>
<g fill="none" clip-path="url(#c)">{grain(np.random.default_rng(40 + i), x, y, w, length, shade)}</g>
<path d="M{x + 16} {y + 1.5}h{w - 32}" stroke="{lit}" stroke-width="3" stroke-linecap="round"/>
{pins}
<path transform="translate({cx} {mid:.1f}) rotate(-90)" fill="{ink}" d="{label}"/>
<path fill="{ink}" opacity=".85" d="{syllable}"/>
</svg>'''


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for theme in THEMES:
        (OUT / f"sea-{theme}.svg").write_text(sea(theme, True))
        (OUT / f"sea-{theme}-still.svg").write_text(sea(theme, False))
    for i in range(len(BARS)):
        (OUT / f"bar-{i + 1}.svg").write_text(bar(i))
