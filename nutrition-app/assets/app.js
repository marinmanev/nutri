(function(){
const $=id=>document.getElementById(id);
const KEY='nutri-app-v2';
const S={name:'',sex:'m',w:'75',h:'178',a:'30',act:'1.55',level:'medium',view:'calc',remW:false,remM:false};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
try{const o=JSON.parse(localStorage.getItem('nutri-calc-v1')||'null');if(o&&!localStorage.getItem(KEY)){['sex','w','h','a','act'].forEach(k=>{if(o[k]!=null)S[k]=String(o[k])})}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const r=x=>Math.round(x).toLocaleString(LANG==='bg'?'bg-BG':'en-US');
I18N.data();I18N.dom(document.body);
const macLine=it=>T('{0} kcal · P {1} · C {2} · F {3}',r(it.k),it.p.toFixed(0),it.c.toFixed(0),it.f.toFixed(0));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let date=new Date();date.setHours(12,0,0,0);

/* ---------- calculations ---------- */
function base(){
  const w=+S.w,h=+S.h,a=+S.a,act=+S.act;
  const ok=w>=25&&w<=350&&h>=100&&h<=250&&a>=14&&a<=100;
  const bmr=10*w+6.25*h-5*a+(S.sex==='m'?5:-161);
  return{ok,w,h,a,act,bmr,tdee:bmr*act,bmi:w/((h/100)**2)};
}
function target(key,b){
  const L=LEVELS[key],floor=S.sex==='m'?1500:1200;
  let kcal=Math.round(b.tdee*(1-L.pct));const floored=kcal<floor;if(floored)kcal=floor;
  const def=Math.max(0,b.tdee-kcal),pro=b.w*L.protein,fat=kcal*.25/9,carb=Math.max(0,(kcal-pro*4-fat*9)/4);
  const water=b.w*.035+(b.act-1.2)+(key==='hard'?.3:key==='medium'?.15:0);
  return{kcal,def,kgw:def*7/7700,pro,fat,carb,water,floored};
}

/* ---------- meal plan generator ---------- */
const doy=d=>Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate(),12)-new Date(d.getFullYear(),0,1,12))/864e5);
const pick=(a,n)=>a[((n%a.length)+a.length)%a.length];
function macros(id,g){const f=FOODS[id],m=g/100;return{k:f.k*m,p:f.p*m,c:f.c*m,f:f.f*m}}
function scale(items,tgt){
  let veg=0,rest=0;
  items.forEach(([id,g])=>{const k=FOODS[id].k*g/100;FOODS[id].veg?veg+=k:rest+=k});
  const fac=Math.min(3,Math.max(.35,(tgt-veg)/rest));
  return items.map(([id,g])=>{
    const F=FOODS[id];let gg=g;
    if(!F.veg){gg=g*fac;
      if(F.unit)gg=Math.max(1,Math.round(gg/F.unit))*F.unit;
      else gg=gg<25?Math.max(3,Math.round(gg)):Math.round(gg/5)*5;}
    return{id,g:gg,...macros(id,gg)};
  });
}
function buildDay(d,key,t){
  const n=doy(d),y=d.getFullYear(),L=LEVELS[key];
  const SN=MEALS.snack.length,s1=(n*3)%SN;let s2=(n*7+4)%SN;if(s2===s1)s2=(s2+1)%SN;
  const idx={breakfast:n*7+y,lunch:n*5+3,dinner:n*9+7};const snacks=[s1,s2];let si=0;
  const meals=L.slots.map(([type,share,label,time])=>{
    const tpl=type==='snack'?pick(MEALS.snack,snacks[si++]):pick(MEALS[type],idx[type]);
    const items=scale(tpl.it,t.kcal*share);
    const tot=items.reduce((s,i)=>({k:s.k+i.k,p:s.p+i.p,c:s.c+i.c,f:s.f+i.f}),{k:0,p:0,c:0,f:0});
    return{type,label,time,tpl,items,tot};
  });
  const tot=meals.reduce((s,m)=>({k:s.k+m.tot.k,p:s.p+m.tot.p,c:s.c+m.tot.c,f:s.f+m.tot.f}),{k:0,p:0,c:0,f:0});
  return{n,meals,tot};
}
function drinkPlan(key,t){
  const L=LEVELS[key];const [h,m]=L.slots[0][3].split(':').map(Number);const wk=h*60+m-45;
  const tm=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
  const list=[[tm(wk),400,T('On waking: a big glass of water, optionally with lemon')]];
  L.slots.forEach(([type,,label,time])=>{
    if(type==='snack')list.push([time,250,T('Water or unsweetened tea with your {0}',label.toLowerCase())]);
    else list.push([time,250,T('Water 15 min before {0}',label.toLowerCase())+(type==='breakfast'?T('. Coffee or tea without sugar with the meal'):'')]);
  });
  list.push(['21:00',250,key==='light'?T('Herbal tea or water'):T('Herbal tea (mint or chamomile), no sugar')]);
  const total=Math.round(t.water*1000),used=list.reduce((s,x)=>s+x[1],0),rest=total-used;
  if(rest>=100){const half=Math.round(rest/2/50)*50;list.push(['12:00',half,T('Between meals: sip water from a bottle')]);list.push(['15:30',rest-half,T('Between meals: sip water from a bottle')])}
  return{list:list.sort((a,b)=>a[0].localeCompare(b[0])),total};
}

/* ---------- render: calculator ---------- */
function setSex(v){S.sex=v;document.querySelectorAll('#sex button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
function renderCalc(){
  const b=base();
  if(!b.ok){$('err').textContent=T('Enter weight 25–350 kg, height 100–250 cm and age 14–100.');return false}
  $('err').textContent='';
  $('tdee').textContent=r(b.tdee);$('bmr').textContent=r(b.bmr);
  $('levels').innerHTML=Object.entries(LEVELS).map(([k,L])=>{const t=target(k,b);return`
    <button class="lvl" style="--c:${L.color}" data-l="${k}" aria-pressed="${S.level===k}">
      <span class="em" style="background:color-mix(in srgb,${L.color} 16%,transparent)">${L.emoji}</span>
      <span><h3>${L.name} <span class="muted">−${Math.round(L.pct*100)}%</span></h3><span class="muted">${L.sub}</span><br>
      <span class="pill">${T('−{0} kcal · ≈{1} kg/week',r(t.def),t.kgw.toFixed(2))}</span></span>
      <span class="k num">${r(t.kcal)}<small>${T('kcal/day')}</small></span></button>`}).join('');
  const t=target(S.level,b),L=LEVELS[S.level];
  $('lvlName').textContent=L.name;$('lvlName').style.color=L.color;
  $('water').textContent=t.water.toFixed(1);
  $('pro').textContent=r(t.pro)+' '+G;$('proS').textContent=T('{0} g per kg',L.protein);
  $('carb').textContent=r(t.carb)+' '+G;$('carbS').textContent=T('{0}% of calories',Math.round(t.carb*4/t.kcal*100));
  $('fat').textContent=r(t.fat)+' '+G;$('fatS').textContent=T('{0}% of calories',25);
  $('kcalT').textContent=r(t.kcal);$('kgw').textContent='≈'+t.kgw.toFixed(2);
  $('bmi').textContent=b.bmi.toFixed(1);
  $('bmiS').textContent=T('BMI')+': '+T(b.bmi<18.5?'underweight':b.bmi<25?'healthy':b.bmi<30?'overweight':'obese range');
  $('floorNote').textContent=t.floored?T('Your calories are set to the safe minimum ({0} kcal), so the real deficit is smaller.',S.sex==='m'?1500:1200):'';
  return true;
}

/* ---------- render: plan ---------- */
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function renderPlan(){
  const b=base();if(!b.ok)return;
  const key=S.level,L=LEVELS[key],t=target(key,b),day=buildDay(date,key,t);
  document.documentElement.style.setProperty('--lvl',L.color);
  $('lvlSeg').innerHTML=Object.entries(LEVELS).map(([k,l])=>`<button type="button" data-l="${k}" aria-pressed="${k===key}">${l.emoji} ${l.name}</button>`).join('');
  $('dayTitle').textContent=date.toLocaleDateString(LOC,{weekday:'long',day:'numeric',month:'long'});
  const days=new Date(date.getFullYear(),1,29).getDate()===29?366:365;
  $('dayNo').textContent=T('Day {0} of {1} · {2} plan · {3} kcal',day.n+1,days,L.name,r(t.kcal));
  $('date').value=iso(date);
  const today=new Date();$('todayBtn').style.display=iso(today)===iso(date)?'none':'';
  $('sumK').textContent=r(day.tot.k);$('sumT').textContent=r(t.kcal);
  $('ring').style.setProperty('--p',Math.min(100,day.tot.k/t.kcal*100));
  const bar=(lab,v,tg,c)=>`<div><div class="l"><span>${lab}</span><span class="num">${r(v)} / ${r(tg)} ${G}</span></div><div class="bar"><i style="width:${Math.min(100,v/tg*100)}%;background:${c}"></i></div></div>`;
  $('sumMac').innerHTML=bar(T('Protein'),day.tot.p,t.pro,'var(--pro)')+bar(T('Carbs'),day.tot.c,t.carb,'var(--carb)')+bar(T('Fat'),day.tot.f,t.fat,'var(--fat)');
  $('meals').innerHTML=day.meals.map((m,mi)=>`
    <article class="card meal">
      <div class="hd"><span class="tm">${m.time}</span><div><span class="mealname">${esc(m.label)}</span><h3>${esc(m.tpl.n)}</h3></div><span class="kc num">${r(m.tot.k)} kcal</span></div>
      ${m.tpl.h?`<p class="how">👩‍🍳 ${esc(m.tpl.h)}</p>`:''}
      <ul class="items">${m.items.map((it,ii)=>{const F=FOODS[it.id];const u=MEASURE.label(it.id,it.g);return`
        <li><button type="button" data-m="${mi}" data-i="${ii}"><span class="e">${F.e}</span>
        <span class="nm">${esc(F.n)}<small>${macLine(it)}</small></span>
        <span class="g num">${it.g} ${G}${u?`<small>${u}</small>`:''}</span></button></li>`}).join('')}</ul>
      <button type="button" class="recb" data-rec="${mi}">${T('👩‍🍳 Recipe: how to cook it')}</button>
    </article>`).join('');
  $('meals')._day=day;
  // all products of the day (shopping list)
  const prod={};day.meals.forEach(m=>m.items.forEach(it=>{prod[it.id]=(prod[it.id]||0)+it.g}));
  $('dayProd').innerHTML=Object.entries(prod).sort((a,b)=>b[1]-a[1]).map(([id,gr])=>{const F=FOODS[id];return`<li><span>${F.e} ${esc(F.n)}</span><b class="num">${r(gr)} ${G}</b></li>`}).join('');
  $('dayProd')._ids=Object.keys(prod);
  const dp=drinkPlan(key,t);
  $('drinks').innerHTML=dp.list.map(([tm,ml,txt])=>`<li><span class="t">${tm}</span><span class="d"></span><span class="x"><b>${ml} ${T('ml')}</b> – ${esc(txt)}</span></li>`).join('')+
    `<li><span class="t">${T('Total')}</span><span class="d"></span><span class="x">${T('<b>{0} L</b> of fluids today',(dp.total/1000).toFixed(1))}</span></li>`;
  $('drinkRules').style.setProperty('--c',L.color);
  $('drinkRules').innerHTML=L.drink.map(x=>`<li>${esc(x)}</li>`).join('');
  $('tip').textContent=pick(TIPS,day.n);
}

/* ---------- render: guide ---------- */
function renderGuide(){
  const b=base();
  $('guide').innerHTML=Object.entries(LEVELS).map(([k,L])=>{const t=b.ok?target(k,b):null;return`
    <div class="card" style="border-top:5px solid ${L.color}">
      <h2><span class="ic" style="background:color-mix(in srgb,${L.color} 16%,transparent)">${L.emoji}</span>${T('{0} deficit',L.name)} <span class="muted" style="margin-left:auto">−${Math.round(L.pct*100)}%</span></h2>
      <p class="muted" style="margin:-6px 0 12px">${L.sub}${t?T(' · {0} kcal/day · ≈{1} kg/week · {2} meals',r(t.kcal),t.kgw.toFixed(2),L.slots.length):''}</p>
      <h3 style="font-size:14px;margin-bottom:8px">${T('🍽️ How to eat')}</h3>
      <ul class="ok" style="--c:${L.color}">${L.eat.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <h3 style="font-size:14px;margin:14px 0 8px">${T('💧 What to drink')}</h3>
      <ul class="ok" style="--c:${L.color}">${L.drink.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    </div>`}).join('');
}

/* ---------- navigation ---------- */
const HEAD={calc:['Daily nutrition','Your numbers','Enter your details. Everything updates as you type.'],
  plan:['Meal plan','Today\'s menu','A different menu for every day of the year, in grams.'],
  cook:['Cook','Make a meal','Tap the products you have. We build a balanced meal for your calorie level.'],
  act:['Activity','Move & burn','GPS workouts, live calories, steps and statistics. Saved on this phone.'],
  gym:['Gym','Gym programs','30, 60 or 90 days. A workout and a challenge for every day.'],
  guide:['Guide','How to eat & drink','Rules for each calorie-deficit level.']};
const VIEWS={plan:()=>renderPlan(),guide:()=>renderGuide()};
const RESUME=[];
function show(v){
  if(!HEAD[v])v='calc';
  S.view=v;save();
  document.querySelectorAll('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));
  document.querySelectorAll('nav.bn button').forEach(b=>{if(b.dataset.v===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  let[h1,h2,h3]=HEAD[v].map(x=>T(x));
  if(v==='calc'&&S.name&&S.name.trim())h2=T('Hi, {0} 👋',S.name.trim());
  $('topSmall').textContent=h1;$('topTitle').textContent=h2;$('topSub').textContent=h3;
  if(VIEWS[v])VIEWS[v]();
  window.scrollTo(0,0);
}
function all(){renderCalc();if(S.view!=='calc'&&VIEWS[S.view])VIEWS[S.view]();syncReminders()}

/* ---------- native bridge (Android app) ---------- */
const NATIVE=!!(window.Android&&Android.isNative&&Android.isNative());
const permWait={};
window.onNativePerm=(w,ok)=>{const f=permWait[w];delete permWait[w];if(f)f(ok)};
const ask=w=>new Promise(res=>{if(!NATIVE)return res(false);if(Android.hasPerm(w))return res(true);permWait[w]=res;Android.requestPerm(w)});
window.onNativeResume=()=>RESUME.forEach(f=>{try{f()}catch(e){}});
window.onNativeBack=()=>{
  if($('sheet').classList.contains('on')){$('sheet').classList.remove('on');return true}
  if(S.view!=='calc'){show('calc');return true}
  return false;
};

/* ---------- reminders ---------- */
let remT=null;
function reminderList(){
  const b=base();if(!b.ok)return[];
  const key=S.level,L=LEVELS[key],t=target(key,b),out=[];
  if(S.remW)drinkPlan(key,t).list.forEach(([tm,ml,txt])=>out.push({time:tm,title:T('💧 Drink {0} ml of water',ml),text:txt}));
  if(S.remM)L.slots.forEach(([,share,label,tm])=>out.push({time:tm,title:T('🍽️ {0} time',label),text:T('About {0} kcal. Open Nutrition to see today\'s menu and portions.',r(t.kcal*share))}));
  return out;
}
function syncReminders(){
  if(!NATIVE)return;
  clearTimeout(remT);
  remT=setTimeout(()=>{try{Android.setReminders(JSON.stringify(reminderList()))}catch(e){}
    try{if(Android.setProfile)Android.setProfile(+S.h||175,S.sex==='f'?'f':'m',+S.w||75)}catch(e){}
    try{if(Android.setLang)Android.setLang(LANG)}catch(e){}},800);
}
function renderRem(){
  $('remW').checked=!!S.remW;$('remM').checked=!!S.remM;
  const n=reminderList().length;
  $('remNote').textContent=!NATIVE?T('Reminders work in the Android app.'):
    n?T('{0} reminders a day are set for the {1} plan.',n,LEVELS[S.level].name):T('Turn on the reminders you want.');
}
async function toggleRem(k,on){
  if(on&&NATIVE){const ok=await ask('notif');if(!ok){$('remNote').textContent=T('Notifications are blocked. Allow them in Android Settings → Apps → Nutrition → Notifications.');$(k==='remW'?'remW':'remM').checked=false;return}}
  if(on&&!NATIVE){$(k).checked=false;renderRem();return}
  const first=!S.remW&&!S.remM&&on;
  S[k]=on;save();renderRem();syncReminders();
  if(first&&NATIVE)try{Android.testNotification()}catch(e){}
}

/* ---------- events ---------- */
['w','h','a','act'].forEach(k=>$(k).value=S[k]);setSex(S.sex);
document.querySelectorAll('#sex button').forEach(b=>b.addEventListener('click',()=>{setSex(b.dataset.v);save();all()}));
$('f').addEventListener('input',()=>{['w','h','a','act'].forEach(k=>S[k]=$(k).value);save();all()});
$('f').addEventListener('submit',e=>e.preventDefault());
$('levels').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b){S.level=b.dataset.l;save();renderCalc()}});
$('lvlSeg').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b){S.level=b.dataset.l;save();renderCalc();renderPlan()}});
document.querySelectorAll('nav.bn button').forEach(b=>b.addEventListener('click',()=>show(b.dataset.v)));
const move=n=>{date=new Date(date.getFullYear(),date.getMonth(),date.getDate()+n,12);renderPlan()};
$('prev').addEventListener('click',()=>move(-1));$('next').addEventListener('click',()=>move(1));
$('todayBtn').addEventListener('click',()=>{date=new Date();date.setHours(12,0,0,0);renderPlan()});
$('date').addEventListener('change',e=>{const[y,m,d]=e.target.value.split('-').map(Number);if(y){date=new Date(y,m-1,d,12);renderPlan()}});
let sx=null;$('v-plan').addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
$('v-plan').addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>80)move(dx<0?1:-1)});

/* product info sheet */
$('meals').addEventListener('click',e=>{
  const rb=e.target.closest('[data-rec]');
  if(rb){const m=$('meals')._day.meals[+rb.dataset.rec];window.NA.openRecipe(m.tpl.n,m.tpl.h,m.items,m.type,m.tot.k);return}
  const b=e.target.closest('[data-m]');if(!b)return;
  $('sheet').classList.remove('rec');
  const it=$('meals')._day.meals[+b.dataset.m].items[+b.dataset.i],F=FOODS[it.id];
  $('shT').textContent=F.e+' '+F.n;
  infoSheet(F,it);
});
function infoSheet(F,it){
  $('shT').textContent=F.e+' '+F.n;
  $('shG').textContent=T('Your portion: {0} g → {1} kcal · protein {2} g · carbs {3} g · fat {4} g',it.g,r(it.k),it.p.toFixed(1),it.c.toFixed(1),it.f.toFixed(1));
  $('shPer').innerHTML=[['kcal',F.k],[T('Protein'),F.p+' '+G],[T('Carbs'),F.c+' '+G],[T('Fat'),F.f+' '+G]].map(([l,v])=>`<div><strong>${v}</strong>${l} /100 ${G}</div>`).join('');
  const id=Object.keys(FOODS).find(k=>FOODS[k]===F),ms=id?MEASURE.info(id):[];
  $('shI').innerHTML=esc(F.i)+(ms.length?`<h4 class="rh">${T('🥄 Household measures')}</h4><ul class="meas">${ms.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'');
  $('sheet').classList.add('on');$('shClose').focus();
}
/* language */
document.querySelectorAll('#lang button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===LANG);
  b.addEventListener('click',()=>{if(b.dataset.v===LANG)return;S.lang=b.dataset.v;save();
    try{if(Android.setLang)Android.setLang(S.lang)}catch(e){}location.reload()})});
const close=()=>$('sheet').classList.remove('on','rec');
$('cookDay').addEventListener('click',()=>{S.ck=($('dayProd')._ids||[]).slice();S.ckFromDay=iso(date);save();show('cook')});
$('shClose').addEventListener('click',close);
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

/* name */
$('nm').value=S.name||'';
$('nm').addEventListener('input',e=>{S.name=e.target.value;save();if(S.view==='calc'){const n=S.name.trim();$('topTitle').textContent=n?T('Hi, {0} 👋',n):T(HEAD.calc[1])}});
$('remW').addEventListener('change',e=>toggleRem('remW',e.target.checked));
$('remM').addEventListener('change',e=>toggleRem('remM',e.target.checked));
$('levels').addEventListener('click',()=>{renderRem();syncReminders()});
$('lvlSeg').addEventListener('click',()=>{renderRem();syncReminders()});

/* shared API for cook.js and activity.js */
window.NA={S,save,base,target,buildDay,scale,macros,r,esc,NATIVE,ask,show,VIEWS,RESUME,macLine,infoSheet,
  doy,setLevel:k=>{S.level=k;save();renderCalc();renderRem();syncReminders()}};

renderCalc();renderRem();
window.addEventListener('load',()=>{show(S.view||'calc');syncReminders()});
})();
