const TILE=32;
const N=WorldMap.N;
const $=id=>document.getElementById(id);

let socket;
let scene;
let me;
let myId;
let items={};
let world={players:[],monsters:[],corpses:[]};
let actors=new Map();
let cursors,keys;
let lastMove=0;
let lastUI='';
let lastBattle='';

const icons={
 Sword:'⚔️',
 Bow:'🏹',
 Staff:'🪄',
 Shield:'🛡️',
 Helmet:'🪖',
 Armor:'👕',
 Boots:'🥾',
 Health:'🧪',
 Mana:'💧'
};


const safe=WorldMap.safe;
const tile=WorldMap.tile;

const config={
 type:Phaser.AUTO,
 parent:'game',
 width:760,
 height:560,
 pixelArt:true,
 backgroundColor:'#34552b',
 scale:{
  mode:Phaser.Scale.RESIZE,
  autoCenter:Phaser.Scale.CENTER_BOTH
 },
 scene:{preload,create,update}
};

new Phaser.Game(config);


function preload(){

 for(const name of [
  'rat','orc','skeleton','dragon'
 ]){
  this.load.spritesheet(
   'monster_'+name,
   'assets/monsters/'+name+'.png?v=090',
   {frameWidth:80,frameHeight:80}
  );
 }

 for(const cls of [
  'knight','paladin','sorcerer','druid'
 ]){
  this.load.spritesheet(
   'char_'+cls,
   'assets/characters/'+cls+'.png?v=070',
   {frameWidth:48,frameHeight:48}
  );
 }

 for(const name of [
  'temple',
  'shop',
  'house_large',
  'house_small'
 ]){
  this.load.image(
   'building_'+name,
   'assets/buildings/'+name+'.png?v=060'
  );
 }

 for(const name of [
  'tree_green',
  'tree_autumn',
  'tree_fruit',
  'tree_pine',
  'tree_dead'
 ]){
  this.load.image(
   name,
   'assets/nature/'+name+'.png?v=053'
  );
 }

 this.load.setBaseURL('');
 this.load.setPath('');

 for(let i=0;i<4;i++){
  this.load.image('grass_'+i,
   'assets/tilesets/grass_'+i+'.png?v=053');
  this.load.image('water_'+i,
   'assets/tilesets/water_'+i+'.png?v=053');
 }

 for(let i=0;i<3;i++){
  this.load.image('dirt_'+i,
   'assets/tilesets/dirt_'+i+'.png?v=053');
 }

 for(const name of ['stone','wood','sand']){
  this.load.image(name,
   'assets/tilesets/'+name+'.png?v=053');
 }
}


function create(){

 for(const name of [
  'rat','orc','skeleton','dragon'
 ]){
  this.anims.create({
   key:'monster_walk_'+name,
   frames:this.anims.generateFrameNumbers(
    'monster_'+name,{
     start:0,end:3
    }
   ),
   frameRate:8,
   repeat:-1
  });
 }

 for(const cls of [
  'knight','paladin','sorcerer','druid'
 ]){
  for(let dir=0;dir<4;dir++){

   this.anims.create({
    key:cls+'_walk_'+dir,
    frames:this.anims.generateFrameNumbers(
     'char_'+cls,{
      start:dir*5+1,
      end:dir*5+4
     }
    ),
    frameRate:9,
    repeat:-1
   });
  }
 }



 scene=this;

 this.cameras.main.setZoom(1.5);

 this.input.on('wheel',(pointer,objects,dx,dy)=>{
  changeZoom(dy>0?-0.25:0.25);
 });




 drawTerrain(this);

 this.cameras.main.setBounds(
  0,0,N*TILE,N*TILE
 );

 this.cameras.main.centerOn(3216,3216);

 cursors=this.input.keyboard.createCursorKeys();
 keys=this.input.keyboard.addKeys('W,A,S,D');

 socket=io();

 socket.on('init',data=>{
  myId=data.id;
  items=data.items;
  lastUI='';
  lastBattle='';
  renderShop();
 });

 socket.on('world',data=>{
  world=data;
  renderWorld();
 });

 socket.on('stats',data=>{
  me=data;
  renderStats();
 });

 socket.on('notice',msg=>{
  $('notice').textContent=msg;
 });

 socket.on('chat',data=>{
  const line=document.createElement('div');
  line.textContent=data.name+': '+data.message;
  $('messages').appendChild(line);

  while($('messages').children.length>80)
   $('messages').firstChild.remove();

  $('messages').scrollTop=
   $('messages').scrollHeight;
 });

 socket.on('damage',d=>{
  floating(d.x,d.y,'-'+d.d,'#ff5555');
 });

 socket.on('effect',d=>{
  floating(d.x,d.y,'HEAL','#55ff88');
 });

 socket.on('disconnect',()=>{
  $('online').textContent='Desconectado';
 });

 this.input.on('pointerdown',(pointer,objects)=>{
  if(objects.length)return;

  const pos=this.cameras.main.getWorldPoint(
   pointer.x,pointer.y
  );

  socket.emit('walkTo',{
   x:Math.floor(pos.x/TILE),
   y:Math.floor(pos.y/TILE)
  });
 });

 bindControls();
}

function floating(x,y,value,color){
 const text=scene.add.text(
  x*TILE+16,y*TILE,value,{
   fontSize:'18px',
   color,
   stroke:'#000',
   strokeThickness:3
  }
 ).setOrigin(.5).setDepth(100);

 scene.tweens.add({
  targets:text,
  y:text.y-40,
  alpha:0,
  duration:900,
  onComplete:()=>text.destroy()
 });
}

function makeActor(id,kind){
 const g=scene.add.graphics();

 const name=scene.add.text(0,-29,'',{
  fontSize:'12px',
  color:'#fff',
  stroke:'#000',
  strokeThickness:3
 }).setOrigin(.5);

 const c=scene.add.container(0,0,[g,name]);

 c.setDepth(kind==='corpse'?2:5);
 c.setSize(32,32);
 c.setInteractive();

 c.on('pointerdown',(pointer,lx,ly,event)=>{
  event.stopPropagation();

  if(kind==='corpse')
   socket.emit('loot',id);
  else if(id!==myId)
   socket.emit('target',id);
 });

 const actor={c,g,name,kind};
 actors.set(id,actor);
 return actor;
}

function drawActor(a,p,kind){

 const g=a.g;
 g.clear();

 a.name.setText(
  kind==='corpse'?'Loot':p.name
 );

 if(kind==='corpse'){
  g.fillStyle(0x51352b);
  g.fillEllipse(0,6,29,17);
  g.fillStyle(0xd5b26c);
  g.fillCircle(5,2,5);
  return;
 }

 if(kind==='player'){


  const cls=String(p.cls||'Knight').toLowerCase();
  const key='char_'+cls;

  if(!a.sprite){

   a.sprite=scene.add.sprite(
    0,15,key,0
   );

   a.sprite.setOrigin(.5,1);
   a.sprite.setScale(1);

   a.c.addAt(a.sprite,0);

   a.direction=0;
   a.lastX=p.x;
   a.lastY=p.y;
   a.walkUntil=0;

   a.name.setY(-47);
  }

  if(a.sprite.texture.key!==key){
   a.sprite.stop();
   a.sprite.setTexture(key);
  }

  const dx=p.x-a.lastX;
  const dy=p.y-a.lastY;

  if(dx||dy){

   if(Math.abs(dx)>Math.abs(dy)){
    a.direction=dx<0?1:2;
   }else{
    a.direction=dy<0?3:0;
   }

   a.walkUntil=Date.now()+220;

   a.sprite.play(
    cls+'_walk_'+a.direction,true
   );
  }

  a.lastX=p.x;
  a.lastY=p.y;

  if(Date.now()>a.walkUntil){
   a.sprite.stop();
   a.sprite.setFrame(a.kind==='monster'?0:a.direction*5);
  }

  if(p.skull){
   g.fillStyle(
    p.skull==='red'?0xff2222:0xffffff
   );
   g.fillCircle(14,-16,5);
  }


 }else if(kind==='monster'){

  const name=String(p.name).toLowerCase();
  const key='monster_'+name;

  if(!a.sprite){

   a.sprite=scene.add.sprite(
    0,15,key,0
   );

   a.sprite.setOrigin(.5,1);
   a.c.addAt(a.sprite,0);

   a.lastX=p.x;
   a.lastY=p.y;
   a.walkUntil=0;
  }

  const dx=p.x-a.lastX;
  const dy=p.y-a.lastY;

  if(dx||dy){

   if(dx){
    const facesLeft=
     name==='dragon'||name==='skeleton';

    a.sprite.setFlipX(
     facesLeft?dx>0:dx<0
    );
   }

   a.walkUntil=Date.now()+260;

   a.sprite.play(
    'monster_walk_'+name,true
   );
  }

  a.lastX=p.x;
  a.lastY=p.y;

  if(Date.now()>a.walkUntil){
   a.sprite.stop();
   a.sprite.setFrame(0);
  }

  const heights={
   rat:26,
   orc:46,
   skeleton:46,
   dragon:64
  };

  a.barY=10-(heights[name]||46);
  a.name.setY(a.barY-10);

 }

 g.fillStyle(0x222222);
 g.fillRect(-15,kind==='player'?-37:(a.barY??-22),30,4);

 let ratio=Math.max(0,p.hp/p.maxHp);

 g.fillStyle(
  ratio>.5?0x44cc44:
  ratio>.25?0xffbb33:0xff3333
 );

 g.fillRect(-15,kind==='player'?-37:(a.barY??-22),30*ratio,4);

 if(me&&me.target===p.id){
  g.lineStyle(2,0xff2222);
  g.strokeRect(-16,-16,32,32);
 }
}

function renderWorld(){

 const active=new Set();

 const groups=[
  [world.corpses,'corpse'],
  [world.monsters,'monster'],
  [world.players,'player']
 ];

 for(const [list,kind] of groups){
  for(const p of list){


   if(me && p.id!==myId &&
      (Math.abs(p.x-me.x)>30 ||
       Math.abs(p.y-me.y)>22))continue;

   active.add(p.id);
 

   let a=actors.get(p.id);
   const x=p.x*TILE+16;
   const y=p.y*TILE+16;

   if(!a){
    a=makeActor(p.id,kind);
    a.c.setPosition(x,y);

    if(p.id===myId){
     scene.cameras.main.startFollow(
      a.c,true,.15,.15
     );
    }
   }

   if(a.tx!==x||a.ty!==y){

    a.tx=x;
    a.ty=y;

    scene.tweens.killTweensOf(a.c);

    if(Math.abs(a.c.x-x)>96||
       Math.abs(a.c.y-y)>96){
     a.c.setPosition(x,y);
    }else{
     scene.tweens.add({
      targets:a.c,x,y,duration:170
     });
    }
   }

   drawActor(a,p,kind);
  }
 }

 for(const [id,a] of actors){
  if(!active.has(id)){
   a.c.destroy();
   actors.delete(id);
  }
 }

 $('online').textContent=
  'Online: '+world.players.length;

 renderBattle();
 renderMinimap();
}

function renderStats(){

 if(!me)return;

 $('name').textContent=me.name;
 $('className').textContent=me.cls;
 $('level').textContent='Level: '+me.level;
 $('xp').textContent=
  'XP: '+me.xp+' / '+me.level*50;

 $('gold').textContent='Gold: '+me.gold;

 $('position').textContent=
  'X: '+me.x+' Y: '+me.y;

 $('zone').textContent=
  safe(me.x,me.y)?
  'Protection Zone':'Open PvP Zone';

 $('zone').style.color=
  safe(me.x,me.y)?'#8bd781':'#ff8866';

 $('hpText').textContent=
  me.hp+' / '+me.maxHp;

 $('manaText').textContent=
  me.mana+' / '+me.maxMana;

 $('hpBar').style.width=
  100*me.hp/me.maxHp+'%';

 $('manaBar').style.width=
  100*me.mana/me.maxMana+'%';

 $('skull').textContent=
  'Skull: '+(me.skull||'nenhum')+
  ' | Kills: '+me.kills;

 $('follow').classList.toggle(
  'selected',me.follow
 );

 $('classModal').style.display=
  me.chosen?'none':'flex';

 $('skills').textContent='';

 for(const [name,value] of Object.entries(me.skills)){
  const line=document.createElement('p');
  line.textContent=name+': '+value;
  $('skills').appendChild(line);
 }

 const signature=JSON.stringify([me.inv,me.eq]);

 if(signature!==lastUI){
  lastUI=signature;
  renderInventory();
 }

 renderBattle();
}

function slot(parent,item,label,action){

 const button=document.createElement('button');
 button.className='slot';

 const icon=document.createElement('strong');
 icon.textContent=icons[item]||'·';

 const text=document.createElement('small');
 text.textContent=label;

 button.append(icon,text);

 if(action)button.onclick=action;

 parent.appendChild(button);
}

function renderInventory(){

 $('equipment').textContent='';
 $('inventory').textContent='';

 for(const s of ['head','weapon','shield','body','feet']){

  const item=me.eq[s];

  slot(
   $('equipment'),
   item,
   item||s,
   item?()=>socket.emit('unequip',s):null
  );
 }

 for(const [item,count] of Object.entries(me.inv)){

  slot(
   $('inventory'),
   item,
   item+' x'+count,
   ()=>{
    if(['Health','Mana'].includes(item))
     socket.emit('potion',item);
    else
     socket.emit('equip',item);
   }
  );
 }
}

function renderShop(){

 $('shop').textContent='';

 for(const [name,data] of Object.entries(items)){

  const row=document.createElement('div');
  row.className='shopRow';

  const label=document.createElement('span');
  label.textContent=
   (icons[name]||'')+' '+name+' '+data.price+'g';

  const buy=document.createElement('button');
  buy.textContent='+';
  buy.onclick=()=>socket.emit('buy',name);

  const sell=document.createElement('button');
  sell.textContent='−';
  sell.onclick=()=>socket.emit('sell',name);

  row.append(label,buy,sell);
  $('shop').appendChild(row);
 }
}

function renderBattle(){

 if(!me)return;

 const nearby=[
  ...world.monsters,
  ...world.players.filter(p=>p.id!==myId)
 ].filter(p=>
  Math.max(
   Math.abs(p.x-me.x),
   Math.abs(p.y-me.y)
  )<=12
 );

 const signature=JSON.stringify(
  [me.target,nearby.map(p=>[p.id,p.hp])]
 );

 if(signature===lastBattle)return;
 lastBattle=signature;

 $('battle').textContent='';

 for(const p of nearby){

  const button=document.createElement('button');

  button.className='battleRow';

  if(me.target===p.id)
   button.classList.add('selected');

  button.textContent=
   p.name+' — '+p.hp+'/'+p.maxHp;

  button.onclick=()=>socket.emit('target',p.id);

  $('battle').appendChild(button);
 }
}


let minimapBase=null;

function renderMinimap(){

 const canvas=$('minimap');
 const ctx=canvas.getContext('2d');
 const size=canvas.width/N;

 if(!minimapBase){

  minimapBase=document.createElement('canvas');
  minimapBase.width=canvas.width;
  minimapBase.height=canvas.height;

  const bg=minimapBase.getContext('2d');

  const colors=[
   '#52763b','#a18a5c','#286b92',
   '#244b23','#954b35','#777777','#aaaaaa'
  ];

  for(let y=0;y<N;y++){
   for(let x=0;x<N;x++){
    bg.fillStyle=colors[tile(x,y)];
    bg.fillRect(x*size,y*size,size+.2,size+.2);
   }
  }
 }

 ctx.drawImage(minimapBase,0,0);

 for(const p of world.monsters){
  ctx.fillStyle='#ff4444';
  ctx.fillRect(p.x*size,p.y*size,2,2);
 }

 for(const p of world.players){
  ctx.fillStyle=p.id===myId?'#fff':'#55aaff';
  ctx.fillRect(p.x*size,p.y*size,4,4);
 }
}

function bindControls(){

 document.querySelectorAll('[data-class]')
 .forEach(b=>{
  b.onclick=()=>{
   socket.emit('chooseClass',b.dataset.class);
  };
 });

 document.querySelectorAll('[data-action]')
 .forEach(b=>{
  b.onclick=()=>{
   socket.emit(b.dataset.action,b.dataset.value);
  };
 });

 document.querySelectorAll('[data-dx]')
 .forEach(b=>{
  b.onclick=()=>{
   socket.emit('move',{
    dx:Number(b.dataset.dx),
    dy:Number(b.dataset.dy)
   });
  };
 });

 $('follow').onclick=()=>{
  socket.emit('follow');
 };

 $('chatForm').onsubmit=e=>{
  e.preventDefault();
  const input=$('chatInput');
  socket.emit('chat',input.value);
  input.value='';
 };

 $('chatInput').addEventListener('focus',()=>{
  scene.input.keyboard.enabled=false;
 });

 $('chatInput').addEventListener('blur',()=>{
  scene.input.keyboard.enabled=true;
 });

 window.addEventListener('keydown',e=>{

  if(document.activeElement===$('chatInput'))return;

  const actions={
   F1:['spell','heal'],
   F2:['spell','fire'],
   F3:['potion','Health'],
   F4:['potion','Mana']
  };

  if(actions[e.key]){
   e.preventDefault();
   socket.emit(...actions[e.key]);
  }
 });
}

function update(){

 for(const a of actors.values()){
  if(a.sprite && Date.now()>a.walkUntil){
   if(a.sprite.anims.isPlaying){
    a.sprite.stop();
    a.sprite.setFrame(a.kind==='monster'?0:a.direction*5);
   }
  }
 }


 if(!socket||!socket.connected||
    !me||!me.chosen)return;

 if(document.activeElement===$('chatInput'))return;

 if(Date.now()-lastMove<180)return;

 let dx=0,dy=0;

 if(cursors.left.isDown||keys.A.isDown)dx--;
 if(cursors.right.isDown||keys.D.isDown)dx++;
 if(cursors.up.isDown||keys.W.isDown)dy--;
 if(cursors.down.isDown||keys.S.isDown)dy++;

 if(dx||dy){
  socket.emit('move',{dx,dy});
  lastMove=Date.now();
 }
}
