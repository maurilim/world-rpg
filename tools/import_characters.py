from PIL import Image
from pathlib import Path
from collections import deque

img = Image.open(
    "public/assets/characters.png"
).convert("RGBA")

img = img.resize((1536,1024))

out = Path("public/assets/characters")

classes = {
    "knight": [143,200,255,317],
    "paladin": [376,431,486,540],
    "sorcerer": [598,649,698,750],
    "druid": [807,858,907,956]
}

directions = ["south","west","east","north"]

columns = [383,474,530,587,643]

def remove_background(art):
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

    return art

for name, rows in classes.items():

    sheet = Image.new(
        "RGBA",(240,192),(0,0,0,0)
    )

    for row, cy in enumerate(rows):

        for frame, cx in enumerate(columns):

            art = img.crop((
                cx-25,cy-24,
                cx+25,cy+24
            ))

            art = remove_background(art)

            bounds = art.getbbox()

            if bounds:
                art = art.crop(bounds)

            art.thumbnail(
                (44,44),
                Image.Resampling.NEAREST
            )

            x = frame*48+(48-art.width)//2
            y = row*48+46-art.height

            sheet.alpha_composite(art,(x,y))

    sheet.save(out / f"{name}.png")

    print("Personagem criado:",name)

print("SPRITES V07 PREPARADOS")
