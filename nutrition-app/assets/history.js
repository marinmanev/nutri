// Day history: map of where you were on the chosen day, with stops (arrive–leave times, address),
// moving parts and GPS workouts. Plus settings: location history on/off, Google Maps key.
(function(){
const {S,save,esc,NATIVE,ask}=window.NA;
const $=id=>document.getElementById(id);
const GEO='nutri-geo',WK='nutri-workouts';
let dmap=null,dmapP=null,layers=[],pins=[],curDay=null,geo={};
try{geo=JSON.parse(localStorage.getItem(GEO)||'{}')}catch(e){}
const saveGeo=()=>{try{localStorage.setItem(GEO,JSON.stringify(geo))}catch(e){}};
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const dur=ms=>{const m=Math.round(ms/60000);return m>=60?Math.floor(m/60)+' '+T('h')+' '+(m%60)+' '+T('min'):m+' '+T('min')};
const gk=(la,lo)=>la.toFixed(4)+','+lo.toFixed(4);
function dist([a,b],[c,d]){const R=6371000,r=x=>x*Math.PI/180,x=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(x))}

/* ---------- stops & moves from saved points [t,lat,lon,acc] ---------- */
function analyse(pts,isToday){
  const items=[];let i=0;
  while(i<pts.length){
    let j=i,cLa=pts[i][1],cLo=pts[i][2],n=1;
    while(j+1<pts.length&&dist([cLa,cLo],[pts[j+1][1],pts[j+1][2]])<=120){j++;n++;cLa+=(pts[j][1]-cLa)/n;cLo+=(pts[j][2]-cLo)/n}
    const arrive=pts[i][0],leave=j+1<pts.length?pts[j+1][0]:(isToday?Date.now():pts[j][0]);
    if(leave-arrive>=8*60000)items.push({kind:'stop',arrive,leave,at:[cLa,cLo]});
    else{let km=0;for(let k=i;k<=j&&k+1<pts.length;k++)km+=dist([pts[k][1],pts[k][2]],[pts[k+1][1],pts[k+1][2]])/1000;
      const last=items[items.length-1];
      if(last&&last.kind==='move'){last.to=leave;last.km+=km}else items.push({kind:'move',from:arrive,to:leave,km})}
    i=j+1;
  }
  return items;
}

/* ---------- render a day ---------- */
async function ensureMap(){
  if(!dmapP)dmapP=NMap.create($('dayMap'),[42.6977,23.3219],12).then(m=>dmap=m);
  return dmapP;
}
async function renderDay(k){
  curDay=k;
  if(S.view!=='act')return;
  const isToday=k===localIso(new Date());
  let pts=[];if(NATIVE){try{pts=JSON.parse(Android.historyDay(k))}catch(e){}}
  const wk=(()=>{try{return JSON.parse(localStorage.getItem(WK)||'[]')}catch(e){return[]}})().filter(x=>x.date===k).reverse();
  const items=analyse(pts,isToday);
  wk.forEach(w=>{const[h,m]=w.time.split(':').map(Number);const d=new Date(k+'T00:00:00');d.setHours(h,m);items.push({kind:'wk',from:d.getTime()-w.sec*1000,to:d.getTime(),w})});
  items.sort((a,b)=>(a.arrive||a.from)-(b.arrive||b.from));
  await ensureMap();if(!dmap||curDay!==k)return;
  layers.forEach(l=>dmap.remove(l));layers=[];pins=[];
  const all=[];
  if(pts.length>1){const p=pts.map(x=>[x[1],x[2]]);layers.push(dmap.line(p,{color:'#1c8fe0',weight:4,opacity:.75}));all.push(...p)}
  wk.forEach(w=>{if(w.pts&&w.pts.length>1){layers.push(dmap.line(w.pts,{color:'#e8452c',weight:5}));all.push(...w.pts)}});
  let n=0;
  items.forEach(it=>{if(it.kind!=='stop')return;n++;it.n=n;
    const addr=geo[gk(...it.at)];
    it.mk=dmap.dot(it.at,{color:'#7a4cd9',label:n,popup:`<b>${T('Stop {0}',n)}</b><br>${hm(it.arrive)}–${hm(it.leave)} (${dur(it.leave-it.arrive)})${addr?'<br>'+esc(addr):''}`});
    layers.push(it.mk);pins.push(it);all.push(it.at);
    if(addr==null&&NATIVE&&Android.geocode)Android.geocode(gk(...it.at),it.at[0],it.at[1]);
  });
  if(all.length)dmap.fit(all);
  $('dayInfo').textContent=!NATIVE?T('📱 Location history works in the Android app.'):
    pts.length?T('{0} stops · {1} saved positions',n,pts.length)+(wk.length?T(' · {0} workouts (red)',wk.length):'')+T('. Tap a line below to find it on the map.'):
    Android.historyOn()?T('No positions saved for this day yet.'):T('Turn on "Location history" in Map & location history (below) to see where you were each day.');
  const COL={stop:'#7a4cd9',move:'#1c8fe0',wk:'#e8452c'};
  $('dayTl').innerHTML=items.map((it,i)=>{
    if(it.kind==='stop'){const a=geo[gk(...it.at)];return`<li data-i="${i}" style="--c:${COL.stop}"><span class="t">${hm(it.arrive)}</span><span class="d"></span><span class="x"><b style="color:${COL.stop}">📍 ${T('Stop {0}',it.n)}</b> · ${hm(it.arrive)}–${hm(it.leave)} · ${dur(it.leave-it.arrive)}<small>${esc(a||T('Finding address…'))}</small></span></li>`}
    if(it.kind==='move')return`<li data-i="${i}" style="--c:${COL.move}"><span class="t">${hm(it.from)}</span><span class="d"></span><span class="x"><b>${T('🚶 On the move')}</b> · ${hm(it.from)}–${hm(it.to)} · ${it.km.toFixed(1)} ${T('km')}</span></li>`;
    const TT={walk:T('🚶 Walk'),run:T('🏃 Run'),bike:T('🚴 Bike ride')}[it.w.type]||T('Workout');
    return`<li data-i="${i}" style="--c:${COL.wk}"><span class="t">${hm(it.from)}</span><span class="d"></span><span class="x"><b style="color:${COL.wk}">${TT}</b> · ${hm(it.from)}–${hm(it.to)} · ${it.w.km.toFixed(2)} ${T('km')} · ${it.w.kcal} kcal</span></li>`;
  }).join('');
  $('dayTl')._items=items;
}
function localIso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
let geoT=null;
window.onNativeGeo=(id,text)=>{geo[id]=text||'';saveGeo();clearTimeout(geoT);geoT=setTimeout(()=>{if(curDay)renderDay(curDay)},400)};

$('dayTl').addEventListener('click',e=>{const li=e.target.closest('[data-i]');if(!li||!dmap)return;const it=$('dayTl')._items[+li.dataset.i];
  if(it.kind==='stop'){dmap.view(it.at,16);dmap.open(it.mk)}
  else if(it.kind==='wk'&&it.w.pts&&it.w.pts.length)dmap.fit(it.w.pts);
  $('dayMap').scrollIntoView({behavior:'smooth',block:'center'})});

/* ---------- settings ---------- */
function renderSet(){
  $('gkey').value=S.gkey||'';
  $('gkeyNote').textContent=!S.gkey?T('No key yet: maps and routes are off until you add one.'):
    NMap.googleFailed()?T('⚠️ Google refused this key. Check it and the APIs turned on for it.'):T('✅ Google Maps key saved.');
  $('histOn').checked=NATIVE&&Android.historyOn();
  $('histOn').disabled=!NATIVE;
  $('histNote').textContent=!NATIVE?T('Works in the Android app.'):$('histOn').checked?
    T('On. A small notification shows while it saves. For it to restart after the phone restarts, set Location to "Allow all the time".'):'';
}
$('histOn').addEventListener('change',async e=>{
  if(!NATIVE)return;
  if(e.target.checked){
    if(!await ask('location')){e.target.checked=false;$('histNote').textContent=T('Location is blocked. Allow it in Android Settings → Apps → Nutrition → Permissions.');return}
    await ask('notif');
    await ask('bglocation');
    Android.setHistory(true);
  }else Android.setHistory(false);
  renderSet();if(curDay)renderDay(curDay);
});
$('gkeySave').addEventListener('click',()=>{
  const k=$('gkey').value.trim();
  if(!/^[A-Za-z0-9_\-]{30,60}$/.test(k)){$('gkey').focus();$('gkey').setCustomValidity(T('This does not look like an API key'));$('gkey').reportValidity();setTimeout(()=>$('gkey').setCustomValidity(''),2500);return}
  S.gkey=k;save();location.reload();
});
window.addEventListener('gmfail',()=>{renderSet();dmapP=null;dmap=null;if(curDay)renderDay(curDay)});
$('gkeyHelp').addEventListener('click',()=>window.NA.openUrl('https://developers.google.com/maps/documentation/javascript/get-api-key'));
$('histDel').addEventListener('click',()=>{const b=$('histDel');
  if(b.dataset.arm){delete b.dataset.arm;b.textContent=T('🗑️ Delete all location history');if(NATIVE)Android.deleteHistory();geo={};saveGeo();if(curDay)renderDay(curDay);return}
  b.dataset.arm=1;b.textContent=T('Tap again to delete everything');setTimeout(()=>{delete b.dataset.arm;b.textContent=T('🗑️ Delete all location history')},3000)});

const prev=window.NA.VIEWS.act;
window.NA.VIEWS.act=()=>{prev();renderSet();setTimeout(async()=>{await ensureMap();if(dmap)dmap.resize();if(curDay)renderDay(curDay)},120)};
window.NA.onDay=k=>renderDay(k);
})();
