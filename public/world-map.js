(function(root){
 const N=200;

 const buildings=[
  {x:92,y:92,w:5,h:5,type:'temple'},
  {x:104,y:92,w:5,h:5,type:'shop'},
  {x:92,y:104,w:5,h:5,type:'house'},
  {x:104,y:104,w:5,h:5,type:'house'}
 ];

 function safe(x,y){
  return x>=90&&x<=110&&y>=90&&y<=110;
 }

 function building(x,y){
  return buildings.find(b=>
   x>=b.x&&x<b.x+b.w&&
   y>=b.y&&y<b.y+b.h
  );
 }

 function tile(x,y){
  if(building(x,y))return 4;

  if(safe(x,y)){
   const wall=x===90||x===110||
              y===90||y===110;

   if(wall&&x!==100&&y!==100)return 5;
   return 1;
  }

  if(x===100||y===100||
     x===101||y===101)return 1;

  if((x-125)**2+(y-85)**2<130)
   return 2;

  if((x-45)**2+(y-150)**2<100)
   return 2;

  if(y<35&&x%7<4)return 6;

  const seed=Math.abs(
   (x*73856093)^(y*19349663)
  );

  if(seed%100<17)return 3;
  return 0;
 }

 function blocked(x,y){
  return x<0||y<0||x>=N||y>=N||
         tile(x,y)>=2;
 }

 const data={
  N,buildings,safe,tile,blocked
 };

 if(typeof module!=='undefined')
  module.exports=data;
 else
  root.WorldMap=data;

})(typeof window!=='undefined'?window:this);
