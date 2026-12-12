from PIL import Image
from collections import deque

src=Image.open(
 'public/assets/characters/knight_base.png'
).convert('RGBA')

sheet=Image.new('RGBA',(320,256))

rows=[
 (80,184),
 (193,292),
 (302,405),
 (416,522)
]

cols=[
 (323,397),
 (424,500),
 (505,579),
 (585,658),
 (664,740)
]

for row,(y1,y2) in enumerate(rows):
 for col,(x1,x2) in enumerate(cols):

  im=src.crop((x1,y1,x2,y2))
  px=im.load()
  w,h=im.size

  queue=deque(
   [(x,0) for x in range(w)]+
   [(x,h-1) for x in range(w)]+
   [(0,y) for y in range(h)]+
   [(w-1,y) for y in range(h)]
  )

  seen=set()

  while queue:
   x,y=queue.popleft()

   if not(0<=x<w and 0<=y<h):
    continue

   if (x,y) in seen:
    continue

   seen.add((x,y))

   r,g,b,a=px[x,y]

   if a==0 or max(r,g,b)<55:
    px[x,y]=(0,0,0,0)

    queue.extend([
     (x-1,y),(x+1,y),
     (x,y-1),(x,y+1)
    ])

  bbox=im.getbbox()

  if bbox:
   im=im.crop(bbox)
   im.thumbnail(
    (56,58),
    Image.Resampling.NEAREST
   )

   sheet.alpha_composite(
    im,
    (
     col*64+(64-im.width)//2,
     row*64+60-im.height
    )
   )

sheet.save(
 'public/assets/characters/body/knight_walk.png'
)

print('NOVO KNIGHT - SPRITES CRIADOS')
