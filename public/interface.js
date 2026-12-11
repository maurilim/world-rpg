
function togglePanel(id){
 document.getElementById(id)
  .classList.toggle('panelHidden');

 document.getElementById('layout')
  .classList.toggle(
   id==='leftPanel'?'hideLeft':'hideRight'
  );
}

function toggleChat(){
 document.getElementById('chatBox')
  .classList.toggle('collapsed');
}

function toggleFullscreen(){
 if(document.fullscreenElement){
  document.exitFullscreen();
 }else if(document.documentElement.requestFullscreen){
  document.documentElement.requestFullscreen()
   .catch(()=>{});
 }
}

function changeZoom(amount){
 if(typeof scene==='undefined'||!scene)return;

 const camera=scene.cameras.main;

 camera.setZoom(
  Math.max(1,Math.min(2.5,camera.zoom+amount))
 );
}

