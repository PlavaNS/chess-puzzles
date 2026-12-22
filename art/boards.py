# python3 art/boards.py  ->  src/boards/<name>.webp (1024 px, whole 8x8 board) and <name>-s.webp (small preview)
import numpy as np, os
from PIL import Image, ImageFilter
N, S = 8, 128
rng = np.random.default_rng(404)

def noise(h, w, cells_y, cells_x, octaves=4):
    out = np.zeros((h, w), np.float32); amp = 1.0
    for o in range(octaves):
        g = rng.random((max(2, int(cells_y * 2**o)), max(2, int(cells_x * 2**o)))).astype(np.float32)
        out += amp * np.asarray(Image.fromarray(g).resize((w, h), Image.BICUBIC)); amp *= .5
    return (out - out.min()) / (out.max() - out.min())

rgb = lambda h: np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], np.float32)
mix = lambda a, b, t: rgb(a)[None, None] * (1 - t[..., None]) + rgb(b)[None, None] * t[..., None]

def wood(a, b, rings=9):
    warp = noise(S, S, 1.5, 2, 3); y = np.linspace(0, 1, S)[:, None] + rng.random() * 5
    ring = .5 + .5 * np.sin((y * rings + warp * 3) * 2 * np.pi * .6)
    fibre = noise(S, S, 60, 2, 2)
    return mix(a, b, np.clip(.55 * ring * .8 + .45 * fibre, 0, 1))

def marble(a, b, strength=.8):
    # soft clouds plus a few veins that fade in and out
    cloud, fade = noise(S, S, 2, 2, 5), noise(S, S, 2, 2, 2)
    d = rng.choice([-1, 1]); y, x = np.mgrid[0:1:S*1j, 0:1:S*1j].astype(np.float32); t = np.zeros((S, S), np.float32)
    for width in (.05, .018):
        line = np.abs(((x + d * y * .7 + (noise(S, S, 2, 2, 4) - .5) * .7 + rng.random()) % 1) - .5)
        t += np.exp(-(line / width) ** 2) * np.clip(fade * 1.6 - .35, 0, 1) * (.35 if width > .03 else .75)
    return mix(a, b, np.clip(strength * t + .4 * np.clip(cloud - .35, 0, 1), 0, 1))

def stone(a, b):
    return mix(a, b, np.clip(.55 * noise(S, S, 3, 3, 5) + .45 * rng.random((S, S)).astype(np.float32), 0, 1))

def metal(a, b):
    lines = noise(S, S, 64, 1, 1); shine = np.linspace(0, 1, S)[None] * np.ones((S, 1))
    return mix(a, b, np.clip(.4 * lines + .6 * np.abs(shine - .5) * 2, 0, 1).astype(np.float32))

BOARDS = {
    "oak": (lambda: wood("ecd3a4", "d9b57c"), lambda: wood("a9743f", "8a5a2c")),
    "rosewood": (lambda: wood("e6c39a", "d0a273"), lambda: wood("7b3a28", "54231a")),
    "ebony": (lambda: wood("d8c0a0", "c0a27c"), lambda: wood("54443a", "352a24")),
    "marble": (lambda: marble("f4f2ee", "b9b6b2"), lambda: marble("8d9298", "d3d6d9")),
    "emerald": (lambda: marble("f1f1e8", "bcc4b4"), lambda: marble("2f6b55", "8fbda8")),
    "onyx": (lambda: marble("d9d2c8", "a89c8c"), lambda: marble("4b4a50", "a99a80")),
    "slate": (lambda: stone("c3c8cc", "a9b0b6"), lambda: stone("6e7983", "56616b")),
    "steel": (lambda: metal("dfe4e9", "b4bdc7"), lambda: metal("7f8c9a", "5b6875")),
}
os.makedirs("src/boards", exist_ok=True)
for name, (light, dark) in BOARDS.items():
    im = np.zeros((N * S, N * S, 3), np.float32)
    for r in range(N):
        for c in range(N):
            im[r*S:(r+1)*S, c*S:(c+1)*S] = (light if (r + c) % 2 == 0 else dark)()
    im = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    im.save(f"src/boards/{name}.webp", quality=72, method=6)
    im.crop((0, 0, 4 * S, 2 * S)).resize((128, 64), Image.LANCZOS).save(f"src/boards/{name}-s.webp", quality=75)
    print(name, os.path.getsize(f"src/boards/{name}.webp"))
