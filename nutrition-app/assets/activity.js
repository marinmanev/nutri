// Activity tab: GPS workouts with live calories, daily steps, statistics. All data stays on the device.
(function(){
const {S,save,base,r,esc,NATIVE,ask}=window.NA;
const $=id=>document.getElementById(id);
const WK='nutri-workouts';
const TYPE={walk:['🚶',T('Walk')],run:['🏃',T('Run')],bike:['🚴',T('Bike ride')]};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const loadW=()=>{try{return JSON.parse(localStorage.getItem(WK)||'[]')}catch(e){return[]}};
const saveW=w=>{try{localStorage.setItem(WK,JSON.stringify(w))}catch(e){}};
if(!S.gType)S.gType='walk';
if(!S.stRange)S.stRange=7;
let poll=null,stepPoll=null,steps={days:{},sensor:false},delArm=null;

const fmtT=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const stride=()=>(+S.h||175)*(S.sex==='f'?.413:.415)/100; // metres per step
const stepKm=n=>n*stride()/1000;
const stepKcal=n=>n*(+S.w||75)*.0005;
const fact=(v,l)=>`<div><strong class="num">${v}</strong>${T(l)}</div>`;

/* ---------- route drawing ---------- */
function routePath(pts,W,H,pad){
  if(!pts||pts.length<2)return'';
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
  pts.forEach(([la,lo])=>{a=Math.min(a,la);b=Math.max(b,la);c=Math.min(c,lo);d=Math.max(d,lo)});
  const k=Math.cos((a+b)/2*Math.PI/180),w=(d-c)*k||1e-6,h=(b-a)||1e-6,s=Math.min((W-2*pad)/w,(H-2*pad)/h);
  const ox=(W-w*s)/2,oy=(H-h*s)/2;
  return pts.map(([la,lo],i)=>(i?'L':'M')+(ox+(lo-c)*k*s).toFixed(1)+' '+(oy+(b-la)*s).toFixed(1)).join(' ');
}
function drawRoute(pts,msg){
  const p=routePath(pts,300,160,14);
  $('gRoute').innerHTML=p?`<path d="${p}" fill="none" stroke="#e8452c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${p.split(' ')[0].slice(1)}" cy="${p.split(' ')[1]}" r="6" fill="#1fa971"/>`:
    `<text x="150" y="84" text-anchor="middle" font-size="13" fill="currentColor" opacity=".55">${esc(msg||T('Your route will appear here'))}</text>`;
}

/* ---------- steps ---------- */
function readSteps(){
  if(!NATIVE)return;
  try{steps=JSON.parse(Android.getSteps())}catch(e){}
}
/* active calories from the minutes measured by the motion sensor (light / walking / running) */
function kcalDay(k){
  const m=(steps.mins||{})[k],st=(steps.days||{})[k]||0,kg=+S.w||75;
  if(!m)return stepKcal(st);
  const[l,w,ru]=m;return(l*1.5+w*2.8+ru*8.0)*3.5*kg/200;   // MET above resting: 2.5, 3.8, 9.0
}
const minsOf=k=>(steps.mins||{})[k]||[0,0,0];
function hourBars(el,k){
  const h=(steps.hours||{})[k]||new Array(24).fill(0),max=Math.max(1,...h),now=new Date().getHours(),isT=k===iso(new Date());
  $(el).innerHTML=h.map((v,i)=>`<div class="c" title="${i}:00 – ${v} ${T('steps')}">${v>=max*.6&&v?`<em>${v>=1000?(v/1000).toFixed(1)+'k':v}</em>`:''}<i style="height:${v/max*100}%;background:${isT&&i===now?'#e8452c':'#1fa971'}"></i><small>${i%3===0?i:''}</small></div>`).join('');
}
function renderSteps(){
  const goal=10000,k=iso(new Date()),n=(steps.days||{})[k]||0,m=minsOf(k);
  $('stNow').textContent=r(n);$('stGoal').textContent=r(goal);
  $('stRing').style.setProperty('--p',Math.min(100,n/goal*100));
  $('stKm').textContent=stepKm(n).toFixed(2);$('stKc').textContent=r(kcalDay(k));
  $('stWalk').textContent=m[1];$('stRun').textContent=m[2];
  hourBars('chToday',k);
  const perm=NATIVE&&!Android.hasPerm('activity');
  $('stPerm').hidden=!perm;
  $('stAuto').checked=NATIVE&&steps.auto!==false;$('stAuto').disabled=!NATIVE;
  const how={counter:T('the phone\'s step chip (it reads the accelerometer)'),detector:T('the phone\'s step detector (accelerometer)'),accel:T('the accelerometer directly (this phone has no step chip, so it uses a bit more battery)')}[steps.mode];
  $('stNote').textContent=!NATIVE?'':perm?T('Allow "Physical activity" so the phone can count your steps all day.'):
    !steps.sensor&&steps.mode==='none'?T('This phone has no motion sensor for steps.'):
    steps.service?T('✅ Counting all day with {0}. Saved every minute, also when the app is closed. New day from 00:00.',how||T('the motion sensor')):
    steps.auto===false?T('All-day counting is off. Steps are counted only while the app is open.'):T('Starting the all-day counter…');
}

/* ---------- GPS workout ---------- */
function setType(t){S.gType=t;save();document.querySelectorAll('#gpsType button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t))}
function liveUI(st){
  const sec=st.elapsed/1000,km=st.dist/1000;
  $('gKcal').textContent=r(st.kcal);$('gTime').textContent=fmtT(sec);$('gKm').textContent=km.toFixed(2);
  $('gSpd').textContent=(st.speed*3.6).toFixed(1);
  $('gPace').textContent=km>.05?fmtT(sec/km):'–';
  $('gGps').textContent=st.acc<0?T('📡 Waiting for GPS signal… go outside, away from tall buildings.'):
    st.acc<=35?T('📡 GPS good (±{0} m) · tracking continues with the screen off',st.acc):T('📡 Weak GPS signal (±{0} m)',st.acc);
}
function setRunning(on){
  $('gStart').hidden=on;$('gStopRow').hidden=!on;
  document.querySelectorAll('#gpsType button').forEach(b=>b.disabled=on);
  clearInterval(poll);poll=null;
  if(on){poll=setInterval(tick,1000);tick();drawRoute(null,T('Route is drawn when you finish'))}
}
function tick(){
  let st;try{st=JSON.parse(Android.trackState())}catch(e){return}
  if(!st.running){setRunning(false);return}
  liveUI(st);
}
async function start(){
  if(!NATIVE)return;
  const b=base();if(!b.ok){$('gGps').textContent=T('Fill in your weight on the Calculator tab first.');return}
  const ok=await ask('location');
  if(!ok){$('gGps').textContent=T('Location is blocked. Allow it in Android Settings → Apps → Nutrition → Permissions.');return}
  await ask('notif');
  if(!Android.startTracking(S.gType,b.w)){$('gGps').textContent=T('Could not start GPS.');return}
  setRunning(true);
}
function stop(keep){
  let st;try{st=JSON.parse(Android.stopTracking())}catch(e){return}
  setRunning(false);
  if(!keep){resetLive();return}
  const w=loadW(),now=new Date();
  w.unshift({id:Date.now(),date:iso(now),time:now.toTimeString().slice(0,5),type:st.type,sec:Math.round(st.elapsed/1000),
    km:+(st.dist/1000).toFixed(3),kcal:Math.round(st.kcal),pts:st.pts||[]});
  w.forEach((x,i)=>{if(i>=50)x.pts=[]});
  saveW(w.slice(0,500));
  liveUI(st);drawRoute(st.pts,T('Not enough GPS points for a route'));
  $('gGps').textContent=T('✅ Saved: {0}, {1} km, {2} kcal.',TYPE[st.type][1],(st.dist/1000).toFixed(2),r(st.kcal));
  renderStats();renderList();
}
function resetLive(){liveUI({elapsed:0,dist:0,kcal:0,speed:0,acc:-1});$('gGps').textContent='';drawRoute(null)}

/* ---------- statistics ---------- */
function series(range){
  const w=loadW(),days=steps.days||{},today=new Date(),out=[];
  const wkKm={},wkKc={};w.forEach(x=>{wkKm[x.date]=(wkKm[x.date]||0)+x.km;wkKc[x.date]=(wkKc[x.date]||0)+x.kcal});
  if(range===365){
    for(let i=11;i>=0;i--){
      const m=new Date(today.getFullYear(),today.getMonth()-i,1),key=iso(m).slice(0,7);let st=0,km=0;
      Object.keys(days).forEach(d=>{if(d.startsWith(key))st+=days[d]});
      Object.keys(wkKm).forEach(d=>{if(d.startsWith(key))km+=wkKm[d]});
      const last=i===0?today:new Date(m.getFullYear(),m.getMonth()+1,0);
      out.push({k:iso(last),lab:m.toLocaleDateString(LOC,{month:'short'}),st,km:km+stepKm(st),n:new Date(m.getFullYear(),m.getMonth()+1,0).getDate()});
    }
  }else{
    for(let i=range-1;i>=0;i--){
      const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-i),k=iso(d),st=days[k]||0;
      out.push({k,lab:range===7?d.toLocaleDateString(LOC,{weekday:'short'}):(i%5===0?String(d.getDate()):''),st,km:(wkKm[k]||0)+stepKm(st),n:1});
    }
  }
  return out;
}
function bars(el,data,key,color,fmt,showVal){
  const max=Math.max(1,...data.map(d=>d[key]));
  $(el).innerHTML=data.map(d=>`<div class="c${d.k===sdKey()?' sel':''}" data-k="${d.k}" title="${esc(d.lab)}: ${fmt(d[key])}">${showVal&&d[key]?`<em>${fmt(d[key])}</em>`:''}<i style="height:${d[key]/max*100}%;background:${color}"></i><small>${esc(d.lab)}</small></div>`).join('');
}
function renderStats(){
  const range=+S.stRange;
  document.querySelectorAll('#stRange button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.r===range));
  const data=series(range),totSt=data.reduce((s,d)=>s+d.st,0),totKm=data.reduce((s,d)=>s+d.km,0),nd=data.reduce((s,d)=>s+d.n,0);
  const from=new Date();from.setDate(from.getDate()-(range===365?365:range-1));
  const fromK=iso(from),wk=loadW().filter(x=>x.date>=fromK);
  const dks=Object.keys(steps.days||{}).filter(d=>d>=fromK);
  const actK=dks.reduce((s,d)=>s+kcalDay(d),0),actMin=dks.reduce((s,d)=>{const m=minsOf(d);return s+m[1]+m[2]},0);
  $('stTotals').innerHTML=fact(r(totSt),'steps')+fact(totKm.toFixed(1),'km')+fact(r(totSt/nd),'steps / day')+fact(wk.length,'workouts')+fact(r(wk.reduce((s,x)=>s+x.kcal,0)+actK),'kcal burned')+fact(r(actMin),'active min');
  const kfmt=v=>v>=10000?(v/1000).toFixed(0)+'k':v>=1000?(v/1000).toFixed(1)+'k':String(Math.round(v));
  bars('chSteps',data,'st','#1fa971',kfmt,range!==30);
  bars('chKm',data,'km','#1c8fe0',v=>v.toFixed(1),range!==30);
}
function wkRow(x){
  const[e,n]=TYPE[x.type]||TYPE.walk;const p=routePath(x.pts,40,40,3);
  return`<div class="wk">${p?`<svg viewBox="0 0 40 40" width="40" height="40"><path d="${p}" fill="none" stroke="#e8452c" stroke-width="2.5" stroke-linecap="round"/></svg>`:`<span class="e">${e}</span>`}
    <div><b>${n} · ${x.km.toFixed(2)} ${T('km')}</b><br><span class="muted">${esc(x.date)} ${esc(x.time)} · ${fmtT(x.sec)} · ${r(x.kcal)} kcal · ${(x.sec?x.km/(x.sec/3600):0).toFixed(1)} ${T('km/h')}</span></div>
    <button type="button" class="x" data-del="${x.id}" aria-label="${T('Delete workout')}">✕</button></div>`;
}
function renderList(){
  const w=loadW();
  $('wkList').innerHTML=w.length?w.slice(0,30).map(wkRow).join(''):
    '<p class="muted" style="margin:0">'+T('No workouts yet. Start one with the GPS card above.')+'</p>';
  renderDay();
}

/* ---------- one chosen day ---------- */
let sd=new Date();sd.setHours(12,0,0,0);
function sdKey(){return iso(sd)}
function renderDay(){
  const k=iso(sd),st=(steps.days||{})[k]||0,w=loadW().filter(x=>x.date===k);
  const wkm=w.reduce((s,x)=>s+x.km,0),wkc=w.reduce((s,x)=>s+x.kcal,0);
  const isToday=k===iso(new Date());
  $('sdTitle').textContent=isToday?T('Today'):sd.toLocaleDateString(LOC,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('sdDate').value=k;$('sdNext').disabled=isToday;
  const m=minsOf(k);
  $('sdFacts').innerHTML=fact(r(st),'steps')+fact((stepKm(st)+wkm).toFixed(2),'km total')+fact(r(kcalDay(k)+wkc),'kcal burned')+fact(m[1],'min walking')+fact(m[2],'min running')+fact(w.length,'workouts');
  hourBars('chDay',k);
  $('sdList').innerHTML=w.length?w.map(wkRow).join(''):'<p class="muted" style="margin:0">'+T('No GPS workouts on this day.')+'</p>';
  if(window.NA.onDay)window.NA.onDay(k);
}
function setSd(d){const t=new Date();t.setHours(12,0,0,0);if(d>t)d=t;sd=d;renderDay();renderStats()}

/* ---------- view ---------- */
function render(){
  $('nativeOnly').hidden=NATIVE;
  $('gStart').disabled=!NATIVE;
  if(!NATIVE)$('gStart').textContent=T('▶ Start (Android app only)');
  setType(S.gType);readSteps();renderSteps();renderStats();renderList();
  if(NATIVE){let st;try{st=JSON.parse(Android.trackState())}catch(e){}if(st&&st.running){setType(st.type);setRunning(true)}else if(!poll)resetLive()}
  else resetLive();
  clearInterval(stepPoll);
  if(NATIVE)stepPoll=setInterval(()=>{if(S.view!=='act'){clearInterval(stepPoll);return}readSteps();renderSteps()},4000);
}

$('gpsType').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b&&!b.disabled)setType(b.dataset.t)});
$('gStart').addEventListener('click',start);
$('gStop').addEventListener('click',()=>stop(true));
$('gDiscard').addEventListener('click',()=>{if($('gDiscard').dataset.arm){delete $('gDiscard').dataset.arm;$('gDiscard').textContent=T('Discard');stop(false)}
  else{$('gDiscard').dataset.arm=1;$('gDiscard').textContent=T('Sure?');setTimeout(()=>{delete $('gDiscard').dataset.arm;$('gDiscard').textContent=T('Discard')},3000)}});
$('stPerm').addEventListener('click',async()=>{if(await ask('activity')){await ask('notif');Android.setStepsAuto(true)}setTimeout(()=>{readSteps();renderSteps()},1500)});
$('stAuto').addEventListener('change',async e=>{if(!NATIVE)return;
  if(e.target.checked&&!await ask('activity')){e.target.checked=false;renderSteps();return}
  if(e.target.checked)await ask('notif');
  Android.setStepsAuto(e.target.checked);setTimeout(()=>{readSteps();renderSteps()},1200)});
$('stRange').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b){S.stRange=+b.dataset.r;save();renderStats()}});
$('sdPrev').addEventListener('click',()=>setSd(new Date(sd.getFullYear(),sd.getMonth(),sd.getDate()-1,12)));
$('sdNext').addEventListener('click',()=>setSd(new Date(sd.getFullYear(),sd.getMonth(),sd.getDate()+1,12)));
$('sdDate').addEventListener('change',e=>{const[y,m,d]=e.target.value.split('-').map(Number);if(y)setSd(new Date(y,m-1,d,12))});
['chSteps','chKm'].forEach(id=>$(id).addEventListener('click',e=>{const c=e.target.closest('[data-k]');if(!c)return;
  const[y,m,d]=c.dataset.k.split('-').map(Number);setSd(new Date(y,m-1,d,12));$('dayCard').scrollIntoView({behavior:'smooth',block:'start'})}));
const onDel=e=>{const b=e.target.closest('[data-del]');if(!b)return;
  if(delArm===b.dataset.del){saveW(loadW().filter(x=>String(x.id)!==b.dataset.del));delArm=null;renderList();renderStats();return}
  delArm=b.dataset.del;b.textContent=T('Delete?');b.style.cssText='width:auto;color:#e8452c;font-size:13px;font-weight:700';
  setTimeout(()=>{if(delArm===b.dataset.del){delArm=null;renderList()}},3000)};
$('wkList').addEventListener('click',onDel);$('sdList').addEventListener('click',onDel);
window.NA.VIEWS.act=render;
window.NA.RESUME.push(()=>{if(S.view==='act')render()});
})();
