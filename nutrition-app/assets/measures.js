// Household measures (v10): a second way to measure each product, shown under the grams.
// Count with sizes ("3 small potatoes"), pieces ("2 slices"), spoons ("1½ tbsp"), glasses ("⅓ glass") and ml / l.
// MEASURE.label(id, g) -> "≈ 3 small potatoes" (or ''); MEASURE.info(id) -> ["1 small potato = 100 g", ...] for the product sheet.
// Unit words are kept here in English and Bulgarian (BG adjectives follow the noun's gender m/f/n).
(function(){
const BG=I18N.BG;
// per food (grams): c=[small,medium,large] count, pc=one piece, w=whole numbers only, n=noun,
// sp=one tablespoon, spl=word after tbsp, gl=one glass (200 ml), ml=density g/ml (shows ml + glass)
const M={
  egg:{c:[45,55,65],w:1,n:'egg'}, eggwhite:{pc:33,w:1,n:'white'},
  potato:{c:[100,170,250],n:'potato'}, sweetpot:{c:[130,200,300],n:'sweetpot'},
  onion:{c:[70,110,170],n:'onion',sp:10,spl:'chopped',gl:130,gll:'chopped'}, tomato:{c:[80,120,200],n:'tomato'},
  cucumber:{c:[120,200,300],n:'cucumber'}, pepper:{c:[70,120,180],n:'pepper'},
  zucchini:{c:[150,250,350],n:'zucchini'}, carrot:{c:[50,75,110],n:'carrot'},
  eggplant:{c:[200,300,450],n:'eggplant'}, leek:{c:[90,130,180],n:'leek'},
  mushroom:{c:[10,18,30],w:1,n:'mushroom'},
  apple:{c:[120,150,200],n:'apple'}, banana:{c:[80,110,140],n:'banana'},
  orange:{c:[130,170,230],n:'orange'}, avocado:{c:[110,140,180],n:'avocado'},
  chicken:{c:[150,200,280],n:'fillet'}, turkey:{c:[150,200,280],n:'fillet'},
  pork:{c:[100,150,200],n:'steak'}, porkneck:{c:[120,180,250],n:'steak'}, veal:{c:[100,150,200],n:'steak'},
  lamb:{c:[120,180,250],n:'steak'}, rabbit:{c:[120,160,220],n:'rleg'}, liver:{pc:35,w:1,n:'liver'},
  beef:{pc:100,n:'patty',sp:15}, mince:{pc:100,n:'patty',sp:15}, tofu:{pc:200,n:'block'}, chthigh:{c:[90,110,130],w:1,n:'thigh'},
  salmon:{c:[120,150,200],n:'fillet'}, cod:{c:[120,170,250],n:'fillet'}, duck:{c:[150,200,250],n:'fillet'},
  bread:{pc:35,n:'slice'}, rye:{pc:35,n:'slice'}, tortilla:{pc:65,n:'tortilla'},
  ricecake:{pc:9,w:1,n:'cake'}, filo:{pc:22,w:1,n:'sheet'},
  turkeysl:{pc:15,w:1,n:'cslice'}, kashkaval:{pc:20,n:'cslice'}, mozz:{pc:20,n:'cslice'},
  tuna:{pc:120,n:'can'}, chickpeas:{pc:240,n:'can',gl:160},
  almonds:{pc:1.2,w:1,n:'almond'}, walnuts:{pc:3.3,w:1,n:'half'},
  oil:{sp:10}, honey:{sp:21}, pb:{sp:16}, hummus:{sp:15}, feta:{sp:10,spl:'crumbled'},
  gyog:{sp:20,ml:1.05}, yogurt:{ml:1.03}, milk:{ml:1.03}, cottage:{sp:20,gl:220},
  rice:{ml:.85,sp:13}, buckwheat:{ml:.85,sp:13}, quinoa:{ml:.85,sp:12}, lentils:{ml:.85,sp:13}, whitebean:{ml:.8,sp:12}, oats:{ml:.4,sp:6}, pasta:{gl:90},
  berries:{gl:140}, broccoli:{gl:75}, spinach:{gl:30}, salad:{gl:30}, beans:{gl:85}, peas:{gl:130}, cabbage:{gl:70}
};
// nouns: [EN one, EN many, BG one, BG many (count form), BG gender]
const N={
  egg:['egg','eggs','яйце','яйца','n'], white:['egg white','egg whites','белтък','белтъка','m'],
  potato:['potato','potatoes','картоф','картофа','m'], sweetpot:['sweet potato','sweet potatoes','сладък картоф','сладки картофа','m'],
  onion:['onion','onions','глава лук','глави лук','f'], tomato:['tomato','tomatoes','домат','домата','m'],
  cucumber:['cucumber','cucumbers','краставица','краставици','f'], pepper:['pepper','peppers','чушка','чушки','f'],
  zucchini:['zucchini','zucchini','тиквичка','тиквички','f'], carrot:['carrot','carrots','морков','моркова','m'],
  eggplant:['eggplant','eggplants','патладжан','патладжана','m'], leek:['leek','leeks','стрък праз','стръка праз','m'],
  mushroom:['mushroom','mushrooms','гъба','гъби','f'], apple:['apple','apples','ябълка','ябълки','f'],
  banana:['banana','bananas','банан','банана','m'], orange:['orange','oranges','портокал','портокала','m'],
  avocado:['avocado','avocados','авокадо','авокада','n'], fillet:['fillet','fillets','филе','филета','n'],
  thigh:['thigh','thighs','бутче','бутчета','n'], slice:['slice','slices','филия','филии','f'],
  cslice:['slice','slices','резен','резена','m'], tortilla:['tortilla','tortillas','тортила','тортили','f'],
  cake:['rice cake','rice cakes','оризовка','оризовки','f'], sheet:['sheet','sheets','кора','кори','f'],
  can:['can','cans','консерва','консерви','f'], almond:['almond','almonds','бадем','бадема','m'],
  half:['walnut half','walnut halves','половинка орех','половинки орех','f'],
  steak:['steak','steaks','пържола','пържоли','f'], rleg:['rabbit leg','rabbit legs','заешко бутче','заешки бутчета','n'],
  liver:['liver','livers','дробче','дробчета','n'], patty:['palm-size patty','palm-size patties','кюфте колкото длан','кюфтета колкото длан','n'],
  block:['block','blocks','пакет','пакета','m']
};
const SIZE_EN=['small','medium','large'];
const SIZE_BG={m:['малък','среден','голям'],f:['малка','средна','голяма'],n:['малко','средно','голямо'],p:['малки','средни','големи']};
const W=BG?{tbsp:'с.л.',tsp:'ч.л.',glass:'чаша',glasses:'чаши',ml:'мл',l:'л',chopped:'нарязан',crumbled:'натрошено',gl200:'1 чаша (200 мл)',g:'г'}
          :{tbsp:'tbsp',tsp:'tsp',glass:'glass',glasses:'glasses',ml:'ml',l:'l',chopped:'chopped',crumbled:'crumbled',gl200:'1 glass (200 ml)',g:'g'};

const FR=[[0,''],[.25,'¼'],[1/3,'⅓'],[.5,'½'],[2/3,'⅔'],[.75,'¾'],[1,'']];
function frac(v,step){             // step .5 -> halves only; otherwise quarters/thirds too
  let w=Math.floor(v),r=v-w,best=FR[0];
  FR.filter(f=>step!==.5||[0,.5,1].includes(f[0])).forEach(f=>{if(Math.abs(r-f[0])<Math.abs(r-best[0]))best=f});
  if(best[0]===1){w++;best=FR[0]}
  const s=(w?String(w):'')+best[1];
  return{s:s||'0',v:w+best[0]};
}
function noun(n,v,size){           // v = number, size = 0/1/2 or undefined
  const x=N[n];
  if(!BG)return(size!=null?SIZE_EN[size]+' ':'')+(v>1?x[1]:x[0]);
  const adj=size!=null?SIZE_BG[v>1?'p':x[4]][size]+' ':'';
  return adj+(v>1?x[3]:x[2]);
}
function count(m,g){
  let best=null;
  m.c.forEach((s,i)=>{
    const raw=g/s,n=m.w?Math.round(raw):Math.round(raw*2)/2;
    if(n<(m.w?1:.5))return;
    const err=Math.abs(n*s-g)/g+(i!==1?.04:0)+(n%1?.2:0);
    if(!best||err<best.err)best={n,i,err};
  });
  if(!best||best.err>.35)return'';
  return frac(best.n,.5).s+' '+noun(m.n,best.n,best.i);
}
function piece(m,g){
  const raw=g/m.pc,n=m.w?Math.round(raw):Math.round(raw*2)/2;
  if(n<(m.w?1:.5))return'';
  return frac(n,.5).s+' '+noun(m.n,n);
}
function spoon(m,g){
  const t=g/m.sp;let s;
  if(t<.75){const n=Math.max(.5,Math.round(t*3*2)/2);s=frac(n,.5).s+' '+W.tsp}
  else if(t<=8)s=frac(Math.round(t*2)/2,.5).s+' '+W.tbsp;
  else return'';
  return s+(m.spl?' '+W[m.spl]:'');
}
function glass(v){                 // v = number of 200 ml glasses
  if(v<.2)return'';
  const f=frac(v);return f.s+' '+(f.v>1?W.glasses:W.glass);
}
function ml(v){
  if(v>=1000)return String(Math.round(v/100)/10).replace('.',BG?',':'.')+' '+W.l;
  return(v<50?Math.max(5,Math.round(v/5)*5):Math.round(v/10)*10)+' '+W.ml;
}

function label(id,g){
  const m=M[id];if(!m||!g)return'';
  const out=[];
  if(m.c){const c=count(m,g);if(c)out.push(c)}
  if(m.pc){const p=piece(m,g);if(p)out.push(p)}
  if(m.sp&&((!out.length&&(!m.ml||g<=60))||(m.spl&&g<=40))){const s=spoon(m,g);if(s)out.push(s)}
  if(m.ml){const v=g/m.ml;out.push(ml(v));const gl=v>=40&&v<1000?glass(v/200):'';if(gl)out.push(gl)}
  else if(m.gl&&out.length<2){const gl=glass(g/m.gl);if(gl)out.push(gl+(m.gll?' '+W[m.gll]:''))}
  return out.length?'≈ '+out.slice(0,2).join(' · '):'';
}
function info(id){
  const m=M[id];if(!m)return[];
  const G1=v=>Math.round(v)+' '+W.g,L=[];
  if(m.c)m.c.forEach((s,i)=>L.push('1 '+noun(m.n,1,i)+' ≈ '+G1(s)));
  if(m.pc)L.push('1 '+noun(m.n,1)+' ≈ '+(m.pc<5?m.pc.toString().replace('.',BG?',':'.')+' '+W.g:G1(m.pc)));
  if(m.sp){L.push('1 '+W.tbsp+(m.spl?' '+W[m.spl]:'')+' ≈ '+G1(m.sp));if(!m.spl)L.push('1 '+W.tsp+' ≈ '+G1(m.sp/3))}
  if(m.ml)L.push(W.gl200+' ≈ '+G1(200*m.ml));
  else if(m.gl)L.push(W.gl200+(m.gll?' '+W[m.gll]:'')+' ≈ '+G1(m.gl));
  return L;
}
// short form for recipe steps: the first measure only, without "≈"
const short=(id,g)=>{const l=label(id,g);return l?l.slice(2).split(' · ')[0]:''};
window.MEASURE={label,info,short};
})();
