from PIL import Image, ImageEnhance
from pathlib import Path
import shutil

img = Image.open(
    "public/assets/world-assets.png"
).convert("RGBA")

img = img.resize((1536,1024))

out = Path("public/assets/tilesets")
nature = Path("public/assets/nature")
nature.mkdir(parents=True, exist_ok=True)

shutil.copytree(
    out, "backup-tiles-v05",
    dirs_exist_ok=True
)

trees = {
    "tree_green": (184,490,338,674),
    "tree_autumn": (339,490,485,674),
    "tree_fruit": (485,489,621,674),
    "tree_pine": (622,473,750,674),
    "tree_dead": (1138,487,1264,674)
}

for name, box in trees.items():
    sprite = img.crop(box)

    pixels = sprite.load()

    for y in range(sprite.height):
        for x in range(sprite.width):
            r,g,b,a = pixels[x,y]

            if max(r,g,b)<38:
                pixels[x,y]=(0,0,0,0)

    sprite.thumbnail(
        (64,80),
        Image.Resampling.NEAREST
    )

    sprite.save(nature / (name+".png"))
    print("Arvore criada:",name)

tiles = {
    "grass": (26,147,112,234),
    "dirt": (26,246,112,334),
    "stone": (735,147,818,234),
    "water": (453,147,524,226)
}

for name, box in tiles.items():
    tile = img.crop(box).convert("RGB")

    tile = ImageEnhance.Color(tile).enhance(0.65)
    tile = ImageEnhance.Brightness(tile).enhance(0.85)

    tile = tile.resize(
        (32,32),
        Image.Resampling.NEAREST
    )

    if name == "stone":
        tile.save(out / "stone.png")
    else:
        count = 3 if name=="dirt" else 4

        for i in range(count):
            tile.save(out / f"{name}_{i}.png")

print("ARTES V05 PREPARADAS")
