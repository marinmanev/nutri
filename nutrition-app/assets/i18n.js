// Language: English (default) or Bulgarian. Chosen on the Calculator tab, saved in nutri-app-v2.lang.
// T('English text {0}', x) returns the text in the chosen language. Static HTML is translated by I18N.dom().
(function(){
let st={};try{st=JSON.parse(localStorage.getItem('nutri-app-v2')||'{}')}catch(e){}
const LANG=st.lang==='bg'||st.lang==='en'?st.lang:((navigator.language||'').toLowerCase().indexOf('bg')===0?'bg':'en');
const BG=LANG==='bg';
const D=BG&&typeof BG_UI!=='undefined'?BG_UI:{};
const REV={};   // Bulgarian data text -> English (recipes detect dish types from the English names)
const fill=(s,a)=>a.length?String(s).replace(/\{(\d)\}/g,(m,i)=>a[+i]):s;
window.LANG=LANG;
window.LOC=BG?'bg-BG':'en-GB';
window.G=BG?'г':'g';
window.T=(s,...a)=>fill(D[s]!=null?D[s]:s,a);
const tr=(en,bg)=>{if(bg&&bg!==en){REV[bg]=en;return bg}return en};

function data(){
  if(!BG||typeof BG_DATA==='undefined')return;
  const B=BG_DATA;
  Object.keys(FOODS).forEach(id=>{const f=FOODS[id],b=B.foods[id];if(!b)return;
    f.en=f.n;f.n=tr(f.n,b[0]);f.i=tr(f.i,b[1]);if(b[2]){f.un=b[2];f.uns=b[3]}});
  Object.keys(MEALS).forEach(k=>MEALS[k].forEach((m,i)=>{const b=(B.meals[k]||[])[i];if(!b)return;
    m.en=m.n;m.n=tr(m.n,b[0]);if(m.h&&b[1])m.h=tr(m.h,b[1]);if(m.st&&b[2])m.st=b[2]}));
  Object.keys(LEVELS).forEach(k=>{const L=LEVELS[k],b=B.levels[k];if(!b)return;
    L.name=b.name;L.sub=b.sub;L.eat=b.eat;L.drink=b.drink;L.slots.forEach((s,i)=>{if(b.slots[i])s[2]=b.slots[i]})});
  if(B.tips&&B.tips.length===TIPS.length)B.tips.forEach((t,i)=>TIPS[i]=t);
}

// translates text nodes, placeholders, labels and [data-t] blocks inside root
function dom(root){
  document.documentElement.lang=LANG;
  if(!BG)return;
  root.querySelectorAll('[data-t]').forEach(el=>{const v=D[el.dataset.t];if(v!=null)el.innerHTML=v});
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);let n;const nodes=[];
  while((n=w.nextNode()))nodes.push(n);
  nodes.forEach(n=>{const t=n.nodeValue.trim();if(t&&D[t]!=null)n.nodeValue=n.nodeValue.replace(t,D[t])});
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>['placeholder','aria-label','title'].forEach(a=>{
    const v=el.getAttribute(a);if(v&&D[v]!=null)el.setAttribute(a,D[v])}));
  if(D[document.title])document.title=D[document.title];
}
// unit name for countable foods (egg): 1 яйце / 2 яйца
const unit=(F,n)=>BG?(n>1?(F.uns||F.un):F.un):F.un+(n>1?'s':'');
window.I18N={data,dom,en:s=>REV[s]||s,unit,BG};
})();
