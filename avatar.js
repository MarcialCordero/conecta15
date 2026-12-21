
"use strict";
const $=id=>document.getElementById(id), canvas=$("face"),ctx=canvas.getContext("2d"), base=$("avatarFallback");
let handLayer=null;let ready=false,mode="idle",start=0,last=0,open=0,round=0,word=null,wordAt=0,wordMs=0,speechIndex=0,utterance=null,recognition=null,voices=[],seq=0,audioCtx,analyser,bins,audioURL,blinkAt=0,nextBlink=2200;
const synth=window.speechSynthesis, phrase=()=>$("phrase").value.trim(), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const handMask=new Path2D("M 867 552 Q 870 502 921 506 L 952 525 Q 972 448 1028 439 Q 1067 435 1080 464 Q 1129 460 1137 510 Q 1174 520 1167 565 Q 1161 615 1060 679 L 1037 712 Q 989 725 932 689 L 899 669 L 871 601 Z");
const mouthMask=new Path2D("M 584 459 Q 606 439 628 443 Q 674 465 714 474 Q 762 471 812 445 L 818 464 Q 794 496 768 542 Q 746 575 711 576 Q 670 574 641 540 Q 616 506 602 480 Z");
const eyeLeft=new Path2D("M 514 334 Q 550 304 588 325 Q 626 344 641 394 L 628 414 Q 573 431 527 425 L 515 401 Z");
const eyeRight=new Path2D("M 720 304 Q 740 292 761 303 Q 783 324 790 352 L 780 364 Q 749 371 729 351 Z");
function clip(path,fn){ctx.save();ctx.clip(path);fn();ctx.restore()}
function drawMouth(amount,rounded){
 // Keep the white muzzle, cheeks and the original smile corners intact.
 clip(mouthMask,()=>{ctx.fillStyle="#fff";ctx.fillRect(580,437,242,145)});
 const a=clamp(amount),r=clamp(rounded),w=1-.42*r,cx=704,top=472;
 ctx.save();ctx.translate(cx,top);ctx.scale(w,1);ctx.translate(-cx,-top);
 const bottom=483+83*a;
 ctx.beginPath();ctx.moveTo(610,459);ctx.bezierCurveTo(635,474,667,485-6*r,706,485-6*r);ctx.bezierCurveTo(744,483-6*r,779,471,807,455);ctx.bezierCurveTo(786,482,767,Math.max(486,bottom-12),733,bottom);ctx.bezierCurveTo(705,bottom+6,668,bottom-5,646,Math.max(485,bottom-18));ctx.bezierCurveTo(627,Math.max(478,bottom-36),617,470,610,459);ctx.closePath();ctx.fillStyle="#0a090d";ctx.fill();
 if(a>.19){ctx.save();ctx.clip();ctx.beginPath();ctx.ellipse(694,bottom-10,42,12+10*a,-.04,0,Math.PI*2);ctx.fillStyle="#fa758d";ctx.fill();ctx.beginPath();ctx.moveTo(690,bottom-23);ctx.quadraticCurveTo(708,bottom-20,713,bottom-8);ctx.strokeStyle="#b94c65";ctx.lineWidth=2.4;ctx.stroke();ctx.restore()}
 ctx.restore();
}
function eyeBlink(v){
 if(v<.015)return;
 // The eyelid is painted only inside each lens, so glasses remain stationary.
 for(const [mask,x,y,w,h] of [[eyeLeft,510,312,138,116],[eyeRight,714,294,84,78]]){
  clip(mask,()=>{ctx.fillStyle="#fff";ctx.fillRect(x,y,w,h*v);ctx.fillRect(x,y+h*(1-v*.22),w,h*v*.24);
   if(v>.60){ctx.strokeStyle="#100d10";ctx.lineWidth=6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x+15,y+h*.57);ctx.quadraticCurveTo(x+w*.48,y+h*(.45+.12*(v-.6)),x+w-15,y+h*.57);ctx.stroke();}
  });
 }
}
function phoneme(){
 if(!word)return [0,0];const p=(performance.now()-wordAt)/wordMs;if(p>=1){word=null;return [0,0]}
 const c=word[Math.min(word.length-1,Math.floor(p*word.length))]||"";
 const shapes={a:[.88,0],e:[.56,0],i:[.31,0],o:[.72,.85],u:[.38,1],m:[0,0],p:[0,0],b:[0,0],f:[.22,0],v:[.22,0],s:[.20,0],t:[.28,0],d:[.32,0]};
 return shapes[c]||(/[a-zñ]/.test(c)?[.34,.12]:[0,0]);
}
function audioShape(){if(!analyser)return [0,0];analyser.getFloatTimeDomainData(bins);let power=0;for(const x of bins)power+=x*x;return [clamp((Math.sqrt(power/bins.length)-.008)*9),0.08]}
function animate(t){if(!ready)return;try{const dt=last?clamp((t-last)/1000,0,.1):.016;last=t;const elapsed=(t-start)/1000;
 if(mode==="demo"&&elapsed>3.5){mode="idle";$("status").textContent="En espera";$("subtitle").textContent="¡Listo para comenzar!";}
 let goal=mode==="speech"?phoneme():mode==="audio"?audioShape():[0,0];
 if(mode==="demo")goal=[.15+.45*Math.max(0,Math.sin(elapsed*5.2)),.12];
 const k=1-Math.exp(-dt*22);open+=(goal[0]-open)*k;round+=(goal[1]-round)*k;
 ctx.clearRect(0,0,1199,1312);ctx.drawImage(base,0,0);
 const wave=(mode==="demo"||mode==="speech")&&elapsed<2.5?Math.sin(elapsed*6.0)*.065*Math.sin(Math.PI*clamp(elapsed/2.5)):0;
 if(Math.abs(wave)>.001){
  if(!handLayer){handLayer=document.createElement("canvas");handLayer.width=1199;handLayer.height=1312;const h=handLayer.getContext("2d");h.clip(handMask);h.drawImage(base,0,0);}
  ctx.save();ctx.fillStyle="#fff";ctx.fill(handMask);
  // Deform only the wrist and hand, with zero displacement at the cuff.
  for(let y=435;y<729;y+=3){let f=clamp((700-y)/260);let dx=wave*245*f*f;ctx.drawImage(handLayer,860,y,320,3,860+dx,y,320,3);}
  ctx.restore();
 }
 // The original drawing appears exactly as supplied while loading; the resting mouth and eyelids use local overlays.
 drawMouth(open,round);
 if(t>nextBlink){blinkAt=t;nextBlink=t+2700+Math.random()*2400}
 const b=(t-blinkAt)/190;if(blinkAt&&b>=0&&b<1)eyeBlink(Math.sin(b*Math.PI));
 canvas.hidden=false;requestAnimationFrame(animate);
 }catch(err){console.warn("Euler: se conserva la ilustración estática.",err);ready=false;canvas.hidden=true;$("status").textContent="Vista estática";}}

const male=/\b(raul|raúl|jorge|pablo|diego|juan|carlos|daniel|antonio|miguel|rodrigo|luis|manuel|alvaro|álvaro|ricardo|jose|josé|andres|andrés|enrique|alejandro|male|masculino)\b/i;
const locale=v=>String(v.lang||"").replaceAll("_","-").toLowerCase();
const costaRica=v=>locale(v)==="es-cr";
const latino=v=>/^es-(mx|us|co|ar|cl|pe|ec|ve|pa|gt|hn|sv|ni|do|pr|uy|py|bo|419)$/.test(locale(v));
const knownMale=v=>male.test(v.name)||/\b(jorge|juan|carlos|andrés|federico|mateo|emilio|gerardo|jesús|tomás|gabriel|gonzalo|alfredo|rodrigo|marcelo|humberto|julio)\b/i.test(v.name);
const voiceRank=v=>costaRica(v)?(knownMale(v)?100:80):latino(v)?(knownMale(v)?65:40):knownMale(v)?25:10;
let chosenURI=null;
function describeVoice(){
 const choice=$("voice").value;const v=choice===""?null:voices[+choice];const exact=voices.some(costaRica);
 if(v&&costaRica(v))$("voiceNote").textContent="Voz costarricense (es-CR) seleccionada. "+(knownMale(v)?"Voz masculina sugerida.":"Comprobá que el timbre sea masculino.");
 else if(v)$("voiceNote").textContent=(exact?"Hay una voz de Costa Rica disponible; podés elegirla arriba. ":"No se detectó una voz costarricense en este equipo. ")+(latino(v)?"Estás usando una alternativa en español latino.":"Estás usando una voz alternativa en español.");
 else $("voiceNote").textContent=voices.length?(exact?"Elegí una voz costarricense y comprobá el timbre.":"No se detectó una voz costarricense. Elegí una alternativa masculina en español."):"No hay voces en español disponibles. Revisá las voces instaladas en tu dispositivo.";
}
function loadVoices(){
 if(!synth){$("voiceNote").textContent="Este navegador no ofrece síntesis de voz.";return;}
 voices=synth.getVoices().filter(v=>/^es(?:-|$)/i.test(locale(v))).sort((a,b)=>voiceRank(b)-voiceRank(a));
 $("voice").replaceChildren(new Option("Elegí una voz en español",""));
 voices.forEach((v,i)=>$("voice").append(new Option(v.name+" · "+(costaRica(v)?"Costa Rica (es-CR)":v.lang)+(knownMale(v)?" · masculina sugerida":""),String(i))));
 let n=chosenURI?voices.findIndex(v=>v.voiceURI===chosenURI):-1;
 if(n<0)n=voices.findIndex(v=>costaRica(v)&&knownMale(v));
 if(n<0)n=voices.findIndex(costaRica);
 if(n<0)n=voices.findIndex(v=>latino(v)&&knownMale(v));
 if(n<0)n=voices.findIndex(knownMale);
 if(n<0&&voices.length)n=0;
 $("voice").value=n>=0?String(n):"";
 $("speak").disabled=!voices.length;describeVoice();
}
$("voice").addEventListener("change",()=>{const v=voices[+$("voice").value];chosenURI=$("voice").value!==""&&v?v.voiceURI:null;describeVoice();});
synth?.addEventListener?.("voiceschanged",loadVoices);
function stop(){window.ConectaMusic?.duck(false);seq++;synth?.cancel();utterance=null;word=null;if(recognition){try{recognition.abort()}catch{}recognition=null;}if(!$("audio").paused)$("audio").pause();mode="idle";$("status").textContent="En espera";$("listen").textContent="🎙 Escuchar";}
$("stop").onclick=()=>{stop();$("subtitle").textContent="En espera."};
$("demo").onclick=()=>{stop();const old=$("phrase").value; $("phrase").value="¡Pura vida! Soy Euler, tu compañero de CONECTA quince, del profe Marcial Cordero. ¿Todo bien? Vamos a construir puentes matemáticos. ¡Dale, vos podés!";if($("voice").value!==""&&!$("speak").disabled){$("speak").click();$("phrase").value=old;}else{mode="demo";start=performance.now();$("status").textContent="Animación";$("subtitle").textContent="¡Pura vida! Soy Euler."; $("phrase").value=old;}};
$("speak").onclick=()=>{const text=phrase(),chosen=$("voice").value;if(!text||chosen===""||!voices[+chosen]){$("subtitle").textContent="Escribí un mensaje y elegí una voz en español.";return}
 stop();const my=++seq,voice=voices[+chosen],chunks=[];let remaining=text;
 while(remaining.length>200){let cut=remaining.lastIndexOf(". ",200);if(cut<85)cut=remaining.lastIndexOf(", ",200);if(cut<85)cut=remaining.lastIndexOf(" ",200);if(cut<1)cut=200;else if(/[.,]/.test(remaining[cut]))cut++;chunks.push(remaining.slice(0,cut).trim());remaining=remaining.slice(cut).trim()}if(remaining)chunks.push(remaining);
 window.ConectaMusic?.duck(true);let part=0;
 function nextChunk(){if(my!==seq)return;const text=chunks[part++];if(!text){window.ConectaMusic?.duck(false);mode="idle";word=null;utterance=null;$("status").textContent="En espera";return}
 const u=new SpeechSynthesisUtterance(text);utterance=u;u.voice=voice;u.lang=voice.lang;u.rate=.95;u.pitch=.94;
 const words=[...text.matchAll(/[\p{L}\p{N}]+/gu)];let wi=0,clock=0,msPerChar=73;
 function setWord(i){let m=words[i];if(!m){word=null;return}wi=i;word=m[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");wordAt=performance.now();wordMs=Math.max(100,word.length*msPerChar);clock=wordAt;$("subtitle").textContent=text;}
 u.onstart=()=>{if(my!==seq)return;window.ConectaMusic?.duck(true);mode="speech";start=performance.now();$("status").textContent="Hablando";setWord(0);};
 u.onboundary=e=>{if(my!==seq||e.name==="sentence")return;let idx=words.findIndex(m=>m.index<=e.charIndex&&m.index+m[0].length>e.charIndex);if(idx<0)idx=words.findIndex(m=>m.index>=e.charIndex);if(idx<0)return;if(idx>wi&&clock){const chars=words[idx].index-words[wi].index;const ms=(performance.now()-clock)/Math.max(1,chars);if(ms>30&&ms<140)msPerChar=.7*msPerChar+.3*ms;}setWord(idx)};
 u.onend=()=>{if(my===seq&&utterance===u){word=null;nextChunk()}};
 u.onerror=()=>{if(my===seq){window.ConectaMusic?.duck(false);mode="idle";word=null;$("status").textContent="En espera";$("subtitle").textContent="No se pudo reproducir esa voz. Elegí otra o cargá una grabación."}};
 synth.speak(u);
 // No invented lip motion: use word-boundary scheduling fallback if the browser omits events.
 function fallback(){if(my!==seq||utterance!==u||mode!=="speech")return;if(performance.now()-wordAt>wordMs+95&&wi+1<words.length)setWord(wi+1);setTimeout(fallback,80)}
 setTimeout(function waitStart(){if(my!==seq||utterance!==u)return;if(mode==="speech")fallback();else if(synth.speaking||synth.pending)setTimeout(waitStart,100)},100);
 }nextChunk();
};
$("audioFile").onchange=()=>{let f=$("audioFile").files[0];if(!f)return;stop();if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(f);$("audio").src=audioURL;$("subtitle").textContent="Audio listo. Pulsá reproducir."};
$("audio").addEventListener("play",async()=>{seq++;synth?.cancel();word=null;try{if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;audioCtx=new AC();analyser=audioCtx.createAnalyser();analyser.fftSize=1024;bins=new Float32Array(analyser.fftSize);const source=audioCtx.createMediaElementSource($("audio"));source.connect(analyser);analyser.connect(audioCtx.destination)}await audioCtx.resume();if(!$("audio").paused){mode="audio";start=performance.now();$("status").textContent="Hablando";$("subtitle").textContent="Reproduciendo tu grabación."}}catch(e){$("subtitle").textContent="El navegador no permite analizar el audio."}});
for(const ev of ["pause","ended"])$("audio").addEventListener(ev,()=>{if(mode==="audio"){mode="idle";$("status").textContent="En espera"}});
$("listen").onclick=()=>{if(recognition){stop();return}stop();const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){$("micStatus").textContent="Tu navegador no admite reconocimiento de voz. Probá Chrome o Edge.";return}const r=new R();recognition=r;r.lang="es-CR";r.interimResults=true;r.continuous=false;r.onstart=()=>{window.ConectaMusic?.duck(true);mode="listen";$("status").textContent="Escuchando";$("listen").textContent="■ Detener escucha";$("micStatus").textContent="Te escucho…"};r.onresult=e=>{const value=Array.from(e.results).map(x=>x[0].transcript).join(" ");$("transcript").textContent=value;$("query").value=value;$("micStatus").textContent="Consulta escuchada. Revisala y pulsá Enviar."};r.onerror=()=>{window.ConectaMusic?.duck(false);$("micStatus").textContent="No se pudo reconocer la voz. Revisá permisos y conexión."};r.onend=()=>{if(recognition===r){window.ConectaMusic?.duck(false);recognition=null;mode="idle";$("status").textContent="En espera";$("listen").textContent="🎙 Escuchar"}};try{r.start()}catch(e){recognition=null;$("micStatus").textContent="No se pudo iniciar el micrófono."}};
window.addEventListener("pagehide",stop);

/* Inicializar al final: todas las variables y funciones de voz existen aunque la imagen esté en caché. */
function beginAvatar(){
 if(ready||!ctx||!base.naturalWidth)return;
 try{ctx.drawImage(base,0,0,canvas.width,canvas.height);ready=true;canvas.hidden=false;requestAnimationFrame(animate)}
 catch(err){canvas.hidden=true;ready=false;console.warn("No se pudo iniciar la animación; la ilustración sigue visible.",err)}
}
base.addEventListener("load",beginAvatar,{once:true});
base.addEventListener("error",()=>{$("status").textContent="Imagen no disponible";canvas.hidden=true;});
if(base.complete&&base.naturalWidth)beginAvatar();
try{loadVoices()}catch(err){$("voiceNote").textContent="No se pudieron enumerar las voces. Recargá la página o probá otro navegador.";console.warn(err);}
