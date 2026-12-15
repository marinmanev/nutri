// Cook tab: pick the products you have, get a balanced meal in grams + matching recipes.
(function(){
const {S,save,base,target,scale,macros,r,esc}=window.NA;
const $=id=>document.getElementById(id);
const GROUPS=[
  ['protein',T('🍗 Protein'),['chicken','chthigh','turkey','turkeysl','beef','veal','pork','porkneck','mince','lamb','rabbit','duck','liver','salmon','cod','tuna','tofu','egg','eggwhite','gyog','cottage','mozz','lentils','chickpeas','whitebean']],
  ['carb',T('🌾 Carbs & grains'),['oats','buckwheat','rice','pasta','quinoa','potato','sweetpot','bread','rye','tortilla','ricecake','filo','milk','yogurt']],
  ['veg',T('🥦 Vegetables'),Object.keys(FOODS).filter(k=>FOODS[k].veg)],
  ['fruit',T('🍎 Fruit & sweet'),['banana','apple','orange','berries','honey']],
  ['fat',T('🫒 Fats & extras'),['oil','avocado','pb','almonds','walnuts','feta','kashkaval','hummus']]
];
const CAT={};GROUPS.forEach(([g,,ids])=>ids.forEach(id=>CAT[id]=g));
const FATG={oil:8,avocado:50,pb:12,almonds:15,walnuts:12,feta:30,kashkaval:30,hummus:40};
const PANTRY=new Set(['oil','onion']);
const TYPES=[['breakfast',T('Breakfast')],['lunch',T('Lunch')],['dinner',T('Dinner')],['snack',T('Snack')]];
if(!Array.isArray(S.ck))S.ck=['chicken','rice','broccoli','tomato','oil'];
if(!S.ckMeal)S.ckMeal='lunch';

function share(type){
  const sl=LEVELS[S.level].slots.find(s=>s[0]===type);
  return sl?sl[1]:type==='snack'?.1:.3;
}
const rnd=(id,g)=>{const F=FOODS[id];if(F.unit)return Math.max(1,Math.round(g/F.unit))*F.unit;return g<25?Math.max(3,Math.round(g)):Math.round(g/5)*5};

function buildCustom(type,T,Pt){
  const sel=S.ck.filter(id=>FOODS[id]);
  const P=sel.filter(i=>CAT[i]==='protein').slice(0,2);
  let C=sel.filter(i=>CAT[i]==='carb');
  const fr=sel.filter(i=>CAT[i]==='fruit');
  if(type==='breakfast'||type==='snack'||!C.length)C=C.concat(fr);
  C=C.slice(0,2);
  const V=sel.filter(i=>CAT[i]==='veg').slice(0,3);
  const Fa=sel.filter(i=>CAT[i]==='fat').slice(0,1);
  const small=type==='snack';
  const items=[];
  const vg=type==='lunch'||type==='dinner'?(V.length>2?100:150):small?100:80;
  V.forEach(id=>items.push([id,vg]));
  Fa.forEach(id=>items.push([id,FATG[id]*(small?.5:1)]));
  const kc=list=>list.reduce((s,[id,g])=>s+FOODS[id].k*g/100,0);
  const pr=list=>list.reduce((s,[id,g])=>s+FOODS[id].p*g/100,0);
  let pItems=[];
  if(P.length){
    const need=Math.max(Pt*.7,Pt-pr(items));
    pItems=P.map(id=>[id,(need/P.length)/FOODS[id].p*100]);
    const cap=T*(C.length?.55:1);
    if(kc(pItems)>cap){const f=cap/kc(pItems);pItems=pItems.map(([id,g])=>[id,g*f])}
  }
  let rem=T-kc(items)-kc(pItems);
  if(rem<0&&Fa.length){items.forEach(x=>{if(CAT[x[0]]==='fat')x[1]/=2});rem=T-kc(items)-kc(pItems)}
  let cItems=[];
  if(C.length&&rem>0)cItems=C.map(id=>[id,(rem/C.length)/FOODS[id].k*100]);
  else if(!C.length&&pItems.length&&rem>0){const f=Math.min(2.5,(T-kc(items))/kc(pItems));pItems=pItems.map(([id,g])=>[id,g*f])}
  const all=[...pItems,...cItems,...items].map(([id,g])=>{const gg=FOODS[id].veg?g:rnd(id,g);return{id,g:gg,...macros(id,gg)}});
  const hints=[];
  if(!P.length)hints.push(T('Add a protein (meat, fish, eggs, yogurt, cottage cheese or legumes) for a balanced meal.'));
  if(!C.length&&type!=='snack')hints.push(T('Add a carb (grains, bread, potatoes or fruit) for energy.'));
  if(!V.length&&(type==='lunch'||type==='dinner'))hints.push(T('Add vegetables: more volume, fiber and vitamins for few calories.'));
  return{items:all,hints};
}

function recipes(type,T){
  const pool=type==='snack'?MEALS.snack:type==='breakfast'?MEALS.breakfast:MEALS.lunch.concat(MEALS.dinner);
  const sel=new Set(S.ck);
  return pool.map(tpl=>{
    const need=[...new Set(tpl.it.map(x=>x[0]))].filter(id=>!PANTRY.has(id));
    const miss=need.filter(id=>!sel.has(id));
    return{tpl,miss,cov:(need.length-miss.length)/need.length};
  }).filter(x=>x.cov>=.5).sort((a,b)=>b.cov-a.cov||a.miss.length-b.miss.length).slice(0,4)
    .map(x=>({...x,items:scale(x.tpl.it,T)}));
}

const tot=items=>items.reduce((s,i)=>({k:s.k+i.k,p:s.p+i.p,c:s.c+i.c,f:s.f+i.f}),{k:0,p:0,c:0,f:0});
const itemRows=items=>items.map((it,ii)=>{const F=FOODS[it.id];const u=F.unit?`${it.g/F.unit} ${I18N.unit(F,it.g/F.unit)}`:'';return`
  <li><button type="button" data-id="${it.id}" data-g="${it.g}"><span class="e">${F.e}</span>
  <span class="nm">${esc(F.n)}<small>${window.NA.macLine(it)}</small></span>
  <span class="g num">${it.g} ${G}${u?`<small>${u}</small>`:''}</span></button></li>`}).join('');

function render(){
  const b=base();if(!b.ok){$('ckOut').innerHTML=`<div class="card">${T('Fill in your weight, height and age on the Calculator tab first.')}</div>`;return}
  const t=target(S.level,b),L=LEVELS[S.level],type=S.ckMeal,sh=share(type),Tk=t.kcal*sh,Pt=t.pro*sh;
  $('ckMeal').innerHTML=TYPES.map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${k===type}">${n}</button>`).join('');
  $('ckTarget').innerHTML=T('{0} {1} plan: aim for <b>{2} kcal</b> and <b>{3} g protein</b> in this meal.',L.emoji,L.name,r(Tk),r(Pt));
  $('ckPick').innerHTML=GROUPS.map(([g,lab,ids])=>`<div class="grp"><h3>${lab}</h3><div class="chips">${
    ids.map(id=>`<button type="button" class="chip" data-id="${id}" aria-pressed="${S.ck.includes(id)}">${FOODS[id].e} ${esc(FOODS[id].n.replace(/ \(.*\)/,''))}</button>`).join('')}</div></div>`).join('');
  if(!S.ck.length){$('ckOut').innerHTML=`<div class="card"><p style="margin:0">${T('Tap the products you have at home, and your meal appears here.')}</p></div>`;return}
  const m=buildCustom(type,Tk,Pt),mt=tot(m.items),rs=recipes(type,Tk);
  const name=TYPES.find(x=>x[0]===type)[1];
  let h=`<article class="card meal">
    <div class="hd"><span class="tm">✨</span><div><span class="mealname">${T('Suggested {0} from your products',name.toLowerCase())}</span><h3>${T('Your balanced plate')}</h3></div><span class="kc num">${r(mt.k)} kcal</span></div>
    <p class="how">${T('Protein {0} g · Carbs {1} g · Fat {2} g.',r(mt.p),r(mt.c),r(mt.f))} ${type==='lunch'||type==='dinner'?T('Cook the protein (grill, bake or pan-fry with the measured oil), boil or bake the carbs, and steam or roast the vegetables.'):T('Combine and enjoy; weigh the calorie-dense items.')}</p>
    <ul class="items">${itemRows(m.items)}</ul>
    ${m.hints.length?`<p class="how" style="padding-bottom:12px">💡 ${m.hints.map(esc).join('<br>💡 ')}</p>`:''}
    ${m.items.length?`<button type="button" class="recb" data-crec="-1">${T('👩‍🍳 Recipe: how to cook it')}</button>`:''}
  </article>`;
  $('ckOut')._m={name,type,m,rs};
  if(rs.length)h+=`<h3 class="sub" style="margin:4px 4px 0">${T('Recipes you can make')}</h3>`+rs.map((x,xi)=>{const tt=tot(x.items);return`
    <article class="card meal"><div class="hd"><div><h3>${esc(x.tpl.n)} ${x.miss.length?`<span class="badge w">${T('missing {0}',x.miss.length)}</span>`:`<span class="badge">${T('you have all')}</span>`}</h3>
    ${x.miss.length?`<span class="miss">${T('Buy:')} ${x.miss.map(id=>esc(FOODS[id].n)).join(', ')}</span>`:''}</div><span class="kc num">${r(tt.k)} kcal</span></div>
    ${x.tpl.h?`<p class="how">👩‍🍳 ${esc(x.tpl.h)}</p>`:''}<ul class="items">${itemRows(x.items)}</ul>
    <button type="button" class="recb" data-crec="${xi}">${T('👩‍🍳 Recipe: how to cook it')}</button></article>`}).join('');
  $('ckOut').innerHTML=h;
}

$('ckMeal').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){S.ckMeal=b.dataset.k;save();render()}});
$('ckPick').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id;
  S.ck=S.ck.includes(id)?S.ck.filter(x=>x!==id):S.ck.concat(id);save();render()});
$('ckClear').addEventListener('click',()=>{S.ck=[];save();render()});
$('ckToday').addEventListener('click',()=>{
  const b=base();if(!b.ok)return;
  const d=new Date();d.setHours(12,0,0,0);
  const day=window.NA.buildDay(d,S.level,target(S.level,b)),ids=[];
  day.meals.forEach(m=>m.items.forEach(it=>{if(!ids.includes(it.id))ids.push(it.id)}));
  S.ck=ids;save();render();
  $('ckOut').scrollIntoView({behavior:'smooth',block:'start'});
});
$('ckOut').addEventListener('click',e=>{
  const rb=e.target.closest('[data-crec]');
  if(rb){const o=$('ckOut')._m,i=+rb.dataset.crec;
    if(i<0){const mt=tot(o.m.items);window.NA.openRecipe(T('{0} from your products',o.name),'',o.m.items,o.type,mt.k)}
    else{const x=o.rs[i];window.NA.openRecipe(x.tpl.n,x.tpl.h,x.items,o.type,tot(x.items).k)}
    return}
  const b=e.target.closest('[data-id]');if(!b)return;
  $('sheet').classList.remove('rec');
  const F=FOODS[b.dataset.id],g=+b.dataset.g,m=macros(b.dataset.id,g);
  window.NA.infoSheet(F,{g,...m})});
window.NA.VIEWS.cook=render;
})();
