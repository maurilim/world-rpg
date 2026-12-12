window.drawTerrain=function(scene){

 const W=window.WorldMap;
 const T=32;
 const CHUNK=16;
 const chunks=new Map();
 const waterChunks=new Map();

 // Animacao leve da superficie da agua
 scene.time.addEvent({
  delay:140,
  loop:true,
  callback:()=>{

   const time=scene.time.now/1000;

   for(const data of waterChunks.values()){

    const g=data.graphics;
    g.clear();

    for(const w of data.tiles){

     const phase=time*1.8+w.seed%19;

     const alpha=.08+
      (Math.sin(phase)+1)*.09;

     const offset=(Math.sin(phase)*5);

     g.fillStyle(0x9cd8e9,alpha);

     g.fillRect(
      w.x+5+offset,
      w.y+9,
      8,1
     );

     g.fillRect(
      w.x+17-offset,
      w.y+23,
      6,1
     );
    }
   }
  }
 });

 function drawChunk(cx,cy){

  const group=scene.add.container(0,0);
  group.setDepth(-10);
  const g=scene.add.graphics();
  const waterTiles=[];
  

  for(let y=cy*CHUNK;y<Math.min(W.N,(cy+1)*CHUNK);y++){
   for(let x=cx*CHUNK;x<Math.min(W.N,(cx+1)*CHUNK);x++){

    const a=x*T,b=y*T;
    const t=W.tile(x,y);
    const seed=Math.abs((x*73856093)^(y*19349663));


    let key='grass_'+(seed%4);

    if(t===1)
     key=W.safe(x,y)?'stone':'dirt_'+(seed%3);

    if(t===2){

     key='water_'+(seed%4);

     if(seed%3===0){
      waterTiles.push({
       x:a,y:b,seed:seed
      });
     }
    }

    if(t===4||t===5)
     key='stone';

    const image=scene.add.image(a,b,key);
    image.setOrigin(0);
    image.setDisplaySize(T,T);
    group.add(image);

    // Variacao natural da vegetacao
    if(t===0||t===3){

     const light=0.025+
      (Math.sin(x*.19)+Math.cos(y*.23)+2)*.018;

     g.fillStyle(0x172b10,light);
     g.fillRect(a,b,T,T);

     if(seed%5===0){
      g.fillStyle(0x45682d,.65);

      for(let i=0;i<3;i++){
       const px=a+5+((seed+i*7)%22);
       const py=b+7+((seed+i*11)%20);

       g.fillTriangle(
        px-2,py+4,
        px,py-3,
        px+2,py+4
       );
      }
     }

     if(seed%31===0){
      g.fillStyle(0xe6ce72,.9);
      g.fillCircle(a+9,b+12,1.5);
      g.fillCircle(a+14,b+16,1.5);
      g.fillStyle(0xf5ebdc,.9);
      g.fillCircle(a+12,b+10,1);
     }
    }

    // Transicoes das estradas
    if(t===1&&!W.safe(x,y)){

     const edges=[
      [0,-1],[1,0],[0,1],[-1,0]
     ];

     edges.forEach(([dx,dy],side)=>{

      const neighbor=W.tile(x+dx,y+dy);

      if(neighbor!==0&&neighbor!==3)return;

      for(let i=0;i<T;i+=2){

       const size=2+
        Math.abs(Math.sin((i+seed%17)*.45))*5;

       g.fillStyle(0x58773a,.65);

       if(side===0)
        g.fillRect(a+i,b,2,size);

       if(side===1)
        g.fillRect(a+T-size,b+i,size,2);

       if(side===2)
        g.fillRect(a+i,b+T-size,2,size);

       if(side===3)
        g.fillRect(a,b+i,size,2);
      }
     });
    }

    // Margens dos lagos
    if(t===2){

     const edges=[
      [0,-1],[1,0],[0,1],[-1,0]
     ];

     edges.forEach(([dx,dy],side)=>{

      if(W.tile(x+dx,y+dy)===2)return;

      for(let i=0;i<T;i+=2){

       const size=3+
        Math.abs(Math.sin((i+seed%13)*.4))*4;

       g.fillStyle(0x5da9a4,.35);

       if(side===0)
        g.fillRect(a+i,b,2,size+6);

       if(side===1)
        g.fillRect(a+T-size-6,b+i,size+6,2);

       if(side===2)
        g.fillRect(a+i,b+T-size-6,2,size+6);

       if(side===3)
        g.fillRect(a,b+i,size+6,2);

       g.fillStyle(0xa99c73,.85);

       if(side===0)
        g.fillRect(a+i,b,2,size);

       if(side===1)
        g.fillRect(a+T-size,b+i,size,2);

       if(side===2)
        g.fillRect(a+i,b+T-size,2,size);

       if(side===3)
        g.fillRect(a,b+i,size,2);
      }
     });
    }

    if(t===0&&seed%23===0){
     g.fillStyle(0xdac16c);
     g.fillCircle(a+12,b+18,2);
     g.fillStyle(0xe8e5ce);
     g.fillCircle(a+16,b+22,2);
    }

    if(t===5){

     g.fillStyle(0x55574e);
     g.fillRect(a,b,32,32);

     for(let j=0;j<4;j++){
      for(let i=0;i<2;i++){
       g.fillStyle(0x888b80);
       g.fillRect(a+i*16+1,b+j*8+1,14,6);
      }
     }

     g.fillStyle(0xb7b8aa);
     g.fillRect(a,b,32,5);

     g.fillStyle(0x66695e);
     g.fillRect(a,b+27,32,5);
    }

    if(t===6){

     g.fillStyle(0x51564e);
     g.fillTriangle(
      a,b+32,a+16,b+1,a+32,b+32
     );

     g.fillStyle(0x858a80);
     g.fillTriangle(
      a,b+32,a+16,b+1,a+16,b+32
     );

     g.fillStyle(0xc3c7bb);
     g.fillTriangle(
      a+10,b+13,a+16,b+1,a+22,b+13
     );
    }
   }
  }

  group.add(g);

  const rt=scene.add.renderTexture(
   cx*CHUNK*T,cy*CHUNK*T,
   CHUNK*T,CHUNK*T
  ).setOrigin(0).setDepth(-10);

  rt.draw(group,-cx*CHUNK*T,-cy*CHUNK*T);

  group.destroy(true);

  const trees=[];

  for(let y=cy*CHUNK;y<Math.min(W.N,(cy+1)*CHUNK);y++){
   for(let x=cx*CHUNK;x<Math.min(W.N,(cx+1)*CHUNK);x++){

    if(W.tile(x,y)!==3)continue;

    const seed=Math.abs((x*73856093)^(y*19349663));

    const types=[
     'tree_green',
     'tree_green',
     'tree_green',
     'tree_pine',
     'tree_fruit',
     'tree_autumn'
    ];

    const tree=scene.add.image(
     x*T+16,
     y*T+30,
     types[seed%types.length]
    );

    const shadow=scene.add.ellipse(
     x*T+20,
     y*T+25,
     42,19,
     0x14200e,.30
    );

    shadow.setDepth(-3);
    trees.push(shadow);

    tree.setOrigin(.5,1);
    tree.setScale(.78+(seed%25)/100);
    tree.setDepth(y*T+30);
    trees.push(tree);
   }
  }

  const chunkKey=cx+','+cy;

  if(waterTiles.length){

   const waterGraphics=scene.add.graphics();
   waterGraphics.setDepth(-9);

   waterChunks.set(chunkKey,{
    graphics:waterGraphics,
    tiles:waterTiles
   });
  }

  chunks.set(chunkKey,{
   destroy(){
    rt.destroy();
    trees.forEach(obj=>obj.destroy());

    const water=waterChunks.get(chunkKey);

    if(water){
     water.graphics.destroy();
     waterChunks.delete(chunkKey);
    }
   }
  });
 }


 let houseIndex=0;

 for(const h of W.buildings){

  const x=h.x*T;
  const y=h.y*T;
  const w=h.w*T;
  const height=h.h*T;

  const type=h.type==='temple'?
   'temple':
   h.type==='shop'?
   'shop':
   (houseIndex++%2===0?
    'house_large':'house_small');

  const key='building_'+type;

  const building=scene.add.image(
   x+w/2,y+height,key
  );

  building.setOrigin(.5,1);
  building.setDepth(y+height);

  const scale=Math.min(
   w/building.width,
   height/building.height
  );

  building.setScale(scale);

  const label=h.type==='temple'?
   'TEMPLE':
   h.type==='shop'?
   'MERCHANT':'HOUSE';

  scene.add.text(
   x+w/2,y+height+8,label,{
    fontSize:'12px',
    color:'#ffe3a4',
    stroke:'#222',
    strokeThickness:3
   }
  ).setOrigin(.5).setDepth(9000);
 }

 function refresh(){

  const cam=scene.cameras.main;
  const v=cam.worldView;
  const unit=CHUNK*T;

  const minX=Math.max(0,Math.floor(v.x/unit)-1);
  const minY=Math.max(0,Math.floor(v.y/unit)-1);

  const maxX=Math.min(
   Math.ceil(W.N/CHUNK)-1,
   Math.floor((v.x+v.width)/unit)+1
  );

  const maxY=Math.min(
   Math.ceil(W.N/CHUNK)-1,
   Math.floor((v.y+v.height)/unit)+1
  );

  const active=new Set();

  for(let y=minY;y<=maxY;y++){
   for(let x=minX;x<=maxX;x++){

    const key=x+','+y;
    active.add(key);

    if(!chunks.has(key))
     drawChunk(x,y);
   }
  }

  for(const [key,g] of chunks){
   if(!active.has(key)){
    g.destroy();
    chunks.delete(key);
   }
  }
 }

 scene.time.addEvent({
  delay:250,
  loop:true,
  callback:refresh
 });

 refresh();
};
