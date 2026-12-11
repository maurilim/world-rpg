from PIL import Image
from pathlib import Path
from collections import deque

img = Image.open(
    "public/assets/buildings.png"
).convert("RGBA")

img = img.resize((1536,1024))

out = Path("public/assets/buildings")
out.mkdir(parents=True, exist_ok=True)

buildings = {
    "temple": (30,92,434,397),
    "shop": (480,130,843,397),
    "house_large": (892,130,1226,397),
    "house_small": (1264,180,1515,397)
}

for name, box in buildings.items():

    art = img.crop(box)
    pixels = art.load()
    w,h = art.size

    queue = deque()
    visited = set()

    for x in range(w):
        queue.append((x,0))
        queue.append((x,h-1))

    for y in range(h):
        queue.append((0,y))
        queue.append((w-1,y))

    while queue:
        x,y = queue.popleft()

        if not (0<=x<w and 0<=y<h):
            continue

        if (x,y) in visited:
            continue

        visited.add((x,y))

        r,g,b,a = pixels[x,y]

        if max(r,g,b)<48:
            pixels[x,y]=(0,0,0,0)

            queue.extend([
                (x+1,y),(x-1,y),
                (x,y+1),(x,y-1)
            ])

    bounds = art.getbbox()

    if bounds:
        art = art.crop(bounds)

    art.thumbnail(
        (160,160),
        Image.Resampling.LANCZOS
    )

    art.save(out / f"{name}.png")

    print("Construção criada:",name)

print("CONSTRUCOES PREPARADAS")
