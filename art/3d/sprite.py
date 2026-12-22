# python3 art/3d/sprite.py <dir with set-side+piece .png from scene.html> : adds a thin outline, writes src/pieces/3d-<set>.svg
import base64, io, sys
import numpy as np
from PIL import Image, ImageFilter
SIZE = 176
for name in ("gloss", "wood"):
    out = ""
    for side in "wb":
        for piece in "pnbrqk":
            im = Image.open(f"{sys.argv[1]}/{name}-{side}{piece}.png").convert("RGBA")
            a = im.getchannel("A")
            edge = a.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.5))
            line = Image.new("RGBA", im.size, {"w": (62, 44, 30, 0), "b": (8, 6, 6, 0)}[side])
            line.putalpha(edge)
            im = Image.alpha_composite(line, im).resize((SIZE, SIZE), Image.LANCZOS)
            buf = io.BytesIO(); im.save(buf, "WEBP", quality=84, method=6)
            out += f'<g id="{side}{piece}"><image width="40" height="40" href="data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}"/></g>'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">{out}</svg>'
    open(f"src/pieces/3d-{name}.svg", "w").write(svg); print(name, len(svg))
