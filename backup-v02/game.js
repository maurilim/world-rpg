const TILE=32;
const N=80;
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

const safe=(x,y)=>
 x>=35&&x<=45&&y>=35&&y<=45;

function tile(x,y){
 if(safe(x,y)||x===40||y===40)return 1;
 if((x-58)**2+(y-25)**2<60)return 2;
 return (x*13+y*17)%13===0?3:0;
}

const config={
 type:Phaser.AUTO,
 parent:'game',
 width:760,
 height:560,
 pixelArt:true,
 backgroundColor:'#34552b',
 scale:{
  mode:Phaser.Scale.FIT,
  autoCenter:Phaser.Scale.CENTER_BOTH
 },
 scene:{create,update}
};

new Phaser.Game(config);

function create(){
 scene=this;

 const map=this.add.graphics();

 for(let y=0;y<N;y++){
  for(let x=0;x<N;x++){

   let a=x*TILE,b=y*TILE;
   let t=tile(x,y);

   if(t===1){
    map.fillStyle(
     safe(x,y)?0x92958b:0xa18a5c
    );
    map.fillRect(a,b,32,32);

    if(safe(x,y)){
     map.lineStyle(1,0x74776e);
     map.strokeRect(a,b,32,32);
    }

   }else if(t===2){

    map.fillStyle(0x286b92);
    map.fillRect(a,b,32,32);
    map.lineStyle(1,0x69a9c1);
    map.lineBetween(a+5,b+12,a+23,b+12);

   }else{

    const colors=[
     0x426b30,0x456e32,0x3e652e
    ];

    map.fillStyle(colors[(x+y)%3]);
    map.fillRect(a,b,32,32);

    map.fillStyle(0x6c8b45);
    map.fillRect(a+7,b+18,3,5);

    if(t===3){
     map.fillStyle(0x62452b);
     map.fillRect(a+13,b+17,6,14);
     map.fillStyle(0x244b23);
     map.fillCircle(a+16,b+12,14);
     map.fillStyle(0x397336);
     map.fillCircle(a+13,b+9,10);
    }
   }
  }
 }

 const labels=[
  [40,37,'WORLD CITY'],
  [40,40,'TEMPLE'],
  [43,43,'MERCHANT'],
  [48,40,'HUNTING AREA'],
  [40,58,'DANGER ZONE']
 ];

 labels.forEach(([x,y,name])=>{
  this.add.text(x*32+16,y*32+16,name,{
   fontSize:'12px',
   color:'#ffe0a0',
   stroke:'#222',
   strokeThickness:3
  }).setOrigin(.5);
 });

 this.cameras.main.setBounds(
  0,0,N*TILE,N*TILE
 );

 this.cameras.main.centerOn(1296,1296);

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

  const colors={
   Knight:0x929ca5,
   Paladin:0x657d39,
   Sorcerer:0x97464b,
   Druid:0x497e75
  };

  g.fillStyle(0x332c27);
  g.fillRect(-8,10,6,6);
  g.fillRect(2,10,6,6);

  g.fillStyle(colors[p.cls]||0x929ca5);
  g.fillRect(-10,-5,20,16);

  g.fillStyle(0xe5b382);
  g.fillRect(-6,-15,12,11);

  g.fillStyle(0x62402a);
  g.fillRect(-7,-16,14,5);

  g.fillStyle(0xd8dce0);
  g.fillRect(12,-6,3,18);

  if(p.skull){
   g.fillStyle(
    p.skull==='red'?0xff2222:0xffffff
   );
   g.fillCircle(14,-16,5);
  }

 }else if(p.name==='Rat'){

  g.fillStyle(0x806044);
  g.fillEllipse(0,5,25,16);
  g.fillCircle(9,0,7);
  g.fillCircle(6,-6,4);
  g.fillStyle(0xff3333);
  g.fillCircle(12,-2,2);

  g.lineStyle(3,0x9e795e);
  g.lineBetween(-11,7,-17,13);

 }else if(p.name==='Orc'){

  g.fillStyle(0x507e32);
  g.fillRect(-10,-13,20,13);
  g.fillRect(-15,0,6,12);
  g.fillRect(9,0,6,12);
  g.fillStyle(0x63442b);
  g.fillRect(-12,0,24,15);

 }else if(p.name==='Skeleton'){

  g.fillStyle(0xe2dfcb);
  g.fillRect(-9,-14,18,13);
  g.fillRect(-2,0,4,14);
  g.fillRect(-10,2,20,3);
  g.fillRect(-8,7,16,3);
  g.fillRect(-8,13,5,5);
  g.fillRect(3,13,5,5);

  g.fillStyle(0x222222);
  g.fillRect(-6,-10,4,4);
  g.fillRect(2,-10,4,4);

 }else{

  g.fillStyle(0x234f25);
  g.fillTriangle(-20,-10,0,5,-20,16);
  g.fillTriangle(20,-10,0,5,20,16);

  g.fillStyle(0x478b38);
  g.fillEllipse(0,5,25,25);
  g.fillCircle(0,-10,10);

  g.fillStyle(0xffbb33);
  g.fillCircle(-4,-12,2);
  g.fillCircle(4,-12,2);
 }

 g.fillStyle(0x222222);
 g.fillRect(-15,-22,30,4);

 let ratio=Math.max(0,p.hp/p.maxHp);

 g.fillStyle(
  ratio>.5?0x44cc44:
  ratio>.25?0xffbb33:0xff3333
 );

 g.fillRect(-15,-22,30*ratio,4);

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

function renderMinimap(){

 const canvas=$('minimap');
 const ctx=canvas.getContext('2d');
 const size=canvas.width/N;

 const colors=[
  '#426b30','#a18a5c','#286b92','#244b23'
 ];

 for(let y=0;y<N;y++){
  for(let x=0;x<N;x++){
   ctx.fillStyle=colors[tile(x,y)];
   ctx.fillRect(x*size,y*size,size+.2,size+.2);
  }
 }

 for(const p of world.monsters){
  ctx.fillStyle='#ff4444';
  ctx.fillRect(p.x*size,p.y*size,3,3);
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
