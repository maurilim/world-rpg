const express = require('express');
const http = require('http');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new (require('socket.io').Server)(server);

app.use(express.static(path.join(__dirname,'public')));
app.use('/phaser',express.static(path.join(__dirname,'node_modules/phaser/dist')));

const P = Object.create(null);
const M = Object.create(null);
const C = Object.create(null);
let seq = 0;
const {N,safe,tile,blocked} = require('./public/world-map.js');

const items = {
 Sword:{slot:'weapon',atk:7,price:25},
 Bow:{slot:'weapon',atk:5,price:25},
 Staff:{slot:'weapon',atk:4,price:25},
 Shield:{slot:'shield',def:3,price:20},
 Helmet:{slot:'head',def:2,price:20},
 Armor:{slot:'body',def:4,price:40},
 Boots:{slot:'feet',def:1,price:15},
 Health:{price:5},
 Mana:{price:5}
};

const classes = {
 Knight:[180,50,'Sword'],
 Paladin:[150,80,'Bow'],
 Sorcerer:[110,150,'Staff'],
 Druid:[120,140,'Staff']
};

const types = {
 Rat:[20,5,3,2],
 Orc:[70,25,12,8],
 Skeleton:[100,40,18,15],
 Dragon:[250,100,30,40]
};

const dist = (a,b) =>
 Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));

const roll = (a,b) =>
 a+Math.floor(Math.random()*(b-a+1));

function spawn(name,x,y){
 if(blocked(x,y)||safe(x,y))return;
 let id='m'+(++seq),t=types[name];
 M[id]={id,name,x,y,hx:x,hy:y,hp:t[0],maxHp:t[0]};
}


const regions = [
 {name:'Rat',count:45,x1:112,y1:90,x2:145,y2:120},
 {name:'Rat',count:25,x1:90,y1:112,x2:110,y2:135},
 {name:'Orc',count:60,x1:40,y1:65,x2:85,y2:135},
 {name:'Skeleton',count:55,x1:75,y1:140,x2:140,y2:185},
 {name:'Dragon',count:30,x1:65,y1:10,x2:145,y2:55}
];

for(const r of regions){
 let count=0;
 let attempts=0;

 while(count<r.count && attempts<r.count*20){
  attempts++;

  const x=roll(r.x1,r.x2);
  const y=roll(r.y1,r.y2);

  if(blocked(x,y)||safe(x,y))continue;

  if(Object.values(M).some(m=>m.x===x&&m.y===y))
   continue;

  spawn(r.name,x,y);
  count++;
 }
}

spawn('Rat',113,100);
spawn('Rat',116,100);
spawn('Rat',100,114);
spawn('Orc',85,100);
spawn('Skeleton',100,145);
spawn('Dragon',100,45);

function notice(p,msg){
 io.to(p.id).emit('notice',msg);
}

function add(p,item,n=1){
 p.inv[item]=(p.inv[item]||0)+n;
}

function take(p,item){
 if(!p.inv[item])return false;
 if(--p.inv[item]===0)delete p.inv[item];
 return true;
}

function step(p,dx,dy){
 if(!Number.isInteger(dx)||!Number.isInteger(dy))return false;
 if(Math.abs(dx)>1||Math.abs(dy)>1||(!dx&&!dy))return false;
 if(Date.now()-(p.last||0)<170)return false;

 let x=p.x+dx,y=p.y+dy;

 if(blocked(x,y))return false;
 if(dx&&dy&&(blocked(p.x+dx,p.y)||blocked(p.x,p.y+dy)))return false;

 p.x=x;
 p.y=y;
 p.last=Date.now();
 return true;
}

function toward(p,t){
 let dx=Math.sign(t.x-p.x);
 let dy=Math.sign(t.y-p.y);
 return step(p,dx,dy)||step(p,dx,0)||step(p,0,dy);
}

function hurt(t,d){
 t.hp=Math.max(0,t.hp-d);
 io.emit('damage',{x:t.x,y:t.y,d});
}

function respawn(p){
 p.x=100;
 p.y=100;
 p.hp=p.maxHp;
 p.mana=p.maxMana;
 p.xp=Math.floor(p.xp*.9);
 p.target=null;
 p.dest=null;
 notice(p,'Voce morreu e retornou ao templo.');
}

function kill(p,t){
 if(M[t.id]){
 let a=types[t.name];
 p.xp+=a[1];

 while(p.xp>=p.level*50){
 p.xp-=p.level*50;
 p.level++;
 p.maxHp+=10;
 p.maxMana+=5;
 p.hp=p.maxHp;
 }

 let id='c'+(++seq);

 C[id]={
 id,x:t.x,y:t.y,name:t.name,
 gold:a[3],
 item:Math.random()<.35?Object.keys(items)[roll(0,8)]:null,
 owner:p.id,
 until:Date.now()+60000
 };

 delete M[t.id];
 setTimeout(()=>spawn(t.name,t.hx,t.hy),15000);

 }else{
 if(!t.skull){
 p.kills++;
 p.skull=p.kills>=3?'red':'white';
 p.skullUntil=Date.now()+(p.kills>=3?900000:300000);
 }
 respawn(t);
 }
 p.target=null;
}

function attack(p,t,magic=false){
 if(!t||t.id===p.id)return;

 let range=magic?5:p.cls==='Paladin'?4:1;
 if(dist(p,t)>range)return;

 if(P[t.id]&&(safe(p.x,p.y)||safe(t.x,t.y)))return;

 if(P[t.id]&&!p.skull&&!t.skull){
 p.skull='white';
 p.skullUntil=Date.now()+300000;
 }

 let skill=magic?'Magic':p.cls==='Paladin'?'Distance':'Sword';
 p.skills[skill]++;

 let d=roll(4,9)+p.level+
 Math.floor(p.skills[skill]/10)+
 (items[p.eq.weapon]?.atk||0)+(magic?15:0);

 if(P[t.id]){
 d=Math.max(1,d-Object.values(t.eq).reduce(
 (a,i)=>a+(items[i]?.def||0),0));
 }

 io.emit('combatFX',{
  sx:p.x,sy:p.y,
  tx:t.x,ty:t.y,
  type:magic?'fire':
   p.cls==='Paladin'?'arrow':
   p.cls==='Sorcerer'?'arcane':
   p.cls==='Druid'?'nature':'sword'
 });

 hurt(t,d);
 if(!t.hp)kill(p,t);
}

function snapshot(){
 io.emit('world',{
 players:Object.values(P).map(({inv,eq,skills,...p})=>p),
 monsters:Object.values(M),
 corpses:Object.values(C)
 });

 for(const p of Object.values(P)){
 io.to(p.id).emit('stats',p);
 }
}

io.on('connection',socket=>{

 const p=P[socket.id]={
  id:socket.id,
  name:'Player '+(++seq),
  cls:'Knight',
  x:100,y:100,
  hp:180,maxHp:180,
  mana:50,maxMana:50,
  level:1,xp:0,gold:20,
  kills:0,skull:null,
  skullUntil:0,
  target:null,dest:null,
  follow:false,last:0,
  chosen:false,
  inv:{Health:5,Mana:5},
  eq:{weapon:'Sword'},
  skills:{
   Sword:10,Distance:10,
   Magic:1,Shielding:10
  }
 };

 socket.emit('init',{
  id:socket.id,
  size:N,
  items,classes
 });

 socket.on('chooseClass',name=>{
  if(p.chosen||!Object.hasOwn(classes,name))return;
  const c=classes[name];
  p.cls=name;
  p.hp=p.maxHp=c[0];
  p.mana=p.maxMana=c[1];
  p.eq.weapon=c[2];
  p.chosen=true;
  notice(p,'Classe escolhida: '+name);
 });

 socket.on('move',data=>{
  if(!data)return;
  p.dest=null;
  p.follow=false;
  step(p,data.dx,data.dy);
 });

 socket.on('walkTo',data=>{
  if(!data)return;
  const {x,y}=data;
  if(!Number.isInteger(x)||!Number.isInteger(y))return;
  if(blocked(x,y))return;
  p.dest={x,y};
  p.follow=false;
 });

 socket.on('target',id=>{
  if(typeof id!=='string')return;
  if(p.target===id){
   p.target=null;
   return;
  }
  const t=M[id]||P[id];
  if(!t||t.id===p.id||dist(p,t)>12)return;

  if(P[id]&&(safe(p.x,p.y)||safe(t.x,t.y))){
   notice(p,'Protection Zone: PvP bloqueado.');
   return;
  }

  p.target=id;
 });

 socket.on('follow',()=>{
  p.follow=!p.follow;
  p.dest=null;
  notice(p,p.follow?'Follow ativado':'Follow desativado');
 });

 socket.on('loot',id=>{
  const c=C[id];
  if(!c||dist(p,c)>1)return;

  if(c.owner!==p.id&&Date.now()<c.until-45000){
   notice(p,'Este loot pertence a outro jogador.');
   return;
  }

  p.gold+=c.gold;
  if(c.item)add(p,c.item);

  notice(p,'Loot: '+c.gold+' gold'+
   (c.item?' e '+c.item:''));

  delete C[id];
 });

 socket.on('equip',item=>{
  if(typeof item!=='string')return;
  const a=items[item];
  if(!a||!a.slot||!p.inv[item])return;

  if(p.eq[a.slot])add(p,p.eq[a.slot]);

  take(p,item);
  p.eq[a.slot]=item;
  notice(p,item+' equipado.');
 });

 socket.on('unequip',slot=>{
  if(!Object.hasOwn(p.eq,slot))return;
  add(p,p.eq[slot]);
  delete p.eq[slot];
 });

 socket.on('potion',item=>{
  if(!['Health','Mana'].includes(item))return;
  if(Date.now()-(p.lastPotion||0)<1000)return;
  if(!take(p,item)){
   notice(p,'Voce nao possui esta pocao.');
   return;
  }

  p.lastPotion=Date.now();

  if(item==='Health')
   p.hp=Math.min(p.maxHp,p.hp+60);
  else
   p.mana=Math.min(p.maxMana,p.mana+50);
 });

 socket.on('spell',spell=>{
  if(!['heal','fire'].includes(spell))return;
  if(Date.now()-(p.lastSpell||0)<1500)return;

  let cost=spell==='heal'?20:30;

  if(p.mana<cost){
   notice(p,'Mana insuficiente.');
   return;
  }

  if(spell==='fire'){
   const t=M[p.target]||P[p.target];
   if(!t||dist(p,t)>5)return;
   if(P[t.id]&&(safe(p.x,p.y)||safe(t.x,t.y)))return;
   p.mana-=cost;
   attack(p,t,true);
  }else{
   p.mana-=cost;
   p.hp=Math.min(p.maxHp,p.hp+50);
   p.skills.Magic++;
   io.emit('effect',{x:p.x,y:p.y,type:'heal'});
  }

  p.lastSpell=Date.now();
 });

 socket.on('buy',item=>{
  if(!safe(p.x,p.y))return;
  if(!Object.hasOwn(items,item))return;
  let price=items[item].price;

  if(p.gold<price){
   notice(p,'Gold insuficiente.');
   return;
  }

  p.gold-=price;
  add(p,item);
  notice(p,'Comprou '+item);
 });

 socket.on('sell',item=>{
  if(!safe(p.x,p.y))return;
  if(!Object.hasOwn(items,item))return;
  if(!take(p,item))return;

  p.gold+=Math.floor(items[item].price/2);
  notice(p,'Vendeu '+item);
 });

 socket.on('chat',message=>{
  if(typeof message!=='string')return;
  if(Date.now()-(p.lastChat||0)<800)return;

  message=message.trim().slice(0,180);
  if(!message)return;

  p.lastChat=Date.now();

  io.emit('chat',{
   name:p.name,
   message
  });
 });

 socket.on('disconnect',()=>{
  delete P[socket.id];
  snapshot();
 });

 snapshot();
});

setInterval(()=>{

 for(const p of Object.values(P)){

  if(p.skull&&Date.now()>p.skullUntil){
   p.skull=null;
   p.kills=0;
  }

  const t=M[p.target]||P[p.target];

  if(p.target&&(!t||dist(p,t)>15))
   p.target=null;

  if(p.follow&&t&&dist(p,t)>1){
   if(!(P[t.id]&&safe(t.x,t.y)))
    toward(p,t);
  }else if(p.dest){
   if(p.x===p.dest.x&&p.y===p.dest.y)
    p.dest=null;
   else
    toward(p,p.dest);
  }
 }

 snapshot();

},200);

setInterval(()=>{

 for(const p of Object.values(P)){
  const t=M[p.target]||P[p.target];
  if(t)attack(p,t);
 }


 for(const m of Object.values(M)){

  const targets=Object.values(P)
   .filter(p=>!safe(p.x,p.y)&&
    dist(p,m)<=1&&
    dist(p,{x:m.hx,y:m.hy})<=12)
   .sort((a,b)=>dist(a,m)-dist(b,m));

  const p=targets[0];

  if(!p)continue;

  const defense=Object.values(p.eq)
   .reduce((a,i)=>a+(items[i]?.def||0),0);

  const damage=Math.max(1,
   roll(1,types[m.name][2])-defense);

  if(p.eq.shield)p.skills.Shielding++;

  io.emit('combatFX',{
   sx:m.x,sy:m.y,
   tx:p.x,ty:p.y,
   type:'monster'
  });

  hurt(p,damage);

  if(!p.hp)respawn(p);
 }

 for(const [id,c] of Object.entries(C)){
  if(Date.now()>c.until)delete C[id];
 }

 snapshot();

},1000);

setInterval(()=>{
 for(const p of Object.values(P)){
  p.hp=Math.min(p.maxHp,p.hp+3);
  p.mana=Math.min(p.maxMana,p.mana+5);
 }
},3000);


// MOVIMENTACAO INDEPENDENTE DOS MONSTROS

setInterval(()=>{

 const players=Object.values(P);

 for(const m of Object.values(M)){

  const targets=players
   .filter(p=>!safe(p.x,p.y)&&
    dist(p,m)<=6&&
    dist(p,{x:m.hx,y:m.hy})<=12)
   .sort((a,b)=>dist(a,m)-dist(b,m));

  const p=targets[0];

  if(!p){

   if(m.x!==m.hx||m.y!==m.hy){
    toward(m,{x:m.hx,y:m.hy});
   }

   continue;
  }

  if(dist(m,p)>1){

   const oldX=m.x;
   const oldY=m.y;

   toward(m,p);

   if(safe(m.x,m.y)){
    m.x=oldX;
    m.y=oldY;
   }
  }
 }

},300);

const PORT=process.env.PORT||3000;

server.listen(PORT,'0.0.0.0',()=>{
 console.log('WORLD RPG V0.3 - PORTA '+PORT);
});
