// Calorie-deficit levels. pct = share below maintenance calories.
const LEVELS = {
  light: {
    name:'Light', pct:0.15, protein:1.8, color:'#1fa971', emoji:'🌱',
    sub:'Gentle and easy to keep up for months',
    slots:[['breakfast',.25,'Breakfast','07:30'],['snack',.10,'Morning snack','10:30'],['lunch',.35,'Lunch','13:00'],['snack',.10,'Afternoon snack','16:30'],['dinner',.20,'Dinner','19:30']],
    eat:[
      'Five meals a day; no meal skipping.',
      'Fill half the plate with vegetables, a quarter with protein and a quarter with whole grains.',
      'A small treat (about 150 kcal) twice a week is fine.',
      'Weigh oil, nuts and peanut butter: they are the easiest calories to miss.'
    ],
    drink:[
      'Water is the main drink. Sparkling or with lemon is fine.',
      'Coffee or tea: up to 3–4 cups, without sugar. A splash of milk is OK.',
      'Juice: max 1 small glass (150 ml) per day, or better, eat the fruit.',
      'Alcohol: at most 1 drink, 1–2 times a week. It adds calories and increases hunger.'
    ]
  },
  medium: {
    name:'Medium', pct:0.20, protein:2.0, color:'#f2a516', emoji:'🔥',
    sub:'Steady loss with good energy',
    slots:[['breakfast',.25,'Breakfast','07:30'],['snack',.10,'Morning snack','10:30'],['lunch',.35,'Lunch','13:00'],['snack',.10,'Afternoon snack','16:30'],['dinner',.20,'Dinner','19:30']],
    eat:[
      'Protein in every meal and snack; it keeps you full and protects muscle.',
      'Whole grains only: no white bread, pastries or sweet cereals.',
      'Eat slowly; stop when you are about 80% full.',
      'Finish dinner 2–3 hours before bed.',
      'Max 1 small treat per week.'
    ],
    drink:[
      'Water only between meals; drink a glass 15–20 min before each meal.',
      'Coffee or tea: up to 3 cups, no sugar, no syrups, no cream.',
      'No juice or soda. Zero-calorie soda only occasionally.',
      'Alcohol: best avoided. If you drink, max 1 glass of dry wine per week.'
    ]
  },
  hard: {
    name:'Hard', pct:0.25, protein:2.2, color:'#e8452c', emoji:'⚡',
    sub:'Fast results; use for 4–8 weeks at most',
    slots:[['breakfast',.28,'Breakfast','08:00'],['snack',.10,'Snack','11:00'],['lunch',.37,'Lunch','13:30'],['dinner',.25,'Dinner','19:00']],
    eat:[
      'Four meals a day; protein first on the plate.',
      'Lots of vegetables to keep volume high and hunger low.',
      'No treats, sugar, fried food or fast food.',
      'Strength training 2–3 times a week to keep muscle.',
      'Sleep 7–9 hours; poor sleep makes hunger much worse.',
      'Take a break at maintenance calories after 8 weeks.'
    ],
    drink:[
      'Water only, plus unsweetened tea and black coffee.',
      'Coffee: max 2 cups, before 14:00, so it does not hurt your sleep.',
      'Add a pinch of salt or an electrolyte tablet to one bottle if you feel dizzy or get headaches.',
      'No alcohol, juice or soda (including "light" sodas).',
      'Herbal tea (mint, chamomile) in the evening helps with cravings.'
    ]
  }
};

// Tip of the day, rotates through the year.
const TIPS = [
  'Prepare tomorrow\'s lunch tonight; planning is half of a diet.',
  'Use a smaller plate. The same food looks like more.',
  'Hungry between meals? Drink a glass of water and wait 10 minutes.',
  'Walk 8,000–10,000 steps a day; it burns more than you think.',
  'Weigh yourself once a week, same day, morning, after the toilet.',
  'Eat vegetables first, then protein, then carbs: it lowers blood sugar spikes.',
  'Keep cut vegetables in the fridge for quick snacks.',
  'Do not shop when hungry; take a list.',
  'Sauces and dressings hide calories: measure them.',
  'A cup of herbal tea after dinner signals "the kitchen is closed".',
  'Protein at breakfast reduces cravings later in the day.',
  'Cook bigger batches of grains and protein for 2–3 days.',
  'Chew slowly; it takes 20 minutes to feel full.',
  'Frozen vegetables and fish are cheap, healthy and fast.',
  'Sleep is part of the diet: aim for 7–9 hours.',
  'Spices are free flavor: paprika, garlic, cumin, oregano, chili.',
  'Swap fried for baked, grilled, steamed or air-fried.',
  'One bad meal does not ruin a week. Just continue with the next one.',
  'Measure your waist every 2 weeks; it shows progress the scale misses.',
  'Fruit is a better dessert than sweets.',
  'Stand up and move 5 minutes every hour if you sit at work.',
  'Eat at the table, not in front of the TV or phone.',
  'Carry a water bottle everywhere.',
  'Check labels: sugar has many names (glucose syrup, dextrose, maltose).',
  'Add a source of fiber to every meal: vegetables, fruit, whole grains or legumes.',
  'Stress increases appetite; try a 10-minute walk instead of a snack.',
  'Take progress photos every 4 weeks.',
  'Choose plain yogurt and add your own fruit instead of flavored yogurt.',
  'Plan your treats so they are a choice, not an accident.',
  'Strength training helps you lose fat, not muscle.',
  'Soup before a meal helps you eat less overall.'
];
