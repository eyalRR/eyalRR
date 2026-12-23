"""Packs the frames from render.cjs into the animated WebPs the README shows. Needs Pillow."""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

FRAMES, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "assets"
LOOP, FPS = 8000, 12


def pack(job):
    name, files, times, quality, still = job
    images = [Image.open(FRAMES / f).convert("RGBA") for f in files]
    images[0].save(OUT / f"{name}.webp", save_all=True, append_images=images[1:], duration=times, loop=0, quality=quality, alpha_quality=80, method=4)
    images[still].save(OUT / f"{name}-still.webp", quality=88, method=6)
    return name, (OUT / f"{name}.webp").stat().st_size // 1024


if __name__ == "__main__":
    edge = [round(n * 1000 / FPS) for n in range(97)]
    beat = [b - a for a, b in zip(edge, edge[1:])]
    jobs = [(f"sea-{t}", [f"sea-{k}-{n:02}.png" for n in range(96)], beat, 58, 42) for k, t in enumerate(("light", "dark"))]
    for i in range(7):
        begin, ring = 400 + i * 500, [round(1000 / FPS)] * 17
        rest = f"bar-{i + 1}-00.png"
        jobs.append((f"bar-{i + 1}", [rest] + [f"bar-{i + 1}-{n:02}.png" for n in range(1, 18)] + [rest], [begin, *ring, LOOP - begin - sum(ring)], 82, 0))
    with ProcessPoolExecutor(4) as pool:
        for name, size in pool.map(pack, jobs):
            print(f"{name}: {size} KB")
