from PIL import Image
from pathlib import Path
from collections import deque

img = Image.open(
    'public/assets/monsters.png'
).convert('RGBA')

img = img.resize((1728,864))

out = Path('public/assets/monsters')

monsters = {
    'rat': (108,191,36,26),
    'orc': (262,378,44,46),
    'skeleton': (448,561,42,46),
    'dragon': (634,752,76,64)
}

columns = [
    (146,241),
    (248,342),
    (349,443),
    (450,541)
]

def clean(art):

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

        if max(r,g,b)<45 or a==0:

            pixels[x,y]=(0,0,0,0)

            queue.extend([
                (x+1,y),(x-1,y),
                (x,y+1),(x,y-1)
            ])

    bounds = art.getbbox()

    return art.crop(bounds) if bounds else art

for name,(y1,y2,w,h) in monsters.items():

    sheet = Image.new(
        'RGBA',(320,80),(0,0,0,0)
    )

    for i,(x1,x2) in enumerate(columns):

        art = clean(
            img.crop((x1,y1,x2,y2))
        )

        ratio = min(
            w/art.width,
            h/art.height
        )

        art = art.resize((
            max(1,round(art.width*ratio)),
            max(1,round(art.height*ratio))
        ),Image.Resampling.NEAREST)

        x = i*80+(80-art.width)//2
        y = 76-art.height

        sheet.alpha_composite(art,(x,y))

    sheet.save(out/f'{name}.png')

    print('MONSTRO CRIADO:',name)

print('SPRITES V0.9 PRONTOS')
