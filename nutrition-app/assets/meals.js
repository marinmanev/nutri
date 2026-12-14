// Meal templates: [foodId, base grams]. Portions are scaled to each day's calorie target.
const MEALS = {
  breakfast: [
    {n:'Oatmeal with berries and almonds', h:'Cook oats in milk 3–4 min, top with berries and chopped almonds.', it:[['oats',50],['milk',200],['berries',100],['almonds',10]]},
    {n:'Scrambled eggs on toast', h:'Scramble eggs on a non-stick pan, serve with toast, tomato and wilted spinach.', it:[['egg',110],['bread',60],['tomato',100],['spinach',40]]},
    {n:'Greek yogurt power bowl', h:'Mix yogurt with oats, top with banana, walnuts and a little honey.', it:[['gyog',200],['oats',30],['banana',60],['walnuts',10],['honey',7]]},
    {n:'Cottage cheese with apple', h:'Cottage cheese with diced apple and cinnamon, rye bread on the side.', it:[['cottage',200],['apple',120],['rye',40],['almonds',10]]},
    {n:'Veggie omelette with feta', h:'Whisk eggs and whites, cook with pepper and mushrooms, crumble feta on top.', it:[['egg',110],['eggwhite',100],['pepper',80],['mushroom',60],['feta',20],['bread',40]]},
    {n:'Peanut-butter banana toast + yogurt', h:'Spread peanut butter thinly, add banana slices. Greek yogurt on the side.', it:[['bread',70],['pb',15],['banana',80],['gyog',150]]},
    {n:'Avocado toast with egg', h:'Mash avocado on rye toast, top with a boiled or poached egg and tomato.', it:[['rye',60],['avocado',50],['egg',55],['tomato',80]]},
    {n:'Buckwheat milk porridge', h:'Simmer buckwheat in milk 12 min, add berries and a drizzle of honey.', it:[['buckwheat',50],['milk',200],['berries',80],['honey',7]]},
    {n:'Overnight oats', h:'Mix oats with yogurt the evening before, add berries and peanut butter in the morning.', it:[['oats',50],['yogurt',200],['berries',80],['pb',10]]},
    {n:'Turkey & mozzarella sandwich', h:'Whole-grain bread with turkey slices, mozzarella, cucumber and tomato.', it:[['bread',70],['turkeysl',60],['mozz',30],['cucumber',80],['tomato',80]]},
    {n:'Tofu scramble', h:'Crumble tofu into a pan with a little oil, spinach and tomato; add turmeric and pepper.', it:[['tofu',150],['spinach',60],['tomato',80],['bread',50],['oil',5]]},
    {n:'Banana-oat protein pancakes', h:'Blend oats, eggs and banana; cook small pancakes; serve with Greek yogurt.', it:[['oats',40],['egg',110],['banana',80],['gyog',100]]}
  ],
  lunch: [
    {n:'Chicken, rice and broccoli', h:'Grill seasoned chicken, cook rice, steam broccoli; drizzle with olive oil.', it:[['chicken',150],['rice',70],['broccoli',200],['oil',8]]},
    {n:'Salmon with potatoes and salad', h:'Bake salmon 15 min at 200 °C; boil potatoes; dress salad with oil and lemon.', it:[['salmon',130],['potato',250],['salad',80],['tomato',100],['oil',5]]},
    {n:'Lentil and vegetable stew', h:'Sauté onion and carrot, add lentils, tomatoes and water; simmer 25 min.', it:[['lentils',80],['carrot',80],['onion',60],['tomato',150],['oil',8],['bread',40]]},
    {n:'Beef with buckwheat and zucchini', h:'Brown mince with onion, add zucchini; serve over cooked buckwheat.', it:[['beef',130],['buckwheat',60],['zucchini',150],['onion',50],['oil',5]]},
    {n:'Tuna pasta salad', h:'Cool cooked pasta, mix with tuna, tomato, cucumber, oil and lemon.', it:[['tuna',120],['pasta',70],['tomato',100],['cucumber',100],['oil',8]]},
    {n:'Turkey quinoa bowl', h:'Pan-fry turkey strips, serve over quinoa with pepper and spinach.', it:[['turkey',140],['quinoa',60],['pepper',100],['spinach',50],['oil',8]]},
    {n:'Chickpea salad with feta', h:'Chickpeas, cucumber, tomato, red onion and feta with olive oil and oregano.', it:[['chickpeas',200],['cucumber',100],['tomato',120],['feta',40],['onion',30],['oil',8],['bread',40]]},
    {n:'Cod with sweet potato and green beans', h:'Bake cod and sweet potato wedges; steam green beans.', it:[['cod',200],['sweetpot',250],['beans',150],['oil',8]]},
    {n:'Chicken wrap', h:'Tortilla filled with grilled chicken, salad, tomato and a yogurt sauce.', it:[['tortilla',70],['chicken',130],['salad',50],['tomato',80],['gyog',50]]},
    {n:'Tofu vegetable stir-fry with rice', h:'Stir-fry tofu cubes with pepper, broccoli and carrot; add soy sauce; serve with rice.', it:[['tofu',180],['rice',65],['pepper',100],['broccoli',100],['carrot',60],['oil',8]]},
    {n:'Whole-wheat pasta bolognese', h:'Brown mince with onion, add tomatoes, simmer 15 min; serve over pasta.', it:[['beef',120],['pasta',75],['tomato',200],['onion',50],['oil',5]]},
    {n:'Chicken and potato tray bake', h:'Roast chicken, potatoes, carrots and onion together for 35 min at 200 °C.', it:[['chicken',150],['potato',250],['carrot',100],['onion',50],['oil',8]]},
    {n:'Salmon quinoa bowl', h:'Quinoa with flaked baked salmon, spinach and cucumber; lemon dressing.', it:[['salmon',120],['quinoa',55],['spinach',60],['cucumber',100],['oil',3]]},
    {n:'Lentils with rice and spinach', h:'Cook lentils with onion and carrot, stir in spinach; serve with rice.', it:[['lentils',50],['rice',50],['onion',50],['carrot',80],['spinach',60],['oil',8]]}
  ],
  dinner: [
    {n:'Grilled chicken salad', h:'Sliced chicken over greens, tomato and cucumber; olive oil and lemon.', it:[['chicken',130],['salad',100],['tomato',100],['cucumber',100],['oil',8],['bread',30]]},
    {n:'Baked cod with vegetables', h:'Bake cod with zucchini and pepper, herbs and lemon, 20 min at 200 °C.', it:[['cod',200],['zucchini',150],['pepper',100],['oil',8],['potato',100]]},
    {n:'Omelette with side salad', h:'Egg and egg-white omelette with spinach; fresh salad on the side.', it:[['egg',110],['eggwhite',100],['spinach',60],['salad',80],['tomato',100],['oil',3]]},
    {n:'Turkey with green beans and potatoes', h:'Pan-fry turkey steak; boil potatoes; steam green beans.', it:[['turkey',140],['beans',200],['potato',150],['oil',5]]},
    {n:'Cottage cheese plate', h:'Cottage cheese with herbs, sliced cucumber and tomato, rye bread.', it:[['cottage',250],['cucumber',120],['tomato',120],['rye',40]]},
    {n:'Tuna and chickpea salad', h:'Tuna, chickpeas, greens and tomato with olive oil and vinegar.', it:[['tuna',120],['salad',100],['chickpeas',80],['tomato',100],['oil',8]]},
    {n:'Salmon with broccoli', h:'Pan-sear salmon 4 min per side; steam broccoli; lemon on top.', it:[['salmon',120],['broccoli',200],['oil',3],['rice',25]]},
    {n:'Beef and vegetable skillet', h:'Brown mince, add pepper, zucchini and onion; season with paprika.', it:[['beef',120],['pepper',120],['zucchini',120],['onion',50],['oil',5],['bread',25]]},
    {n:'Tofu with mushrooms and broccoli', h:'Crispy tofu with sautéed mushrooms and broccoli; garlic and soy.', it:[['tofu',180],['broccoli',150],['mushroom',100],['oil',8]]},
    {n:'Hummus and egg plate', h:'Boiled eggs, hummus, carrot and cucumber sticks, a slice of bread.', it:[['hummus',60],['carrot',100],['cucumber',100],['egg',110],['bread',30]]},
    {n:'Chicken vegetable soup', h:'Simmer chicken with carrot, potato and onion 30 min; season with herbs.', it:[['chicken',120],['carrot',80],['potato',120],['onion',40],['oil',5]]},
    {n:'Eggs with mushrooms and spinach', h:'Sauté mushrooms and spinach, crack eggs on top, sprinkle feta.', it:[['egg',110],['mushroom',150],['spinach',80],['feta',25],['bread',30]]},
    {n:'Turkey lettuce wraps', h:'Turkey strips in lettuce leaves with pepper and yogurt sauce; half a tortilla.', it:[['turkey',130],['salad',80],['pepper',100],['gyog',60],['tortilla',35]]},
    {n:'Red lentil soup', h:'Simmer lentils with carrot, onion and tomato 20 min, then blend.', it:[['lentils',60],['carrot',80],['onion',50],['tomato',100],['oil',5],['gyog',50]]}
  ],
  snack: [
    {n:'Apple and almonds', it:[['apple',150],['almonds',15]]},
    {n:'Greek yogurt with berries', it:[['gyog',170],['berries',80]]},
    {n:'Cottage cheese and cucumber', it:[['cottage',150],['cucumber',100]]},
    {n:'Banana with peanut butter', it:[['banana',100],['pb',10]]},
    {n:'Yogurt with walnuts', it:[['yogurt',200],['walnuts',10]]},
    {n:'Orange and almonds', it:[['orange',150],['almonds',10]]},
    {n:'Rice cakes with hummus and carrots', it:[['ricecake',20],['hummus',40],['carrot',80]]},
    {n:'Turkey slices on rice cakes', it:[['turkeysl',50],['ricecake',20],['tomato',80]]},
    {n:'Yogurt and apple', it:[['yogurt',200],['apple',100]]},
    {n:'Boiled eggs with tomato', it:[['egg',110],['tomato',120]]}
  ]
};
