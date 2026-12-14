// Route planner: random walking/running routes from where you are and back, on a map.
// Routes and map: Google Maps only (see maps.js).
(function(){
const {S,save,r,NATIVE,ask}=window.NA;
const $=id=>document.getElementById(id);
const KMS=[1,2,3,4,5,6,7,8,9,10,15,21,42];
const SPEED={walk:5,run:9.5},MET={walk:3.5,run:9.8};
if(!S.rtType)S.rtType='walk';if(!S.rtKm)S.rtKm=5;if(!S.rtMode)S.rtMode='loop';
let map=null,mapP=null,here=null,hereMk=null,planLine=null,startMk=null,liveLine=null,livePts=[],livePoll=null,busy=false;

/* ---------- geometry ---------- */
const R=6371,rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
function dest([la,lo],brg,km){
  const d=km/R,b=rad(brg),p1=rad(la),l1=rad(lo);
  const p2=Math.asin(Math.sin(p1)*Math.cos(d)+Math.cos(p1)*Math.sin(d)*Math.cos(b));
  const l2=l1+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p1),Math.cos(d)-Math.sin(p1)*Math.sin(p2));
  return[deg(p2),deg(l2)];
}
function thin(pts,max){if(pts.length<=max)return pts;const s=pts.length/max,o=[];for(let i=0;i<max;i++)o.push(pts[Math.floor(i*s)]);o.push(pts[pts.length-1]);return o}

/* ---------- routing ---------- */
function waypoints(start,D,mode,brg,f){
  if(mode==='back')return[start,dest(start,brg,D/2/f),start];
  const rho=D/(2*Math.PI*f),c=dest(start,brg,rho),back=(brg+180)%360,n=D>6?4:3,w=[start];
  for(let i=1;i<=n;i++)w.push(dest(c,back+360*i/(n+1)+(Math.random()*20-10),rho));
  w.push(start);return w;
}
async function makeRoute(){
  if(busy)return;
  if(!NMap.hasKey()){info(T('🗺️ Routes use Google Maps. Add your Google Maps API key in Map settings (at the bottom of this page).'));return}
  if(!here){info(T('📡 Finding where you are… (allow location and go outside if it takes long)'));locate();return}
  busy=true;$('rtGo').disabled=true;
  const D=S.rtKm,mode=S.rtMode,brg=Math.random()*360;
  let f=1.25,best=null;
  try{
    for(let i=0;i<5;i++){
      info(T(mode==='loop'?'🎲 Finding a {0} km loop route… (try {1})':'🎲 Finding a {0} km there-and-back route… (try {1})',D,i+1));
      const rt=await NMap.walkRoute(waypoints(here,D,mode,brg,f));
      if(!best||Math.abs(rt.km-D)<Math.abs(best.km-D))best=rt;
      if(Math.abs(rt.km-D)/D<.08)break;
      f=f*rt.km/D;
    }
    S.rt={type:S.rtType,km:D,mode,dist:best.km,pts:thin(best.pts,700),at:Date.now()};save();
    drawPlan(true);
  }catch(e){info(best?'':T('⚠️ Google could not make a route. Check your internet, and in Google Cloud turn on "Routes API" (or "Directions API") for your key.'));
    if(best){S.rt={type:S.rtType,km:D,mode,dist:best.km,pts:thin(best.pts,700),at:Date.now()};save();drawPlan(true)}}
  busy=false;$('rtGo').disabled=false;
}

/* ---------- map ---------- */
function ensureMap(){
  if(!mapP)mapP=NMap.create($('map'),here||[42.6977,23.3219],here?15:12).then(m=>{map=m;
    if(!m)info(NMap.hasKey()?T('⚠️ Google Maps did not load. Check your internet and your API key in Map settings.'):T('🗺️ Add your Google Maps API key in Map settings (at the bottom of this page) to plan routes.'));
    return m});
  return mapP;
}
function info(t){$('rtInfo').textContent=t}
function drawPlan(fit){
  if(!map)return;
  [planLine,startMk].forEach(x=>map.remove(x));planLine=startMk=null;
  const rt=S.rt;
  $('rtStart').hidden=!rt;$('rtGmaps').hidden=!rt;
  if(!rt){info(here?T('Choose a distance and tap "New random route".'):T('Tap "New random route" to find a route from where you are.'));return}
  planLine=map.line(rt.pts,{color:'#1c8fe0',weight:6,opacity:.85});
  startMk=map.dot(rt.pts[0],{color:'#1fa971',tip:T('Start & finish')});
  if(fit)map.fit(rt.pts);
  const kg=+S.w||75,min=rt.dist/SPEED[rt.type]*60,kc=MET[rt.type]*3.5*kg/200*min;
  info(T('{0} · {1} km {2} · ≈ {3}{4} min · ≈ {5} kcal. Green dot = start and finish.',rt.type==='run'?T('🏃 Run'):T('🚶 Walk'),rt.dist.toFixed(2),rt.mode==='loop'?T('loop'):T('there & back'),Math.floor(min/60)?Math.floor(min/60)+' '+T('h')+' ':'',Math.round(min%60),r(kc)));
}
function showHere(){
  if(!map||!here)return;
  hereMk=map.here(here,hereMk);
  if(!S.rt&&!liveLine)map.view(here,15);
}

/* ---------- open in the Google Maps app ---------- */
function gmapsUrl(rt){
  const p=rt.pts,f=x=>x[0].toFixed(6)+','+x[1].toFixed(6);
  const idx=rt.mode==='back'?[.5]:[.25,.5,.75];
  const wp=idx.map(q=>f(p[Math.floor(q*(p.length-1))])).join('|');
  return`https://www.google.com/maps/dir/?api=1&origin=${f(p[0])}&destination=${f(p[p.length-1])}&waypoints=${encodeURIComponent(wp)}&travelmode=walking`;
}
function openUrl(u){if(NATIVE&&Android.openUrl)Android.openUrl(u);else window.open(u,'_blank')}

/* ---------- location ---------- */
window.onNativeLoc=(la,lo,acc)=>{
  if(la==null){if(!here)info(T('⚠️ Could not find your location. Turn on Location (GPS) and try again.'));return}
  const first=!here;here=[la,lo];showHere();
  if(first&&!S.rt)info(T('📍 Found you (±{0} m). Choose a distance and tap "New random route".',Math.round(acc)));
};
async function locate(){
  if(NATIVE){const ok=await ask('location');if(!ok){info(T('Location is blocked. Allow it in Android Settings → Apps → Nutrition → Permissions.'));return}
    Android.requestLocation();return}
  if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>onNativeLoc(p.coords.latitude,p.coords.longitude,p.coords.accuracy),
    ()=>info(T('Location is not available here. Use the Android app.')),{enableHighAccuracy:true,timeout:20000});
}

/* ---------- live track during a workout ---------- */
function livePoll1(){
  if(!NATIVE||!map)return;
  let st;try{st=JSON.parse(Android.trackState())}catch(e){return}
  if(!st.running)return;
  if(st.npts<livePts.length)livePts=[];
  let add=[];try{add=JSON.parse(Android.trackPoints(livePts.length))}catch(e){}
  if(!add.length)return;
  livePts=livePts.concat(add);here=livePts[livePts.length-1];showHere();
  map.remove(liveLine);liveLine=map.line(livePts,{color:'#e8452c',weight:5});
}

/* ---------- UI ---------- */
function renderControls(){
  document.querySelectorAll('#rtType button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===S.rtType));
  document.querySelectorAll('#rtMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.rtMode));
  $('rtKm').innerHTML=KMS.map(k=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${k===S.rtKm}">${k} ${T('km')}</button>`).join('');
}
async function view(){
  renderControls();
  await ensureMap();if(!map)return;
  setTimeout(()=>{map.resize();drawPlan(!!S.rt);showHere()},60);
  if(!here)locate();
  clearInterval(livePoll);
  if(NATIVE)livePoll=setInterval(()=>{if(S.view!=='act'){clearInterval(livePoll);return}livePoll1()},3000);
}
$('rtType').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){S.rtType=b.dataset.t;save();renderControls();if(S.rt){S.rt.type=S.rtType;save();drawPlan(false)}}});
$('rtMode').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){S.rtMode=b.dataset.m;save();renderControls()}});
$('rtKm').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){S.rtKm=+b.dataset.k;save();renderControls()}});
$('rtGo').addEventListener('click',makeRoute);
$('rtClear').addEventListener('click',()=>{S.rt=null;save();drawPlan(false);if(map&&liveLine){map.remove(liveLine);liveLine=null;livePts=[]}});
$('rtGmaps').addEventListener('click',()=>{if(S.rt)openUrl(gmapsUrl(S.rt))});
$('rtStart').addEventListener('click',()=>{
  const t=(S.rt&&S.rt.type)||S.rtType;document.querySelector(`#gpsType [data-t=${t}]`).click();
  if(map&&liveLine){map.remove(liveLine);liveLine=null}livePts=[];
  $('gStart').click();$('gpsCard').scrollIntoView({behavior:'smooth',block:'start'});
});
window.addEventListener('gmfail',()=>{info(T('⚠️ Google Maps refused the API key. Check it in Map settings.'));mapP=null;map=null;ensureMap()});
const prev=window.NA.VIEWS.act;
window.NA.VIEWS.act=()=>{prev();view()};
window.NA.openUrl=openUrl;
})();
