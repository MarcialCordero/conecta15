"use strict";
(()=>{
const status=document.getElementById("visitStatus"),badge=document.getElementById("visitBadge");
if(!status||!badge)return;
// The URL of the published project identifies its real shared counter, not the visitor.
// No count is fabricated for local files, previews or unavailable networks.
const {protocol,hostname,pathname}=window.location;
if(protocol!=="https:"||!hostname.endsWith(".github.io")){status.textContent="Visitas · al publicar";return}
const siteKey=hostname+pathname.replace(/\/index\.html?$/i,"/").replace(/\/+$/,"");
const params=new URLSearchParams({view:"total",label:"Visitas",color:"287B76",labelColor:"214D51",style:"flat-square"});
status.textContent="Visitas · cargando…";
badge.referrerPolicy="no-referrer";
badge.addEventListener("load",()=>{badge.hidden=false;status.hidden=true},{once:true});
badge.addEventListener("error",()=>{badge.hidden=true;status.hidden=false;status.textContent="Visitas · no disponible"},{once:true});
badge.src="https://hits.sh/"+siteKey+".svg?"+params.toString();
})();
