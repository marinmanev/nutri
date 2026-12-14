// One small map API used by the route planner and the day history.
// Google Maps only (official Maps JavaScript API with the user's own key, saved in Map settings).
(function(){
const {S}=window.NA;
let gLoad=null,gFailed=false;
window.gm_authFailure=()=>{gFailed=true;window.dispatchEvent(new Event('gmfail'))};
const hasKey=()=>!!(S.gkey||'').trim();
function loadGoogle(){
  if(window.google&&google.maps)return Promise.resolve(true);
  if(!gLoad)gLoad=new Promise(res=>{
    window.__gmReady=()=>res(true);
    const s=document.createElement('script');
    s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(S.gkey.trim())+'&callback=__gmReady&v=weekly&language='+(window.LANG||'en');
    s.async=true;s.onerror=()=>res(false);document.head.appendChild(s);
    setTimeout(()=>res(!!(window.google&&google.maps)),15000);
  });
  return gLoad;
}

function googleMap(el,center,zoom){
  const g=google.maps,ll=([a,b])=>({lat:a,lng:b});
  const map=new g.Map(el,{center:ll(center),zoom,mapTypeControl:true,streetViewControl:false,fullscreenControl:false,gestureHandling:'greedy',clickableIcons:false});
  const iw=new g.InfoWindow();
  return{engine:'google',
    line:(pts,o)=>new g.Polyline({path:pts.map(ll),strokeColor:o.color,strokeWeight:o.weight||5,strokeOpacity:o.dash?0:(o.opacity||.9),map,
      icons:o.dash?[{icon:{path:'M 0,-1 0,1',strokeOpacity:1,scale:3},offset:'0',repeat:'14px'}]:null}),
    dot:(pt,o)=>{const m=new g.Marker({position:ll(pt),map,title:o.tip||'',
        icon:{path:g.SymbolPath.CIRCLE,scale:o.label!=null?12:(o.radius||8),fillColor:o.color,fillOpacity:1,strokeColor:'#fff',strokeWeight:3},
        label:o.label!=null?{text:String(o.label),color:'#fff',fontSize:'12px',fontWeight:'800'}:null});
      if(o.popup){m.__p=o.popup;m.addListener('click',()=>{iw.setContent(o.popup);iw.open({map,anchor:m})})}return m},
    here:(pt,old)=>{if(old){old.setPosition(ll(pt));return old}
      return new g.Marker({position:ll(pt),map,clickable:false,icon:{path:g.SymbolPath.CIRCLE,scale:8,fillColor:'#1c8fe0',fillOpacity:1,strokeColor:'#fff',strokeWeight:3}})},
    remove:h=>h&&h.setMap(null),
    fit:pts=>{if(!pts.length)return;const b=new g.LatLngBounds();pts.forEach(p=>b.extend(ll(p)));map.fitBounds(b,30);
      g.event.addListenerOnce(map,'idle',()=>{if(map.getZoom()>17)map.setZoom(17)})},
    view:(pt,z)=>{map.setCenter(ll(pt));map.setZoom(z||15)},
    open:h=>{if(h&&h.__p){iw.setContent(h.__p);iw.open({map,anchor:h})}},
    resize:()=>{}};
}

/** Shows a "Google Maps needs your key" box inside the map area. */
function placeholder(el,why){
  el.innerHTML=`<div class="mapmsg"><b>🗺️ Google Maps</b><span>${why}</span><button type="button" class="ghost">${T('⚙️ Open Map settings')}</button></div>`;
  el.querySelector('button').onclick=()=>{const s=document.getElementById('mapSet');s.scrollIntoView({behavior:'smooth',block:'start'});const k=document.getElementById('gkey');if(k)setTimeout(()=>k.focus(),500)};
}

/** Creates a map in element `el`. Returns a promise of the map object, or null (and a message in the map area). */
async function create(el,center,zoom){
  el.innerHTML='';
  if(!hasKey()){placeholder(el,T('Add your Google Maps API key in Map settings to see the map.'));return null}
  const ok=await loadGoogle();
  if(ok&&!gFailed){try{return googleMap(el,center,zoom)}catch(e){}}
  placeholder(el,navigator.onLine===false?T('No internet connection. Connect and open this page again.'):T('Google Maps did not load. Check your API key in Map settings.'));
  return null;
}

/** Walking route through waypoints [[lat,lon],...] with Google (Routes API, else Directions API). Returns {km, pts}. */
async function walkRoute(wps){
  if(!hasKey()||!await loadGoogle()||gFailed)throw new Error('nokey');
  const g=google.maps,ll=([a,b])=>({lat:a,lng:b});
  try{
    const {Route}=await g.importLibrary('routes');
    if(Route&&Route.computeRoutes){
      const {routes}=await Route.computeRoutes({origin:ll(wps[0]),destination:ll(wps[wps.length-1]),
        intermediates:wps.slice(1,-1).map(p=>({location:ll(p),via:true})),travelMode:'WALKING',fields:['path','distanceMeters']});
      if(routes&&routes.length&&routes[0].path&&routes[0].path.length){
        const r=routes[0];return{km:r.distanceMeters/1000,pts:r.path.map(p=>[typeof p.lat==='function'?p.lat():p.lat,typeof p.lng==='function'?p.lng():p.lng])};
      }
    }
  }catch(e){}
  const res=await new g.DirectionsService().route({origin:ll(wps[0]),destination:ll(wps[wps.length-1]),
    waypoints:wps.slice(1,-1).map(p=>({location:ll(p),stopover:false})),travelMode:g.TravelMode.WALKING});
  const r=res.routes[0];let m=0;r.legs.forEach(l=>m+=l.distance.value);
  return{km:m/1000,pts:r.overview_path.map(p=>[p.lat(),p.lng()])};
}

window.NMap={create,walkRoute,hasKey,googleFailed:()=>gFailed};
})();
