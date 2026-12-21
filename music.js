"use strict";
(()=>{
const titles=["Bienvenida a CONECTA 15","Primer impulso","Ritmo de ideas","Puentes de luz","Energía positiva","Horizonte abierto","Encuentro de caminos","Pasos de creatividad","Luz de la mañana","Movimiento y color","Pausa brillante","Exploradores","Ideas que crecen","Nueva conexión","Misión posible","Meta alcanzada"];
const tracks=titles.map((name,i)=>name?{title:name,path:"assets/music/"+String(i).padStart(2,"0")+".mp3"}:null);
const $=id=>document.getElementById(id),audio=$("missionAudio"),toggle=$("musicToggle"),volume=$("musicVolume");
let current=0,enabled=true,ducked=false,token=0;
try{enabled=localStorage.getItem("conecta15-music-enabled")!=="false";const saved=localStorage.getItem("conecta15-music-volume");if(saved!==null&&Number.isFinite(Number(saved)))volume.value=String(Math.min(100,Math.max(0,Number(saved))))}catch{}
function save(){try{localStorage.setItem("conecta15-music-enabled",String(enabled));localStorage.setItem("conecta15-music-volume",volume.value)}catch{}}
function message(s){$("musicStatus").textContent=s}
function reflect(){
 let playing=!audio.paused&&enabled;
 toggle.textContent=playing?"Ⅱ Pausar música":"♫ Reproducir música";
 toggle.setAttribute("aria-pressed",String(playing));
 if(playing)message(ducked?"En silencio mientras Euler participa.":"Música de la misión");
 else if(!enabled)message("Música pausada.");
}
function setVolume(){
 try{audio.volume=Math.max(0,Math.min(1,Number(volume.value)/100));}catch{}
 audio.muted=ducked||Number(volume.value)===0;
}
function play(){
 if(!enabled||!tracks[current])return;
 const t=++token;setVolume();
 try{
  const result=audio.play();reflect();
  if(result?.then)result.then(()=>{if(t===token)reflect()}).catch(()=>{if(t===token){reflect();message("Pulsá Reproducir música para habilitar el audio.")}});
 }catch{message("Pulsá Reproducir música para habilitar el audio.")}
}
function pause(){token++;audio.pause();reflect()}
function select(i){
 if(i===current&&audio.getAttribute("src"))return;
 pause();current=i;const track=tracks[i];$("musicBox").hidden=!track;
 if(!track){audio.removeAttribute("src");audio.load();return}
 $("musicTitle").textContent=track.title+" · Instrumental";
 audio.src=track.path;audio.loop=true;audio.load();setVolume();
 if(enabled)play();else reflect();
}
toggle.addEventListener("click",()=>{
 // A failed automatic attempt should be recoverable with this explicit gesture.
 if(!audio.paused){enabled=false;pause();save()}
 else {enabled=true;save();play()}
});
volume.addEventListener("input",()=>{setVolume();save();reflect()});
audio.addEventListener("playing",reflect);
audio.addEventListener("pause",reflect);
audio.addEventListener("error",()=>{reflect();message("No se pudo cargar el audio. Extraé todos los archivos del ZIP y probá de nuevo.")});
window.addEventListener("pagehide",()=>{pause()});
window.addEventListener("pageshow",()=>{if(tracks[current]&&enabled)play()});
document.addEventListener("click",e=>{if(current===0&&enabled&&audio.paused&&!e.target.closest?.("#musicToggle"))play()});
window.ConectaMusic={select,duck(value){ducked=!!value;setVolume();reflect()},tracks};
setVolume();
})();
