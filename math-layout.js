/* Keep full math readable; scale moderately before permitting horizontal scroll. */
(function(){
 const regions=[document.getElementById('question'),document.getElementById('answer')].filter(Boolean);
 let pending=false;
 function fit(){
  pending=false;
  for(const region of regions)for(const box of region.querySelectorAll('.equation-block')){
   const math=box.querySelector('math');if(!math||!box.clientWidth)continue;
   math.style.fontSize='';
   const available=box.clientWidth-8;
   const natural=math.getBoundingClientRect().width;
   if(natural>available&&available>0){const base=parseFloat(getComputedStyle(math).fontSize);math.style.fontSize=(base*Math.max(.76,available/natural))+'px'}
  }
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(fit)}}
 const observer=new MutationObserver(queue);regions.forEach(r=>observer.observe(r,{childList:true,subtree:true}));
 if('ResizeObserver'in window){const resize=new ResizeObserver(queue);regions.forEach(r=>resize.observe(r))}
 window.addEventListener('resize',queue);document.fonts?.ready.then(queue);queue();
})();
