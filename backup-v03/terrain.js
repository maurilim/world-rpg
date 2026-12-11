window.drawTerrain=function(scene){

 const W=window.WorldMap;
 const T=32;
 const CHUNK=16;
 const chunks=new Map();

 function drawChunk(cx,cy){

  const g=scene.add.graphics();
  g.setDepth(-10);

  for(let y=cy*CHUNK;y<Math.min(W.N,(cy+1)*CHUNK);y++){
   for(let x=cx*CHUNK;x<Math.min(W.N,(cx+1)*CHUNK);x++){

    const a=x*T,b=y*T;
    const t=W.tile(x,y);
    const seed=Math.abs((x*73856093)^(y*19349663));

    const grass=[
     0x52763b,0x567b3e,
     0x4d7137,0x50743a
    ];

    g.fillStyle(grass[seed%4]);
    g.fillRect(a,b,T,T);

    if(t===0){

     for(let i=0;i<4;i++){
      const px=(seed+i*13)%27;
      const py=(seed+i*19)%27;

      g.fillStyle(0x76964c);
      g.fillRect(a+px,b+py,2,5);
     }

     if(seed%19===0){
      g.fillStyle(0xe4cc70);
      g.fillCircle(a+12,b+18,2);
      g.fillStyle(0xffffff);
      g.fillCircle(a+16,b+22,2);
     }
    }

    if(t===1){

     if(W.safe(x,y)){

      g.fillStyle(0x8e8b7d);
      g.fillRect(a,b,32,32);

      for(let j=0;j<4;j++){
       for(let i=0;i<2;i++){

        const shade=[
         0xaaa697,0x969487,0x9f9c90
        ];

        g.fillStyle(shade[(seed+i+j)%3]);
        g.fillRect(a+i*16+1,b+j*8+1,14,6);
       }
      }

     }else{

      g.fillStyle(0xa88e61);
      g.fillRect(a,b,32,32);

      g.fillStyle(0xc0a679);

      for(let i=0;i<5;i++){
       g.fillRect(
        a+(seed+i*7)%28,
        b+(seed+i*11)%28,
        3,2
       );
      }
     }
    }

    if(t===2){

     g.fillStyle(0x286c88);
     g.fillRect(a,b,32,32);

     g.fillStyle(0x438fa5);
     g.fillRect(a+4,b+8,15,2);
     g.fillRect(a+13,b+23,14,2);

     g.fillStyle(0x70b4c2);
     g.fillRect(a+8,b+8,6,1);
    }

    if(t===3){

     g.fillStyle(0x263b24,.5);
     g.fillEllipse(a+19,b+25,29,13);

     g.fillStyle(0x63452b);
     g.fillRect(a+13,b+15,7,15);

     g.fillStyle(0x254b29);
     g.fillCircle(a+16,b+12,15);

     g.fillStyle(0x376638);
     g.fillCircle(a+11,b+9,10);

     g.fillStyle(0x4d8040);
     g.fillCircle(a+19,b+8,9);

     g.fillStyle(0x64934a);
     g.fillCircle(a+13,b+5,5);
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

  chunks.set(cx+','+cy,g);
 }

 const houses=scene.add.graphics();
 houses.setDepth(-5);

 for(const h of W.buildings){

  const x=h.x*T;
  const y=h.y*T;
  const w=h.w*T;
  const height=h.h*T;

  houses.fillStyle(0x25291f,.4);
  houses.fillRect(x+5,y+8,w,height);

  houses.fillStyle(0xc4ae88);
  houses.fillRect(x,y,w,height);

  houses.fillStyle(0x7d6a50);
  houses.fillRect(x,y+height-8,w,8);

  const roof=h.type==='temple'?
   0x586c85:
   h.type==='shop'?0x536e43:0x954b35;

  houses.fillStyle(roof);
  houses.fillRect(x,y,w,height-38);

  for(let row=0;row<height-38;row+=8){
   for(let col=0;col<w;col+=16){

    houses.fillStyle(
     (row+col)%3===0?0xffffff:0x000000,
     .09
    );

    houses.fillRect(
     x+col+1,y+row+1,14,6
    );
   }
  }

  houses.fillStyle(0x332d25);
  houses.fillRect(x,y+height-42,w,6);

  houses.fillStyle(0x60432b);
  houses.fillRect(
   x+w/2-12,y+height-33,24,33
  );

  houses.fillStyle(0xa17b46);
  houses.fillRect(
   x+w/2-9,y+height-30,18,30
  );

  houses.fillStyle(0xd8ba64);
  houses.fillCircle(
   x+w/2+5,y+height-15,2
  );

  for(const wx of [x+20,x+w-40]){

   houses.fillStyle(0x5a4735);
   houses.fillRect(wx,y+height-30,20,19);

   houses.fillStyle(0x9bb8c0);
   houses.fillRect(wx+3,y+height-27,14,13);

   houses.fillStyle(0x5a4735);
   houses.fillRect(wx+9,y+height-27,2,13);
  }

  if(h.type==='temple'){

   houses.fillStyle(0xe4c568);
   houses.fillRect(x+w/2-5,y+25,10,48);
   houses.fillRect(x+w/2-20,y+39,40,10);
  }

  const label=h.type==='temple'?
   'TEMPLE':
   h.type==='shop'?'MERCHANT':'HOUSE';

  scene.add.text(
   x+w/2,y+height-48,label,{
    fontSize:'13px',
    color:'#ffe3a4',
    stroke:'#222',
    strokeThickness:3
   }
  ).setOrigin(.5).setDepth(-3);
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
