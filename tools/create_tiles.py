from PIL import Image, ImageDraw
from pathlib import Path
import random

random.seed(42)

folder = Path("public/assets/tilesets")
folder.mkdir(parents=True, exist_ok=True)

def texture(name, color, variation=15):
    img = Image.new("RGB", (32, 32))
    for y in range(32):
        for x in range(32):
            n = random.randint(-variation, variation)
            img.putpixel((x,y), tuple(
                max(0,min(255,c+n)) for c in color
            ))
    return img

def save(img,name):
    img.save(folder / (name+".png"))

for i in range(4):
    img = texture("grass",(67,98,44),12)
    d = ImageDraw.Draw(img)

    for j in range(25):
        x = random.randint(2,29)
        y = random.randint(3,29)
        d.line((x,y,x-1,y-3),fill="#354d29")
        d.line((x,y,x+2,y-2),fill="#78934b")

    save(img,"grass_"+str(i))

for i in range(3):
    img = texture("dirt",(137,111,76),16)
    d = ImageDraw.Draw(img)

    for j in range(15):
        x = random.randint(1,29)
        y = random.randint(1,29)
        d.point((x,y),fill="#c0a17a")
        d.point((x,y+1),fill="#71583d")

    save(img,"dirt_"+str(i))

img = texture("stone",(68,65,60),5)
d = ImageDraw.Draw(img)

for row in range(4):
    offset = -8 if row%2 else 0
    for x in range(offset,32,16):
        y = row*8
        c = random.randint(112,145)

        d.rectangle(
            (x+1,y+1,x+14,y+6),
            fill=(c,c-3,c-10)
        )
        d.line(
            (x+2,y+1,x+13,y+1),
            fill="#b3afa0"
        )
        d.line(
            (x+2,y+6,x+13,y+6),
            fill="#55534c"
        )

save(img,"stone")

for i in range(4):
    img = texture("water",(34,83,107),5)
    d = ImageDraw.Draw(img)

    for j in range(9):
        x = random.randint(0,22)
        y = random.randint(0,31)
        length = random.randint(3,9)

        d.line(
            (x,y,x+length,y),
            fill="#478fa3"
        )

    save(img,"water_"+str(i))

img = texture("wood",(113,76,44),10)
d = ImageDraw.Draw(img)

for y in range(0,32,8):
    d.line((0,y,31,y),fill="#49301f")
    d.line((0,y+1,31,y+1),fill="#b18451")

for i in range(20):
    x = random.randint(0,24)
    y = random.randint(0,31)
    d.line((x,y,x+7,y),fill="#815731")

save(img,"wood")

img = texture("sand",(188,166,112),12)
save(img,"sand")

print("TEXTURAS CRIADAS COM SUCESSO")
