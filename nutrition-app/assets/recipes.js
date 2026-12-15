// Step-by-step recipes for any meal (plan meals, Cook tab plates), built from its products and grams.
// window.NA.recipe(name, hint, items, type) -> {min, steps:[text], tip}. All texts go through T() (English / Bulgarian).
(function(){
const g=i=>`${i.g} ${G}`;
const nm=id=>FOODS[id].n.replace(/ \(.*\)/,'').toLowerCase();
const ng=i=>{const u=MEASURE.short(i.id,i.g);return`${nm(i.id)} (${g(i)}${u?' ≈ '+u:''})`};
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+T(' and ')+a[a.length-1];

// cooking minutes and how-to per product (phase: start = long cooking carbs, main = protein, veg = cooked veg)
const COOK={
  rice:['start',20,i=>T('Rinse {0} rice. Boil it in about twice as much water with a pinch of salt, covered, on low heat for 15 min (brown rice 25 min). Leave it covered 5 min.',g(i))],
  pasta:['start',12,i=>T('Boil {0} pasta in plenty of salted water for 9–11 min (al dente). Drain.',g(i))],
  quinoa:['start',15,i=>T('Rinse {0} quinoa well. Cook in twice as much water for 15 min until the water is gone.',g(i))],
  buckwheat:['start',15,i=>T('Rinse {0} buckwheat. Cook in twice as much water (or the milk) on low heat for 12–15 min.',g(i))],
  potato:['start',22,i=>T('Scrub or peel {0} potatoes, cut into pieces and boil in salted water for 15–20 min until soft (or bake at 200 °C for 30 min).',g(i))],
  sweetpot:['start',25,i=>T('Cut {0} sweet potato into cubes and bake at 200 °C for 25–30 min (or boil for 15 min).',g(i))],
  lentils:['start',20,i=>T('Rinse {0} lentils. Simmer in three times as much water for 15–20 min until soft.',g(i))],
  chicken:['main',15,i=>T('Season {0} chicken breast with salt, pepper, paprika and garlic. Pan-fry or grill 6–7 min per side until it is white inside (no pink).',g(i))],
  turkey:['main',10,i=>T('Cut {0} turkey into strips, season with salt, pepper and herbs, and pan-fry 6–8 min until cooked through.',g(i))],
  beef:['main',10,i=>T('Brown {0} beef mince in a hot pan for 6–8 min, breaking it up. Season with salt, pepper, garlic and herbs.',g(i))],
  salmon:['main',14,i=>T('Season {0} salmon with salt, pepper and lemon. Bake at 200 °C for 12–15 min or pan-fry 4 min per side.',g(i))],
  cod:['main',12,i=>T('Season {0} white fish with salt, pepper, lemon and dill. Bake at 200 °C for 12 min or pan-fry 3–4 min per side.',g(i))],
  tofu:['main',10,i=>T('Pat {0} tofu dry with a towel, cut into cubes and pan-fry 8 min until golden. Add soy sauce or spices.',g(i))],
  chickpeas:['main',4,i=>T('Rinse and drain {0} chickpeas. Warm them in the pan for 3 min with spices (cumin, paprika), or use them cold.',g(i))],
  broccoli:['veg',6,i=>T('Steam or boil {0} broccoli florets for 5–6 min (still a bit crunchy).',g(i))],
  beans:['veg',7,i=>T('Boil {0} green beans for 6–7 min, then drain.',g(i))],
  zucchini:['veg',6,i=>T('Slice {0} zucchini and pan-fry or grill 5–6 min.',g(i))],
  pepper:['veg',6,i=>T('Cut {0} bell pepper into strips and sauté 5–6 min (or eat raw).',g(i))],
  mushroom:['veg',6,i=>T('Slice {0} mushrooms and sauté 5–6 min until golden.',g(i))],
  carrot:['veg',8,i=>T('Slice {0} carrots and steam or boil for 8 min (or grate them raw).',g(i))],
  spinach:['veg',2,i=>T('Add {0} spinach to the pan for the last 1–2 min until it wilts.',g(i))],
  onion:['veg',4,i=>T('Chop {0} onion and soften it in the pan for 3–4 min.',g(i))],
  // v10: more meats and Bulgarian products
  pork:['main',15,i=>T('Cut {0} pork into steaks or strips and season with salt, pepper and paprika. Pan-fry or grill 5–7 min per side until cooked through (no pink).',g(i))],
  porkneck:['main',12,i=>T('Season {0} pork neck steak with salt, pepper and savory. Grill or pan-fry 5–6 min per side until cooked through.',g(i))],
  mince:['main',15,i=>T('Mix {0} mince with grated onion, salt, cumin and black pepper. Shape small kyufteta and grill or bake them 6–8 min per side until cooked through.',g(i))],
  lamb:['main',12,i=>T('Season {0} lamb with salt, pepper, thyme and garlic. Grill or pan-fry 4–6 min per side.',g(i))],
  rabbit:['main',55,i=>T('Season {0} rabbit pieces with salt, pepper, thyme and garlic. Bake covered with foil at 180 °C for 45 min, then 10 min without foil until golden.',g(i))],
  veal:['main',10,i=>T('Cut {0} veal into thin steaks or strips, season with salt, pepper and paprika, and pan-fry 3–4 min per side.',g(i))],
  duck:['main',15,i=>T('Season {0} duck breast with salt, pepper and thyme. Cook in a hot non-stick pan 4–5 min per side, let it rest 5 min, then slice.',g(i))],
  chthigh:['main',20,i=>T('Season {0} chicken thigh with salt, pepper, paprika and garlic. Bake at 200 °C for 25 min or pan-fry 7–8 min per side until cooked through.',g(i))],
  liver:['main',10,i=>T('Clean {0} chicken livers and fry them with a little onion 5–6 min until they are no longer pink inside. Add salt only at the end.',g(i))],
  whitebean:['start',90,i=>T('Soak {0} white beans overnight. Drain, cover with fresh water and simmer 60–90 min until soft. Add salt at the end.',g(i))],
  eggplant:['veg',15,i=>T('Cut {0} eggplant into slices or cubes, brush with a little oil and bake or grill 12–15 min (do not fry it).',g(i))],
  cabbage:['veg',20,i=>T('Chop {0} cabbage (rinse sauerkraut) and stew it with a little water, paprika and black pepper for 20 min, or eat it raw as a salad.',g(i))],
  leek:['veg',8,i=>T('Wash {0} leek well, cut it into rings and soften it in the pan for 6–8 min.',g(i))],
  peas:['veg',6,i=>T('Boil {0} peas for 5–6 min (frozen ones 3–4 min), then drain.',g(i))]
};
const RAWVEG=['salad','tomato','cucumber'];
const NUTS=['almonds','walnuts'];
const FRUIT=['banana','apple','orange','berries'];
const SPICE={chicken:'paprika, garlic and thyme',turkey:'oregano and garlic',beef:'cumin, garlic and parsley',salmon:'lemon and dill',cod:'lemon, dill and black pepper',
  tofu:'soy sauce, ginger and chili',egg:'black pepper and chives',lentils:'cumin and turmeric',chickpeas:'cumin and smoked paprika',
  pork:'paprika, savory and black pepper',porkneck:'paprika, savory and black pepper',mince:'cumin, savory and black pepper',lamb:'thyme, mint and garlic',rabbit:'thyme, bay leaf and garlic',veal:'paprika, bay leaf and parsley',duck:'thyme and black pepper',chthigh:'paprika, garlic and dill',liver:'paprika and black pepper',whitebean:'dried mint and savory'};

// dish template with its own steps (Bulgarian dishes): {id} in a step -> amount of that product
const own=name=>Object.keys(MEALS).reduce((a,k)=>a.concat(MEALS[k]),[]).find(m=>m.n===name&&m.st);
function amount(i){const F=FOODS[i.id];if(F.unit){const n=i.g/F.unit;return n+' '+I18N.unit(F,n)}return g(i)}

function recipe(name,hint,items,type){
  const ids=items.map(i=>i.id),has=id=>ids.includes(id),get=id=>items.find(i=>i.id===id);
  const txt=(I18N.en(name)+' '+I18N.en(hint||'')).toLowerCase();   // dish type is found from the English name
  const steps=[];let min=3;
  const oilG=has('oil')?get('oil').g:0;
  const fruit=items.filter(i=>FRUIT.includes(i.id)),nuts=items.filter(i=>NUTS.includes(i.id));
  const veg=items.filter(i=>FOODS[i.id].veg);
  const rawVeg=veg.filter(i=>RAWVEG.includes(i.id)||(/salad|raw/.test(txt)&&i.id!=='spinach'&&!COOK[i.id]));
  const toppings=[...nuts,...items.filter(i=>['honey','pb'].includes(i.id))];

  steps.push(veg.length&&fruit.length?T('Weigh all products (grams below) and wash the vegetables and fruit.'):
    veg.length?T('Weigh all products (grams below) and wash the vegetables.'):fruit.length?T('Weigh all products (grams below) and wash the fruit.'):T('Weigh all products (grams below).'));

  // ---- dishes with their own recipe
  const tpl=own(name);
  if(tpl){
    tpl.st.forEach(x=>steps.push(x.replace(/\{(\w+)\}/g,(m,id)=>has(id)?amount(get(id)):'')));
    const sp=items.find(i=>SPICE[i.id]);
    return{min:tpl.min||30,steps,tip:sp?T('Spices add taste with 0 kcal: try {0}.',T(SPICE[sp.id])):T('Use herbs, lemon and spices instead of sauces: they add taste without calories.')};
  }

  // ---- snacks: simple
  if(type==='snack'){
    if(has('egg')){steps.push(T('Boil {0} eggs for 9 min, cool in cold water and peel.',g(get('egg'))));min+=10}
    const cut=[...fruit,...veg].map(ng);
    if(cut.length)steps.push(T('Slice {0}.',list(cut)));
    const rest=items.filter(i=>!FOODS[i.id].veg&&!FRUIT.includes(i.id)&&i.id!=='egg').map(ng);
    if(rest.length)steps.push(T('Serve with {0}.',list(rest)));
    steps.push(T('Eat slowly, and drink a glass of water with it.'));
    return{min:min+2,steps,tip:T('Keep snacks ready in a box in the fridge, so you are not tempted by sweets.')};
  }

  // ---- porridge / oats
  if(has('oats')&&/overnight/.test(txt)){
    const liq=get('yogurt')||get('milk');
    steps.push(T('In a jar, mix {0} with {1}. Close it and keep it in the fridge overnight.',ng(get('oats')),liq?ng(liq):nm('yogurt')));
    steps.push(T('In the morning, top with {0}.',list([...fruit,...toppings].map(ng))));
    return{min:5,steps,tip:T('Make 2–3 jars at once: they keep 3 days in the fridge.')};
  }
  if(has('oats')&&/pancake/.test(txt)){
    steps.push(T('Blend {0} into a thick batter.',list(['oats','egg','banana'].filter(has).map(id=>ng(get(id))))));
    steps.push(T('Heat a non-stick pan on medium heat (a few drops of oil). Cook small pancakes 2 min per side until golden.'));
    const side=items.filter(i=>!['oats','egg','banana','oil'].includes(i.id));
    if(side.length)steps.push(T('Serve with {0}.',list(side.map(ng))));
    return{min:15,steps,tip:T('A pinch of cinnamon makes them sweeter without sugar.')};
  }
  if((has('oats')||has('buckwheat'))&&(has('milk')||/porridge|oatmeal/.test(txt))){
    const gr=has('oats')?get('oats'):get('buckwheat');
    steps.push(T('Put {0} in a small pot with {1}. Cook on low heat, stirring, {2} min until creamy.',ng(gr),has('milk')?ng(get('milk')):T('twice as much water'),gr.id==='oats'?'3–4':'12–15'));
    const top=[...fruit,...toppings,...items.filter(i=>['gyog','yogurt'].includes(i.id))];
    if(top.length)steps.push(T('Pour into a bowl and top with {0}.',list(top.map(ng))));
    return{min:gr.id==='oats'?8:18,steps,tip:T('Frozen berries are as healthy as fresh and cheaper.')};
  }
  if(/bowl|yogurt with|cottage cheese with/.test(txt)&&(has('gyog')||has('yogurt')||has('cottage'))&&!items.some(i=>COOK[i.id]&&COOK[i.id][0]==='main')){
    const base=get('gyog')||get('yogurt')||get('cottage');
    steps.push(T('Put {0} in a bowl.',ng(base)));
    const rest=items.filter(i=>i!==base);
    if(rest.length)steps.push(T('Add {0}.',list(rest.map(ng)))+(has('apple')?' '+T('Dice the apple first; add cinnamon if you like.'):''));
    if(hint)steps.push(hint);
    return{min:5,steps,tip:T('Greek yogurt has twice the protein of normal yogurt, so it keeps you full longer.')};
  }

  // ---- soup / stew
  const stew=/stew|curry|chili|goulash/.test(txt);
  if(/soup/.test(txt)||stew){
    const base=veg.filter(i=>['onion','carrot'].includes(i.id)).map(ng);
    steps.push(T('Heat {0} in a pot. Soften {1} for 4 min.',oilG?T('{0} g olive oil',oilG):T('a little oil'),base.length?list(base):T('the vegetables')));
    const inPot=items.filter(i=>!['oil','onion','carrot','gyog','yogurt','feta','bread','rye'].includes(i.id));
    const sp=inPot.find(i=>SPICE[i.id]);
    steps.push(T('Add {0} (cut in small pieces) and about {1} ml water. Season with salt, pepper{2}.',list(inPot.map(ng)),stew?'250':'600',sp?', '+T(SPICE[sp.id]):''));
    steps.push(T('Bring to a boil, then simmer with the lid on for {0} min until everything is soft.',has('chicken')||has('beef')?'25–30':'20')+(stew?' '+T('Stir now and then; add a little water if it gets dry.'):''));
    if(/blend/.test(txt))steps.push(T('Blend the soup until smooth (hand blender).'));
    const top=items.filter(i=>['gyog','yogurt','feta','bread','rye'].includes(i.id));
    if(top.length)steps.push(T('Serve with {0}.',list(top.map(ng))));
    return{min:has('chicken')?40:30,steps,tip:T('Soup is very filling for few calories. Cook a big pot and freeze portions.')};
  }

  // ---- eggs: omelette / scramble
  const eggy=has('egg')||has('eggwhite');
  if(eggy&&/omelette|scramble|eggs with|frittata|shakshuka/.test(txt)){
    const cooked=veg.filter(i=>!RAWVEG.includes(i.id)&&i.id!=='spinach');
    if(cooked.length){steps.push(T('Heat {0} in a non-stick pan. Sauté {1} for 4–5 min.',oilG?T('{0} g oil',oilG):T('a few drops of oil'),list(cooked.map(ng))));min+=5}
    if(has('spinach'))steps.push(T('Add {0} spinach and stir until it wilts (1 min).',g(get('spinach'))));
    steps.push(T('Whisk {0} with a pinch of salt and pepper. Pour into the pan and cook on medium-low heat {1} for 3–4 min until set.',
      list([get('egg'),get('eggwhite')].filter(Boolean).map(ng)),/scramble/.test(txt)?T('stirring gently'):T('without stirring')));
    if(has('feta')||has('mozz'))steps.push(T('Crumble {0} on top.',ng(get('feta')||get('mozz'))));
    const side=items.filter(i=>['bread','rye','tortilla'].includes(i.id)||RAWVEG.includes(i.id));
    if(side.length)steps.push(T('Serve with {0}.',list(side.map(ng)))+(side.some(i=>['bread','rye'].includes(i.id))?' '+T('Toast the bread if you like.'):''));
    return{min:min+8,steps,tip:T('Eggs are cheap, high-protein and keep you full until lunch.')};
  }
  if(has('tofu')&&/scramble/.test(txt)){
    steps.push(T('Heat {0} g oil, crumble {1} tofu into the pan with a pinch of turmeric, salt and pepper. Cook 5 min.',oilG||5,g(get('tofu'))));
    veg.forEach(i=>steps.push(COOK[i.id]?COOK[i.id][2](i):T('Add {0}.',ng(i))));
    if(has('bread'))steps.push(T('Serve on {0}, toasted.',ng(get('bread'))));
    return{min:12,steps,tip:T('Turmeric gives tofu the yellow colour of scrambled eggs.')};
  }

  // ---- general cooked meal (and sandwiches / toasts / salads / wraps)
  const parts={start:[],main:[],veg:[]};
  items.forEach(i=>{const c=COOK[i.id];if(!c)return;if(rawVeg.includes(i))return;
    if(i.id==='spinach'&&/salad/.test(txt))return;parts[c[0]].push(i)});
  if(has('egg'))parts.main.push({id:'egg',g:get('egg').g,boil:true});
  const startMin=Math.max(0,...parts.start.map(i=>COOK[i.id][1]));
  const mainMin=parts.main.reduce((s,i)=>s+(i.boil?9:COOK[i.id][1]),0);
  const vegMin=Math.max(0,...parts.veg.map(i=>COOK[i.id][1]));
  const panP=['chicken','turkey','beef','tofu','chickpeas','pork','porkneck','mince','lamb','veal','duck','chthigh','liver'];
  parts.start.forEach(i=>steps.push(COOK[i.id][2](i)+(parts.main.length||parts.veg.length?' '+T('Meanwhile, go on with the next steps.'):'')));
  const cutList=[...rawVeg,...items.filter(i=>i.id==='avocado')];
  if(cutList.length)steps.push(T('Cut {0}.',list(cutList.map(ng)))+(has('avocado')?' '+T('Mash the avocado with a fork, salt and lemon.'):''));
  parts.main.forEach(i=>{
    if(i.boil)steps.push(T('Boil {0} eggs for {1} min, cool in cold water and peel.',g(i),/soft|poach/.test(txt)?'7':'9'));
    else steps.push(COOK[i.id][2](i)+(oilG&&!/drizzle/.test(txt)&&panP.includes(i.id)?' '+T('Use {0} g of the oil for the pan.',Math.min(oilG,5)):''));
  });
  if(parts.veg.length){
    const fry=parts.veg.filter(i=>['zucchini','pepper','mushroom','onion','spinach'].includes(i.id));
    parts.veg.filter(i=>!fry.includes(i)).forEach(i=>steps.push(COOK[i.id][2](i)));
    if(fry.length)steps.push(fry.length===1?COOK[fry[0].id][2](fry[0]):T('In the same pan, sauté {0} for 5–6 min (spinach only the last minute).',list(fry.map(ng))));
  }
  if(has('tuna'))steps.push(T('Drain {0} tuna and break it up with a fork.',g(get('tuna'))));
  const cold=items.filter(i=>['turkeysl','mozz','feta','hummus','gyog','yogurt','cottage','tortilla','bread','rye','ricecake'].includes(i.id));
  if(/wrap|tortilla/.test(txt)&&has('tortilla'))steps.push(T('Warm the tortilla 30 s per side in a dry pan. Fill it with everything and roll it up.')+(has('gyog')?' '+T('Use the yogurt as a sauce (with garlic and a pinch of salt).'):''));
  else if(/sandwich|toast/.test(txt)&&(has('bread')||has('rye')))steps.push(T('Toast the bread and put {0} on top.',list(items.filter(i=>!['bread','rye','oil'].includes(i.id)).map(i=>nm(i.id)))));
  else if(/salad/.test(txt)){
    steps.push(T('Put everything in a big bowl.')+' '+(oilG?T('Mix {0} g olive oil with lemon juice, salt and pepper and pour it over.',oilG):T('Add lemon juice, salt and pepper.'))+' '+T('Toss well.'));
    if(cold.length)steps.push(T('Add {0}.',list(cold.map(ng))));
  }else{
    let s=T('Put it all on a plate.');
    if(oilG&&(/drizzle/.test(txt)||!panP.some(has)))s+=' '+T('Drizzle {0} g olive oil on top.',oilG);
    if(cold.length)s+=' '+T('Add {0}.',list(cold.map(ng)));
    if(fruit.length||toppings.length)s+=' '+T('{0} on top or on the side.',list([...fruit,...toppings].map(ng)));
    steps.push(s);
  }
  if(hint)steps.push(T('Serve: {0}',hint));
  const p=parts.main.find(i=>SPICE[i.id])||items.find(i=>SPICE[i.id]);
  const tip=p?T('Spices add taste with 0 kcal: try {0}.',T(SPICE[p.id])):T('Use herbs, lemon and spices instead of sauces: they add taste without calories.');
  min+=Math.max(startMin,mainMin+vegMin)+3;
  return{min:Math.round(min/5)*5||5,steps,tip};
}

/** Opens the bottom sheet with a recipe. */
function openRecipe(name,hint,items,type,kcal){
  const R=recipe(name,hint,items,type),$=id=>document.getElementById(id),esc=window.NA.esc;
  $('shT').textContent='👩‍🍳 '+name;
  $('shG').textContent=T('About {0} min · {1} kcal · 1 portion',R.min,Math.round(kcal||items.reduce((s,i)=>s+i.k,0)));
  $('shPer').innerHTML='';
  $('shI').innerHTML=`<h4 class="rh">${T('🛒 Ingredients')}</h4><ul class="ing">${items.map(i=>{const F=FOODS[i.id];const u=MEASURE.label(i.id,i.g);return`<li><span>${F.e} ${esc(F.n)}</span><b>${i.g} ${G}${u?`<small>${u}</small>`:''}</b></li>`}).join('')}
    <li><span>${T('🧂 Salt, pepper, herbs, lemon')}</span><b>${T('to taste')}</b></li></ul>
    <h4 class="rh">${T('🔥 How to cook')}</h4><ol class="steps">${R.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
    <p class="rtip">💡 ${esc(R.tip)}</p>`;
  $('sheet').classList.add('on','rec');$('shClose').focus();
}
window.NA.recipe=recipe;
window.NA.openRecipe=openRecipe;
})();
