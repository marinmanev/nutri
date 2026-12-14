// Gym tab: 30/60/90-day programs (Easy / Medium / Hard), a workout and a challenge for every day,
// every exercise explained (sets, reps, rest, how-to, tips) with an animated stick figure.
(function(){
const {S,save,r,esc}=window.NA;
const $=id=>document.getElementById(id);
const L=(en,bg)=>LANG==='bg'?bg:en;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};

/* ---------- stick-figure animation ----------
   A pose = [head x,y, neck x,y, hip x,y, elbow1 x,y, wrist1 x,y, elbow2 x,y, wrist2 x,y, knee1 x,y, foot1 x,y, knee2 x,y, foot2 x,y]
   Each exercise has 2+ poses; SVG <animate> moves every joint between them. */
const ST=[50,13,50,22,50,52,50,37,50,51,50,37,50,51,50,71,50,91,50,71,50,91];
const P=(...a)=>a;
const BONES=[[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[7,8],[2,9],[9,10]]; // joint index pairs (0 head,1 neck,2 hip,3 e1,4 w1,5 e2,6 w2,7 k1,8 f1,9 k2,10 f2)
const EX={
squat:{n:['Barbell back squat','Клек с щанга'],m:['Thighs, glutes, core','Бедра, седалище, корем'],eq:['Barbell, squat rack','Щанга, стойка за клек'],kind:'comp',prop:'plate',
  p:[P(50,13,50,22,50,52,42,28,47,21,42,28,47,21,52,71,50,91,52,71,50,91),P(47,31,45,39,35,65,37,45,42,38,37,45,42,38,56,68,50,91,56,68,50,91)],
  how:[['Put the bar on your upper back (not on the neck). Feet shoulder-width, toes slightly out.','Сложи щангата на горната част на гърба (не на врата). Стъпала на ширината на раменете, пръстите леко навън.'],
    ['Breathe in, tighten your belly, and sit back and down like onto a chair.','Вдишай, стегни корема и седни назад и надолу като на стол.'],
    ['Go down until your thighs are about parallel to the floor. Keep your chest up and knees over the toes.','Слез, докато бедрата са почти успоредни на пода. Гърдите са нагоре, коленете над пръстите.'],
    ['Push the floor away through the whole foot and stand up. Breathe out at the top.','Избутай пода с цялото стъпало и се изправи. Издишай горе.']],
  tip:['Heels stay on the floor; back stays straight the whole time.','Петите остават на пода; гърбът е прав през цялото време.'],
  easy:['Goblet squat with a dumbbell, or squat to a bench.','Клек с дъмбел пред гърдите или клек до пейка.']},
goblet:{n:['Goblet squat','Клек с дъмбел (гоблет)'],m:['Thighs, glutes','Бедра, седалище'],eq:['Dumbbell or kettlebell','Дъмбел или пудовка'],kind:'comp',prop:'db',
  p:[P(50,13,50,22,50,52,56,34,56,28,56,34,56,28,52,71,50,91,52,71,50,91),P(48,30,46,38,36,65,52,48,53,42,52,48,53,42,56,68,50,91,56,68,50,91)],
  how:[['Hold one dumbbell close to your chest with both hands.','Дръж един дъмбел до гърдите с двете ръце.'],
    ['Feet a bit wider than hips. Sit down between your knees.','Стъпала малко по-широко от таза. Седни надолу между коленете.'],
    ['Elbows go inside the knees at the bottom. Chest stays up.','Долу лактите са от вътрешната страна на коленете. Гърдите са нагоре.'],
    ['Stand up by pushing through your heels.','Изправи се, като натискаш с петите.']],
  tip:['A great first squat: the weight in front keeps your back straight.','Чудесен първи клек: тежестта отпред държи гърба прав.'],
  easy:['Bodyweight squat to a chair.','Клек без тежест до стол.']},
rdl:{n:['Romanian deadlift','Румънска мъртва тяга'],m:['Hamstrings, glutes, lower back','Задно бедро, седалище, кръст'],eq:['Barbell or dumbbells','Щанга или дъмбели'],kind:'comp',prop:'plate',
  p:[P(50,13,50,22,50,52,51,37,52,52,51,37,52,52,50,71,50,91,50,71,50,91),P(73,37,66,40,40,53,66,52,66,64,66,52,66,64,48,71,50,91,48,71,50,91)],
  how:[['Stand tall holding the bar in front of your thighs, knees slightly bent.','Изправи се с щангата пред бедрата, коленете леко свити.'],
    ['Push your hips back and let the bar slide down along your legs.','Избутай таза назад и плъзни щангата надолу по краката.'],
    ['Stop when you feel a stretch behind the thighs (about mid-shin). Back stays flat.','Спри, когато усетиш разтягане в задното бедро (около средата на подбедрицата). Гърбът е прав.'],
    ['Squeeze your glutes and bring the hips forward to stand up.','Стегни седалището и избутай таза напред, за да се изправиш.']],
  tip:['It is a hip movement, not a squat: knees bend only a little.','Движението е от таза, не е клек: коленете се свиват съвсем малко.'],
  easy:['Use two light dumbbells and a shorter range.','Използвай два леки дъмбела и по-малка амплитуда.']},
lunge:{n:['Dumbbell lunges','Напади с дъмбели'],m:['Thighs, glutes, balance','Бедра, седалище, баланс'],eq:['Two dumbbells','Два дъмбела'],kind:'comp',prop:'db',
  p:[P(50,13,50,22,50,52,50,37,50,51,50,37,50,51,58,71,64,91,42,72,36,91),P(50,25,50,34,50,64,50,49,50,62,50,49,50,62,64,72,64,91,42,86,30,91)],
  how:[['Stand with a dumbbell in each hand, arms down.','Застани с дъмбел във всяка ръка, ръцете надолу.'],
    ['Take a big step forward and lower your back knee towards the floor.','Направи голяма крачка напред и спусни задното коляно към пода.'],
    ['Both knees bend to about 90°. Front knee stays over the ankle.','Двете колена се свиват до около 90°. Предното коляно е над глезена.'],
    ['Push through the front heel back to standing. Switch legs.','Избутай се с предната пета обратно в изправено положение. Смени крака.']],
  tip:['Keep your body upright, like going down in a lift.','Тялото остава изправено, като в асансьор надолу.'],
  easy:['Without weights, holding a wall for balance.','Без тежести, с ръка на стената за баланс.']},
hip:{n:['Hip thrust','Хип тръст (повдигане на таза)'],m:['Glutes, hamstrings','Седалище, задно бедро'],eq:['Bench, barbell or dumbbell','Пейка, щанга или дъмбел'],kind:'comp',prop:'plate',scene:'benchLow',
  p:[P(21,64,30,68,44,82,38,74,46,78,38,74,46,78,60,66,66,91,60,66,66,91),P(21,64,30,68,50,66,40,64,48,62,40,64,48,62,63,66,66,91,63,66,66,91)],
  how:[['Sit on the floor with your upper back against a bench. Weight on your hips.','Седни на пода с горната част на гърба на пейка. Тежестта е на таза.'],
    ['Feet flat, about hip-width, knees bent.','Стъпалата са на пода, на ширината на таза, коленете свити.'],
    ['Push through your heels and lift the hips until your body is straight from knees to shoulders.','Натисни с петите и вдигни таза, докато тялото е право от коленете до раменете.'],
    ['Squeeze the glutes 1 second at the top, then lower slowly.','Стегни седалището 1 секунда горе, после спусни бавно.']],
  tip:['Chin stays tucked; do not arch the lower back.','Брадичката е прибрана; не извивай кръста.'],
  easy:['Glute bridge on the floor without weight.','Глутеус мост на пода без тежест.']},
bench:{n:['Bench press','Лежанка (изтласкване от лег)'],m:['Chest, shoulders, triceps','Гърди, рамене, трицепс'],eq:['Barbell, flat bench','Щанга, хоризонтална пейка'],kind:'comp',prop:'plate',scene:'bench',
  p:[P(22,62,31,64,60,65,35,52,33,38,35,52,33,38,72,58,80,90,72,58,80,90),P(22,62,31,64,60,65,41,66,34,55,41,66,34,55,72,58,80,90,72,58,80,90)],
  how:[['Lie on the bench, eyes under the bar, feet flat on the floor.','Легни на пейката, очите под щангата, стъпалата на пода.'],
    ['Grip a bit wider than shoulders. Squeeze the shoulder blades together.','Хвани малко по-широко от раменете. Събери лопатките.'],
    ['Lower the bar slowly to the middle of your chest, elbows about 45° from the body.','Спусни бавно щангата към средата на гърдите, лактите на около 45° от тялото.'],
    ['Press the bar up until the arms are straight. Breathe out as you push.','Изтласкай щангата нагоре, докато ръцете се изпънат. Издишай при натискането.']],
  tip:['Use a spotter or safety bars when it gets heavy.','Използвай партньор или предпазители, когато стане тежко.'],
  easy:['Dumbbell bench press or push-ups.','Изтласкване с дъмбели или лицеви опори.']},
ohp:{n:['Dumbbell shoulder press','Раменна преса с дъмбели'],m:['Shoulders, triceps','Рамене, трицепс'],eq:['Two dumbbells','Два дъмбела'],kind:'comp',prop:'db',
  p:[P(50,13,50,22,50,52,56,30,55,20,56,30,55,20,50,71,50,91,50,71,50,91),P(50,13,50,22,50,52,53,6,52,-7,53,6,52,-7,50,71,50,91,50,71,50,91)],
  how:[['Stand or sit, dumbbells at shoulder height, palms forward.','Застани прав или седни, дъмбелите на нивото на раменете, дланите напред.'],
    ['Tighten your belly and glutes so the back does not arch.','Стегни корема и седалището, за да не се извива гърбът.'],
    ['Press the dumbbells up until the arms are straight above your head.','Изтласкай дъмбелите нагоре, докато ръцете се изпънат над главата.'],
    ['Lower them slowly back to the shoulders.','Спусни ги бавно обратно до раменете.']],
  tip:['Do not lean back; the weights move in a straight line up.','Не се накланяй назад; тежестите се движат право нагоре.'],
  easy:['Seated with back support and light dumbbells.','Седнал с облегалка и леки дъмбели.']},
pushup:{n:['Push-ups','Лицеви опори'],m:['Chest, triceps, core','Гърди, трицепс, корем'],eq:['Bodyweight','Собствено тегло'],kind:'bw',
  p:[P(22,64,30,68,58,77,30,79,30,90,30,79,30,90,73,83,87,90,73,83,87,90),P(22,80,30,83,58,85,40,82,30,90,40,82,30,90,73,88,87,90,73,88,87,90)],
  how:[['Hands under the shoulders, body straight from head to heels.','Ръцете под раменете, тялото право от главата до петите.'],
    ['Tighten your belly and glutes.','Стегни корема и седалището.'],
    ['Bend the elbows and lower the chest almost to the floor.','Свий лактите и спусни гърдите почти до пода.'],
    ['Push the floor away back to the start.','Избутай пода и се върни в началото.']],
  tip:['Hips do not sag or stick up.','Тазът не пропада и не стърчи нагоре.'],
  easy:['On your knees, or hands on a bench (incline).','На колене или с ръце на пейка (наклонени).']},
pullup:{n:['Pull-ups / lat pulldown','Набирания / скрипец за гръб'],m:['Back (lats), biceps','Гръб (широк гръбен), бицепс'],eq:['Pull-up bar or lat pulldown machine','Лост или машина скрипец'],kind:'bw',scene:'bar',
  p:[P(55,13,50,22,50,52,50,12,50,2,50,12,50,2,50,71,50,90,50,71,50,90),P(56,0,50,9,50,39,40,8,50,2,40,8,50,2,52,57,50,76,52,57,50,76)],
  how:[['Hang from the bar with hands a bit wider than shoulders, palms forward.','Увисни на лоста с ръце малко по-широко от раменете, дланите напред.'],
    ['Pull the shoulder blades down first, then pull your chest towards the bar.','Първо дръпни лопатките надолу, после изтегли гърдите към лоста.'],
    ['Go up until your chin is over the bar.','Качи се, докато брадичката мине над лоста.'],
    ['Lower yourself slowly until the arms are straight.','Спусни се бавно, докато ръцете се изпънат.']],
  tip:['No swinging: slow and controlled is stronger.','Без люлеене: бавно и контролирано е по-силно.'],
  easy:['Lat pulldown machine or assisted pull-up machine.','Машина скрипец или машина с помощ за набиране.']},
row:{n:['Bent-over barbell row','Гребане с щанга в наклон'],m:['Upper back, biceps','Горна част на гърба, бицепс'],eq:['Barbell or dumbbells','Щанга или дъмбели'],kind:'comp',prop:'plate',
  p:[P(74,39,66,42,40,53,66,54,66,66,66,54,66,66,48,71,50,91,48,71,50,91),P(74,39,66,42,40,53,56,38,60,52,56,38,60,52,48,71,50,91,48,71,50,91)],
  how:[['Hold the bar, bend the knees a little and lean forward with a flat back.','Хвани щангата, свий леко коленете и се наведи напред с прав гръб.'],
    ['Let the arms hang straight down.','Ръцете висят право надолу.'],
    ['Pull the bar to your belly, elbows close to the body.','Изтегли щангата към корема, лактите близо до тялото.'],
    ['Squeeze the shoulder blades, then lower slowly.','Събери лопатките, после спусни бавно.']],
  tip:['Keep the back still; only the arms move.','Гърбът стои неподвижен; движат се само ръцете.'],
  easy:['One-arm dumbbell row with a hand on a bench.','Гребане с един дъмбел и ръка на пейка.']},
curl:{n:['Dumbbell biceps curl','Бицепсово сгъване с дъмбели'],m:['Biceps','Бицепс'],eq:['Two dumbbells','Два дъмбела'],kind:'iso',prop:'db',
  p:[P(50,13,50,22,50,52,51,37,52,52,51,37,52,52,50,71,50,91,50,71,50,91),P(50,13,50,22,50,52,51,38,59,27,51,38,59,27,50,71,50,91,50,71,50,91)],
  how:[['Stand tall, a dumbbell in each hand, palms forward.','Застани изправен, с дъмбел във всяка ръка, дланите напред.'],
    ['Keep the elbows at your sides.','Лактите остават до тялото.'],
    ['Curl the weights up to your shoulders.','Сгъни тежестите нагоре към раменете.'],
    ['Lower slowly until the arms are straight.','Спусни бавно, докато ръцете се изпънат.']],
  tip:['Do not swing the body; use a weight you can control.','Не люлей тялото; използвай тежест, която контролираш.'],
  easy:['Lighter dumbbells, one arm at a time.','По-леки дъмбели, по една ръка.']},
dips:{n:['Bench dips','Кофички на пейка'],m:['Triceps, chest','Трицепс, гърди'],eq:['Bench','Пейка'],kind:'bw',scene:'benchBack',
  p:[P(43,31,39,40,42,63,36,51,33,61,36,51,33,61,62,71,78,90,62,71,78,90),P(44,43,40,52,42,76,26,55,33,61,26,55,33,61,62,77,78,90,62,77,78,90)],
  how:[['Sit on the edge of a bench, hands next to your hips.','Седни на ръба на пейка, ръцете до таза.'],
    ['Move the hips off the bench, legs in front of you.','Изнеси таза пред пейката, краката са напред.'],
    ['Bend the elbows straight back and lower the body.','Свий лактите право назад и спусни тялото.'],
    ['Push up until the arms are straight.','Изтласкай се нагоре, докато ръцете се изпънат.']],
  tip:['Keep shoulders down, away from the ears.','Раменете са долу, далеч от ушите.'],
  easy:['Bend the knees and keep the feet closer.','Свий коленете и приближи стъпалата.']},
lateral:{n:['Lateral raises','Странично разтваряне с дъмбели'],m:['Side shoulders','Странични рамене'],eq:['Two light dumbbells','Два леки дъмбела'],kind:'iso',prop:'db2',front:1,
  p:[P(50,13,50,22,50,52,45,36,43,50,55,36,57,50,46,71,45,91,54,71,55,91),P(50,13,50,22,50,52,37,24,25,23,63,24,75,23,46,71,45,91,54,71,55,91)],
  how:[['Stand with light dumbbells at your sides.','Застани с леки дъмбели до тялото.'],
    ['Slightly bend the elbows.','Свий леко лактите.'],
    ['Raise the arms to the sides up to shoulder height.','Вдигни ръцете встрани до височината на раменете.'],
    ['Lower slowly in 2–3 seconds.','Спусни бавно за 2–3 секунди.']],
  tip:['Lead with the elbows, not the hands. Light weight is enough.','Води движението с лактите, не с китките. Леката тежест е достатъчна.'],
  easy:['One arm at a time or with water bottles.','По една ръка или с бутилки вода.']},
plank:{n:['Plank','Планк'],m:['Core (belly), shoulders','Корем, рамене'],eq:['Mat','Постелка'],kind:'time',
  p:[P(23,66,31,70,58,72,31,88,41,90,31,88,41,90,72,79,87,90,72,79,87,90),P(23,65,31,69,58,70,31,88,41,90,31,88,41,90,72,78,87,90,72,78,87,90)],
  how:[['Forearms on the floor, elbows under the shoulders.','Предмишниците на пода, лактите под раменете.'],
    ['Legs straight, on your toes.','Краката изпънати, на пръсти.'],
    ['Make a straight line from head to heels. Tighten belly and glutes.','Тялото е права линия от главата до петите. Стегни корема и седалището.'],
    ['Breathe calmly and hold for the time.','Дишай спокойно и задръж за времето.']],
  tip:['Stop when the hips start to sag.','Спри, когато тазът започне да пада.'],
  easy:['On your knees.','На колене.']},
crunch:{n:['Crunches','Коремни преси'],m:['Abs','Прав коремен мускул'],eq:['Mat','Постелка'],kind:'bw',
  p:[P(18,83,28,86,52,88,22,76,17,80,22,76,17,80,64,70,74,90,64,70,74,90),P(26,70,34,77,52,88,31,67,25,71,31,67,25,71,64,70,74,90,64,70,74,90)],
  how:[['Lie on your back, knees bent, feet on the floor.','Легни по гръб, коленете свити, стъпалата на пода.'],
    ['Hands lightly behind the head (do not pull the neck).','Ръцете леко зад главата (не дърпай врата).'],
    ['Lift the shoulders off the floor by tightening the belly.','Повдигни раменете от пода, като стегнеш корема.'],
    ['Lower slowly.','Спусни бавно.']],
  tip:['Small, slow movement; breathe out on the way up.','Малко, бавно движение; издишай при повдигането.'],
  easy:['Hands on the thighs, smaller range.','Ръцете на бедрата, по-малко движение.']},
legraise:{n:['Lying leg raises','Повдигане на краката от лег'],m:['Lower abs','Долен корем'],eq:['Mat','Постелка'],kind:'bw',
  p:[P(18,84,28,86,54,88,40,88,52,90,40,88,52,90,70,88,86,88,70,88,86,88),P(18,84,28,86,54,88,40,88,52,90,40,88,52,90,62,72,70,56,62,72,70,56)],
  how:[['Lie on your back, hands under the hips or next to you.','Легни по гръб, ръцете под таза или до тялото.'],
    ['Keep the legs straight and together.','Краката са изпънати и събрани.'],
    ['Lift the legs up to about 90°.','Вдигни краката до около 90°.'],
    ['Lower slowly, stop before they touch the floor.','Спусни бавно и спри, преди да докоснат пода.']],
  tip:['Press the lower back into the floor all the time.','Притискай кръста в пода през цялото време.'],
  easy:['Bend the knees.','Свий коленете.']},
climbers:{n:['Mountain climbers','Катерачи'],m:['Core, cardio','Корем, кардио'],eq:['Bodyweight','Собствено тегло'],kind:'bw',fast:1,
  p:[P(22,66,30,69,56,73,30,80,30,90,30,80,30,90,42,79,52,90,70,81,86,90),P(22,66,30,69,56,73,30,80,30,90,30,80,30,90,70,81,86,90,42,79,52,90)],
  how:[['Start in a high plank, hands under the shoulders.','Започни от висок планк, ръцете под раменете.'],
    ['Pull one knee to the chest.','Придърпай едното коляно към гърдите.'],
    ['Switch legs quickly, like running.','Смени краката бързо, като при бягане.'],
    ['Keep the hips low and the back flat.','Тазът е нисък, гърбът е прав.']],
  tip:['Go fast, but keep the shoulders over the hands.','Движи се бързо, но раменете остават над ръцете.'],
  easy:['Slow steps instead of jumps.','Бавни стъпки вместо скокове.']},
jacks:{n:['Jumping jacks','Звездички (джъмпинг джакс)'],m:['Full body, cardio','Цяло тяло, кардио'],eq:['Bodyweight','Собствено тегло'],kind:'bw',fast:1,front:1,
  p:[P(50,13,50,22,50,52,46,37,45,51,54,37,55,51,48,71,48,91,52,71,52,91),P(50,10,50,19,50,49,39,9,36,-2,61,9,64,-2,42,69,36,91,58,69,64,91)],
  how:[['Stand with feet together, arms down.','Застани със събрани стъпала, ръцете надолу.'],
    ['Jump and open the legs while the arms go up over the head.','Скочи, разтвори краката и вдигни ръцете над главата.'],
    ['Jump back to the start.','Скочи обратно в началото.'],
    ['Land softly on the balls of your feet.','Приземявай се меко на предната част на стъпалото.']],
  tip:['Keep a steady rhythm and breathe.','Поддържай равномерен ритъм и дишай.'],
  easy:['Step out to the side instead of jumping.','Стъпка встрани вместо скок.']},
burpee:{n:['Burpees','Бърпи'],m:['Full body, cardio','Цяло тяло, кардио'],eq:['Bodyweight','Собствено тегло'],kind:'bw',
  p:[P(50,13,50,22,50,52,50,37,50,51,50,37,50,51,50,71,50,91,50,71,50,91),
     P(58,48,52,56,42,72,52,72,54,90,52,72,54,90,54,74,48,91,54,74,48,91),
     P(24,66,31,69,58,76,30,80,30,90,30,80,30,90,73,83,88,90,73,83,88,90),
     P(58,48,52,56,42,72,52,72,54,90,52,72,54,90,54,74,48,91,54,74,48,91),
     P(50,3,50,12,50,42,51,1,52,-10,51,1,52,-10,50,62,50,82,50,62,50,82)],
  how:[['Stand, then squat down and put your hands on the floor.','Застани, после клекни и сложи ръцете на пода.'],
    ['Jump or step the feet back into a plank.','Скочи или стъпи с краката назад в планк.'],
    ['Bring the feet back to the hands.','Върни краката до ръцете.'],
    ['Jump up with the arms over your head.','Скочи нагоре с ръце над главата.']],
  tip:['Keep the belly tight in the plank part.','Коремът е стегнат в планка.'],
  easy:['Step back instead of jumping, no jump at the end.','Стъпвай назад вместо скок и без скок накрая.']},
calf:{n:['Calf raises','Повдигане на пръсти'],m:['Calves','Прасци'],eq:['Step or floor, dumbbells','Стъпало или под, дъмбели'],kind:'iso',prop:'db',
  p:[P(50,13,50,22,50,52,50,37,50,51,50,37,50,51,50,71,50,91,50,71,50,91),P(50,7,50,16,50,46,50,31,50,45,50,31,50,45,50,65,52,86,50,65,52,86)],
  how:[['Stand tall, dumbbells in the hands (optional).','Застани изправен, с дъмбели в ръцете (по желание).'],
    ['Rise up on your toes as high as you can.','Повдигни се на пръсти колкото можеш по-високо.'],
    ['Hold 1 second at the top.','Задръж 1 секунда горе.'],
    ['Lower the heels slowly.','Спусни петите бавно.']],
  tip:['On a step you get a bigger stretch.','На стъпало разтягането е по-голямо.'],
  easy:['Without weights, hold a wall.','Без тежести, с ръка на стената.']},
cardio:{n:['Treadmill jog / brisk walk','Бягане или бързо ходене на пътека'],m:['Heart, legs','Сърце, крака'],eq:['Treadmill or outside','Бягаща пътека или навън'],kind:'cardio',fast:1,scene:'tread',
  p:[P(54,12,53,21,50,50,58,34,64,42,44,34,40,44,60,66,54,86,44,70,34,80),P(54,11,53,20,50,49,44,34,40,44,58,34,64,42,44,69,34,79,60,65,54,85)],
  how:[['Warm up 3 minutes slowly.','Загрей 3 минути бавно.'],
    ['Go to a pace where you can still talk in short sentences.','Ускори до темпо, при което още можеш да говориш с кратки изречения.'],
    ['Keep the body upright and the arms relaxed.','Тялото е изправено, ръцете отпуснати.'],
    ['Slow down for the last 2 minutes.','Забави темпото за последните 2 минути.']],
  tip:['Bike or cross-trainer are fine too.','Колело или кростренажор също стават.'],
  easy:['Fast walking with a small incline.','Бързо ходене с малък наклон.']},
swing:{n:['Kettlebell / dumbbell swing','Суинг с пудовка или дъмбел'],m:['Glutes, hamstrings, cardio','Седалище, задно бедро, кардио'],eq:['Kettlebell or dumbbell','Пудовка или дъмбел'],kind:'comp',prop:'db',fast:1,
  p:[P(70,38,63,42,40,55,58,58,50,70,58,58,50,70,48,72,50,91,48,72,50,91),P(50,13,50,22,50,52,62,24,74,25,62,24,74,25,50,71,50,91,50,71,50,91)],
  how:[['Feet wider than hips, weight held with both hands.','Стъпала по-широко от таза, тежестта с двете ръце.'],
    ['Push the hips back and swing the weight between the legs.','Избутай таза назад и залюлей тежестта между краката.'],
    ['Snap the hips forward: the weight swings up to chest height.','Рязко избутай таза напред: тежестта се залюлява до височината на гърдите.'],
    ['Let it fall back and repeat. Arms only guide it.','Остави я да падне обратно и повтори. Ръцете само я водят.']],
  tip:['Power comes from the hips, not the arms. Back stays flat.','Силата идва от таза, не от ръцете. Гърбът е прав.'],
  easy:['Lighter weight, smaller swing.','По-лека тежест, по-малко люлеене.']}
};

function figure(id,size){
  const e=EX[id],F=e.p,fast=e.fast?1.1:e.kind==='time'?3:2.4,dur=(F.length>2?F.length*0.9:fast)+'s';
  const vals=k=>F.concat([F[0]]).map(p=>p[k]).join(';');
  const col='var(--main,#e8452c)';
  let s=`<svg viewBox="0 -12 100 108" width="${size}" height="${size}" class="fig" aria-hidden="true">`;
  const sc=e.scene;
  s+=`<line x1="4" y1="92" x2="96" y2="92" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>`;
  if(sc==='bench')s+=`<rect x="14" y="66" width="56" height="6" rx="2" fill="currentColor" opacity=".3"/><line x1="22" y1="72" x2="22" y2="92" stroke="currentColor" stroke-opacity=".3" stroke-width="3"/><line x1="62" y1="72" x2="62" y2="92" stroke="currentColor" stroke-opacity=".3" stroke-width="3"/>`;
  if(sc==='benchLow')s+=`<rect x="6" y="70" width="26" height="6" rx="2" fill="currentColor" opacity=".3"/><line x1="12" y1="76" x2="12" y2="92" stroke="currentColor" stroke-opacity=".3" stroke-width="3"/>`;
  if(sc==='benchBack')s+=`<rect x="8" y="61" width="28" height="6" rx="2" fill="currentColor" opacity=".3"/><line x1="14" y1="67" x2="14" y2="92" stroke="currentColor" stroke-opacity=".3" stroke-width="3"/>`;
  if(sc==='bar')s+=`<line x1="24" y1="2" x2="76" y2="2" stroke="currentColor" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`;
  if(sc==='tread')s+=`<rect x="20" y="88" width="64" height="5" rx="2" fill="currentColor" opacity=".3"/>`;
  const an=(attr,k)=>`<animate attributeName="${attr}" values="${vals(k)}" dur="${dur}" repeatCount="indefinite" calcMode="spline" keyTimes="${F.concat([F[0]]).map((_,i)=>(i/F.length).toFixed(3)).join(';')}" keySplines="${F.map(()=>'.45 0 .55 1').join(';')}"/>`;
  BONES.forEach(([a,b])=>{s+=`<line stroke="${col}" stroke-width="5" stroke-linecap="round">${an('x1',a*2)}${an('y1',a*2+1)}${an('x2',b*2)}${an('y2',b*2+1)}</line>`});
  s+=`<circle r="6.5" fill="${col}">${an('cx',0)}${an('cy',1)}</circle>`;
  const pr=e.prop;
  if(pr==='plate')s+=`<circle r="7" fill="none" stroke="currentColor" stroke-width="3" opacity=".75">${an('cx',8)}${an('cy',9)}</circle>`;
  if(pr==='db'||pr==='db2')s+=`<circle r="3.6" fill="currentColor" opacity=".8">${an('cx',8)}${an('cy',9)}</circle>`;
  if(pr==='db2')s+=`<circle r="3.6" fill="currentColor" opacity=".8">${an('cx',12)}${an('cy',13)}</circle>`;
  return s+'</svg>';
}

/* ---------- programs ---------- */
const LV={
  easy:{n:['Easy','Лесно'],c:'#1fa971',e:'🌱',d:['3 gym days + 2 cardio days a week, about 40 min. For beginners.','3 дни фитнес + 2 дни кардио седмично, около 40 мин. За начинаещи.'],
    week:['A','walk','B','rest','A','core','rest']},
  medium:{n:['Medium','Средно'],c:'#f2a516',e:'🔥',d:['4 gym days + 1 conditioning day, about 55 min. Some experience.','4 дни фитнес + 1 ден кондиция, около 55 мин. С малко опит.'],
    week:['upper','lower','cond','rest','upper','lower','rest']},
  hard:{n:['Hard','Трудно'],c:'#e8452c',e:'⚡',d:['6 days a week, about 70 min. For experienced people.','6 дни седмично, около 70 мин. За напреднали.'],
    week:['push','pull','legs','hiit','upper','legs','rest']}
};
const DAYS={
  A:{n:['Full body A','Цяло тяло A'],x:['goblet','pushup','row','hip','plank','cardio']},
  B:{n:['Full body B','Цяло тяло B'],x:['lunge','ohp','pullup','rdl','crunch','jacks']},
  walk:{n:['Active rest: walk','Активна почивка: разходка'],x:['cardio']},
  core:{n:['Cardio + core','Кардио + корем'],x:['cardio','climbers','legraise','plank']},
  upper:{n:['Upper body','Горна част на тялото'],x:['bench','row','ohp','pullup','curl','dips']},
  lower:{n:['Lower body','Долна част на тялото'],x:['squat','rdl','lunge','hip','calf','plank']},
  cond:{n:['Conditioning','Кондиция'],x:['burpee','swing','climbers','jacks','cardio']},
  push:{n:['Push: chest, shoulders, triceps','Бутане: гърди, рамене, трицепс'],x:['bench','ohp','dips','lateral','pushup']},
  pull:{n:['Pull: back, biceps','Дърпане: гръб, бицепс'],x:['pullup','row','rdl','curl','swing']},
  legs:{n:['Legs','Крака'],x:['squat','lunge','hip','calf','legraise']},
  hiit:{n:['HIIT + core','Интервали + корем'],x:['burpee','climbers','jacks','swing','plank','crunch']},
  rest:{n:['Rest day','Ден за почивка'],x:[]}
};
const PHASE=[['Foundation','Основа'],['Build','Изграждане'],['Peak','Връх']];
function dose(id,lvl,ph,dayType){
  const e=EX[id],li={easy:0,medium:1,hard:2}[lvl];
  if(e.kind==='cardio'){const m=dayType==='walk'?[25,30,35][li]+ph*5:[10,15,20][li]+ph*5;return{sets:1,txt:L(`${m} min`,`${m} мин`),rest:0,min:m}}
  if(e.kind==='time'){const s=[[20,30,40],[30,45,60],[45,60,90]][li][ph];const sets=[2,3,3][li];return{sets,txt:L(`${sets} × ${s} s`,`${sets} × ${s} сек`),rest:45,min:sets*(s+45)/60}}
  const sets=[[2,3,3],[3,3,4],[4,4,5]][li][ph];
  let reps;
  if(e.kind==='comp')reps=[['12–15','12','10–12'],['10–12','8–10','8–10'],['8–10','6–8','5–6']][li][ph];
  else if(e.kind==='iso')reps=[['12–15','15','15'],['12','12–15','12–15'],['10–12','10–12','12–15']][li][ph];
  else{const base={pushup:[6,12,20],pullup:[3,6,10],dips:[8,12,15],crunch:[12,20,25],legraise:[8,12,15],climbers:[20,30,40],jacks:[25,40,50],burpee:[6,10,15]}[id]||[10,12,15];
    reps=String(Math.round(base[li]*(1+0.25*ph)))+(id==='climbers'?L(' (each leg)',' (на крак)'):'')}
  const rest=e.kind==='comp'?[75,90,120][li]:e.kind==='iso'?60:[45,60,60][li];
  return{sets,txt:`${sets} × ${reps}`,rest,min:sets*(0.8+rest/60)};
}
// daily challenge, also on rest days: the target grows every day
const CH=[['squat','Squats','Клекове',[20,30,50]],['pushup','Push-ups','Лицеви опори',[8,15,25]],['plank','Plank (seconds)','Планк (секунди)',[30,45,60]],
  ['lunge','Lunges (each leg)','Напади (на крак)',[10,15,20]],['jacks','Jumping jacks','Звездички',[40,60,100]],['crunch','Crunches','Коремни преси',[20,30,50]],['burpee','Burpees','Бърпи',[5,10,20]]];
function challenge(n,len,lvl){
  const c=CH[(n-1)%CH.length],li={easy:0,medium:1,hard:2}[lvl];
  const target=Math.round(c[3][li]*(1+1.2*(n-1)/Math.max(1,len-1)));
  return{id:c[0],name:L(c[1],c[2]),target};
}

/* ---------- state ---------- */
const G0=()=>S.gym&&S.gym.start?S.gym:null;
const dayNo=g=>Math.floor((parse(iso(new Date()))-parse(g.start))/864e5)+1;
let view=null;   // day number being shown
function planDay(g,n){
  const lv=LV[g.lvl],type=lv.week[(n-1)%7],ph=Math.min(2,Math.floor((n-1)/(g.len/3)));
  const D=DAYS[type];
  const ex=D.x.map(id=>({id,...dose(id,g.lvl,ph,type)}));
  const min=Math.round(ex.reduce((s,x)=>s+x.min,0)+(ex.length&&type!=='walk'?8:0));
  return{type,ph,name:L(...D.n),ex,min,kcal:Math.round((type==='walk'?3.8:type==='hiit'||type==='cond'?8:5)*3.5*(+S.w||75)/200*min)};
}
function streak(g){let s=0,n=dayNo(g);if(!g.done[n])n--;while(n>=1&&g.done[n]){s++;n--}return s}

/* ---------- render ---------- */
function render(){
  const g=G0();
  if(!g){renderChoose();return}
  $('gymChoose').hidden=true;$('gymRun').hidden=false;
  const today=Math.min(dayNo(g),g.len);
  if(view==null||view>g.len)view=today;
  const lv=LV[g.lvl],done=Object.keys(g.done).length,finished=dayNo(g)>g.len;
  $('gymHead').innerHTML=`<div class="gh"><span class="ge" style="background:${lv.c}22">${lv.e}</span><div><b>${L(`${g.len}-day program · ${L(...lv.n)}`,`Програма ${g.len} дни · ${L(...lv.n)}`)}</b><br>
    <span class="muted">${finished?L('🏆 Program finished!','🏆 Програмата е завършена!'):L(`Day ${today} of ${g.len} · ${L(...PHASE[Math.min(2,Math.floor((today-1)/(g.len/3)))])} phase`,`Ден ${today} от ${g.len} · фаза „${L(...PHASE[Math.min(2,Math.floor((today-1)/(g.len/3)))])}“`)}</span></div></div>
    <div class="bar" style="margin:12px 0 6px"><i style="width:${done/g.len*100}%;background:${lv.c}"></i></div>
    <div class="facts" style="margin:8px 0 0"><div><strong class="num">${done}</strong>${L('days done','изпълнени дни')}</div><div><strong class="num">${streak(g)}</strong>${L('day streak 🔥','поредни дни 🔥')}</div><div><strong class="num">${Object.keys(g.ch||{}).length}</strong>${L('challenges','предизвикателства')}</div></div>
    <div class="gcal">${Array.from({length:g.len},(_,i)=>{const n=i+1,t=lv.week[i%7];return`<button type="button" data-n="${n}" class="${g.done[n]?'ok':''}${n===today?' td':''}${n===view?' sel':''}${t==='rest'?' rs':''}" title="${n}">${g.done[n]?'✓':n}</button>`}).join('')}</div>`;
  renderDay(g);
}
function renderDay(g){
  const n=view,d=planDay(g,n),lv=LV[g.lvl],today=Math.min(dayNo(g),g.len),date=parse(g.start);date.setDate(date.getDate()+n-1);
  const dt=date.toLocaleDateString(LOC,{weekday:'long',day:'numeric',month:'long'});
  let h=`<div class="daynav"><button class="arr" id="gyPrev" ${n<=1?'disabled':''} aria-label="${L('Previous day','Предишен ден')}">‹</button>
    <div class="mid"><b>${L('Day','Ден')} ${n}${n===today?L(' · today',' · днес'):''}</b><span class="muted">${dt}</span></div>
    <button class="arr" id="gyNext" ${n>=g.len?'disabled':''} aria-label="${L('Next day','Следващ ден')}">›</button></div>
    <h2 style="margin:12px 0 4px"><span class="ic">${d.type==='rest'?'😴':d.type==='walk'?'🚶':'🏋️'}</span>${esc(d.name)}</h2>`;
  if(d.type==='rest')h+=`<p class="muted" style="margin:0">${L('Muscles grow while you rest. Sleep 7–9 hours, drink water, and take an easy 20–30 minute walk if you like. Do the daily challenge below.','Мускулите растат, докато почиваш. Спи 7–9 часа, пий вода и ако искаш, направи лека разходка 20–30 минути. Изпълни предизвикателството за деня по-долу.')}</p>`;
  else{
    h+=`<p class="muted" style="margin:0 0 6px">${L(`About ${d.min} min · ≈${r(d.kcal)} kcal`,`Около ${d.min} мин · ≈${r(d.kcal)} kcal`)}</p>`;
    if(d.type!=='walk')h+=`<p class="gwarm">🔥 ${L('Warm-up 5–8 min: easy cardio, arm circles, 10 bodyweight squats, then 1 light set of the first exercise.','Загрявка 5–8 мин: леко кардио, кръгове с ръцете, 10 клека без тежест, после 1 лека серия от първото упражнение.')}</p>`;
    h+=`<ul class="gex">${d.ex.map((x,i)=>{const e=EX[x.id];return`<li><button type="button" data-ex="${i}">${figure(x.id,64)}<span><b>${esc(L(...e.n))}</b><small>${x.txt}${x.rest?L(` · rest ${x.rest} s`,` · почивка ${x.rest} сек`):''}</small><small class="m">${esc(L(...e.m))}</small></span><span class="go">›</span></button></li>`}).join('')}</ul>`;
    if(d.type!=='walk')h+=`<p class="muted" style="margin:6px 0 0">${L('Weight: choose one you can lift for all reps with 1–2 reps left in reserve. When all sets feel easy, add a little weight next time.','Тежест: избери такава, с която правиш всички повторения и ти остават сили за още 1–2. Когато всички серии станат лесни, добави малко тежест следващия път.')}</p>`;
  }
  const done=!!g.done[n];
  h+=`<button type="button" class="btn${done?' ghost':''}" id="gyDone" style="margin-top:12px" ${n>today?'disabled':''}>${done?L('✓ Done – tap to undo','✓ Изпълнено – докосни за отмяна'):d.type==='rest'?L('✅ Mark rest day done','✅ Отбележи почивката'):L('✅ Mark workout done','✅ Отбележи тренировката')}</button>`;
  $('gymDay').innerHTML=h;$('gymDay')._d=d;
  // challenge
  const c=challenge(n,g.len,g.lvl),cd=!!(g.ch||{})[n];
  $('gymCh').innerHTML=`<h2><span class="ic">🏆</span>${L('Daily challenge','Предизвикателство за деня')}</h2>
    <button type="button" class="gchal" data-cex="${c.id}">${figure(c.id,72)}<span><b class="num" style="font-size:28px">${c.target}</b><br>${esc(c.name)}<br><small class="muted">${L('Any time today, in as few sets as you can.','По всяко време днес, на възможно най-малко серии.')}</small></span></button>
    <label class="sw" style="margin-top:8px"><span><b>${L('Challenge done','Предизвикателството е изпълнено')}</b></span><input type="checkbox" id="gyCh" ${cd?'checked':''} ${n>today?'disabled':''}></label>`;
}
function renderChoose(){
  $('gymChoose').hidden=false;$('gymRun').hidden=true;
  const len=S.gymLen||30,lvl=S.gymLvl||'easy';
  $('gyLen').innerHTML=[30,60,90].map(x=>`<button type="button" data-len="${x}" aria-pressed="${x===len}">${x} ${L('days','дни')}</button>`).join('');
  $('gyLvl').innerHTML=Object.entries(LV).map(([k,v])=>`<button class="lvl" style="--c:${v.c}" data-lvl="${k}" aria-pressed="${k===lvl}">
    <span class="em" style="background:color-mix(in srgb,${v.c} 16%,transparent)">${v.e}</span><span><h3>${L(...v.n)}</h3><span class="muted">${L(...v.d)}</span></span></button>`).join('');
  $('gyStart').textContent=L(`▶ Start ${len}-day ${L(...LV[lvl].n).toLowerCase()} program`,`▶ Започни програма ${len} дни · ${L(...LV[lvl].n).toLowerCase()}`);
  $('gyPreview').innerHTML=`<p class="muted" style="margin:0 0 8px">${L('A week looks like this:','Една седмица изглежда така:')}</p><ol class="gweek">${LV[lvl].week.map(t=>`<li>${esc(L(...DAYS[t].n))}</li>`).join('')}</ol>`;
}

/* ---------- exercise sheet ---------- */
function openEx(id,x){
  const e=EX[id];
  $('sheet').classList.remove('rec');$('sheet').classList.add('rec');
  $('shT').textContent=L(...e.n);
  $('shG').textContent=`${L(...e.m)} · ${L(...e.eq)}`;
  $('shPer').innerHTML='';
  $('shI').innerHTML=`<div class="gbig">${figure(id,190)}</div>
    ${x?`<div class="per" style="grid-template-columns:repeat(${x.rest?3:2},1fr)"><div><strong>${x.sets}</strong>${L('sets','серии')}</div><div><strong>${esc(x.txt.split('× ')[1]||x.txt)}</strong>${e.kind==='time'?L('seconds','секунди'):e.kind==='cardio'?L('time','време'):L('reps','повторения')}</div>${x.rest?`<div><strong>${x.rest} ${L('s','сек')}</strong>${L('rest','почивка')}</div>`:''}</div>`:''}
    <h4 class="rh">${L('📋 How to do it','📋 Как се изпълнява')}</h4><ol class="steps">${e.how.map(s=>`<li>${esc(L(...s))}</li>`).join('')}</ol>
    <p class="rtip">💡 ${esc(L(...e.tip))}</p>
    <p class="rtip">🟢 ${L('Easier option:','По-лесен вариант:')} ${esc(L(...e.easy))}</p>
    ${x&&x.rest?`<p class="muted" style="margin:10px 0 0">${L(`Do ${x.sets} sets. Rest ${x.rest} seconds between sets. Move slowly and with control: about 2 seconds down, 1 second up.`,`Направи ${x.sets} серии. Почивай ${x.rest} секунди между сериите. Движи се бавно и контролирано: около 2 секунди надолу, 1 секунда нагоре.`)}</p>`:''}`;
  $('sheet').classList.add('on');$('shClose').focus();
}

/* ---------- events ---------- */
$('gyLen').addEventListener('click',e=>{const b=e.target.closest('[data-len]');if(b){S.gymLen=+b.dataset.len;save();renderChoose()}});
$('gyLvl').addEventListener('click',e=>{const b=e.target.closest('[data-lvl]');if(b){S.gymLvl=b.dataset.lvl;save();renderChoose()}});
$('gyStart').addEventListener('click',()=>{S.gym={len:S.gymLen||30,lvl:S.gymLvl||'easy',start:iso(new Date()),done:{},ch:{}};save();view=null;render();window.scrollTo(0,0)});
$('gymRun').addEventListener('click',e=>{
  const g=G0();if(!g)return;
  const c=e.target.closest('.gcal [data-n]');if(c){view=+c.dataset.n;render();$('gymDay').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.closest('#gyPrev')){view=Math.max(1,view-1);render();return}
  if(e.target.closest('#gyNext')){view=Math.min(g.len,view+1);render();return}
  if(e.target.closest('#gyDone')){if(g.done[view])delete g.done[view];else g.done[view]=1;save();render();return}
  const x=e.target.closest('[data-ex]');if(x){const d=$('gymDay')._d.ex[+x.dataset.ex];openEx(d.id,d);return}
  const ce=e.target.closest('[data-cex]');if(ce){openEx(ce.dataset.cex,null);return}
});
$('gymRun').addEventListener('change',e=>{if(e.target.id!=='gyCh')return;const g=G0();g.ch=g.ch||{};if(e.target.checked)g.ch[view]=1;else delete g.ch[view];save();render()});
$('gyReset').addEventListener('click',()=>{const b=$('gyReset');
  if(b.dataset.arm){delete b.dataset.arm;S.gym=null;save();view=null;render();return}
  b.dataset.arm=1;b.textContent=L('Tap again: your progress will be deleted','Докосни пак: напредъкът ще бъде изтрит');
  setTimeout(()=>{delete b.dataset.arm;b.textContent=L('↺ Choose another program','↺ Избери друга програма')},3000)});
$('gyReset').textContent=L('↺ Choose another program','↺ Избери друга програма');
window.NA.VIEWS.gym=render;
window.NA.EX=EX;window.NA.figure=figure;
})();
