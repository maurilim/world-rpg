from PIL import Image
from pathlib import Path
import shutil

img = Image.open("public/assets/world-assets.png").convert("RGB")
img = img.resize((1536,1024))

out = Path("public/assets/tilesets")
backup = Path("backup-textures")

shutil.copytree(out, backup, dirs_exist_ok=True)

tiles = {
    "grass_0": (25,146,113,235),
    "grass_1": (121,146,210,235),
    "grass_2": (218,146,308,235),
    "grass_3": (316,146,409,235),
    "dirt_0": (25,245,113,333),
    "dirt_1": (121,245,210,333),
    "dirt_2": (25,245,113,333),
    "stone": (735,146,815,236),
    "water_0": (452,147,524,226),
    "water_1": (452,147,524,226),
    "water_2": (452,147,524,226),
    "water_3": (452,147,524,226),
    "wood": (915,246,989,328),
    "sand": (825,246,907,328)
}

for name, box in tiles.items():
    tile = img.crop(box)
    tile = tile.resize((32,32), Image.Resampling.NEAREST)
    tile.save(out / (name + ".png"))
    print("Criado:", name)

print("NOVAS ARTES INSTALADAS")
