# Nutri – Daily nutrition app (Android)

Android app (`com.marin.nutrition`, label "Nutrition") — a WebView shell around an offline HTML/JS app in `assets/`, plus native Java for notifications, GPS tracking and the step counter.

## Features
- **Calculator**: name, sex, weight, height, age, activity → maintenance calories, Light/Medium/Hard deficit (−15/−20/−25%), macros, water, BMI.
- **Plan**: a meal plan for every day of the year (grams, product info), drink schedule, tip of the day.
- **Cook**: pick products you have (or "Use today's products" from the plan) → balanced meal in grams + matching recipes.
- **Recipes (v8)**: `recipes.js` builds a step-by-step recipe (ingredients in grams, numbered steps, time, spice tip) for every plan meal and every Cook suggestion. Plan has a "Recipe: how to cook it" button per meal and a "Products for this day" card (shopping list + "Cook something else with these products").
- **Activity**: random walk/run routes on a map (1–42 km, loop or there & back) + "Open in Google Maps" navigation link, GPS workouts with live calories, steps, statistics (7/30 days, 12 months, any chosen day), workout history.
- **All-day steps & activity (v6)**: DailyService counts steps with the motion sensor (step chip, else step detector, else raw accelerometer) all day, even with the app closed; steps are filed by hour, active minutes are split into light/walking/running by cadence, saved every minute; each day starts at 00:00 and a midnight notification shows yesterday's summary. The Activity tab shows active kcal, walking/running minutes and steps by hour (today and any chosen day). GPS workouts save a checkpoint every minute.
- **Location history** (opt-in): DailyService saves a position about every minute all day (files in app storage `history/YYYY-MM-DD.csv`, kept 400 days); the chosen day shows a map with path, stops (arrive–leave times, address via Android Geocoder) and workouts.
- **Maps** (`maps.js`, v7): Google Maps only (Maps JavaScript API with the user's own key from Map settings). No key or a refused key → a message box in the map area. OpenStreetMap/Leaflet were removed on the user's request.
- **Guide**: how to eat and drink at each level.
- **Reminders**: water and meal notifications.

- **Bulgarian (v9)**: language switch at the top of Calculator (saved as `lang` in `nutri-app-v2`). `i18n.js` gives `T('English {0}', x)`, looking up `bg-ui.js` (screen texts, key = English text) and `bg-data.js` (foods, meals, levels, tips). Static HTML is translated by exact text match; `data-t` for HTML blocks. Native notifications use `Lang.java` (prefs `daily` → `lang`, set by `Android.setLang`). Every new text must be wrapped in T() and added to bg-ui.js.
- **Gym (v9)**: `gym.js`, tab "Gym". 30/60/90-day programs, Easy/Medium/Hard, a workout + a daily challenge for every day, 3 phases with growing sets/reps. 21 exercises with how-to, tips, easier option and an animated SVG stick figure (2+ poses per exercise). Progress saved in `nutri-app-v2` → `gym` {len, lvl, start, done, ch}.
- **Meats & Bulgarian cuisine (v10)**: new products pork loin, pork neck, mixed mince, lamb, rabbit, veal, duck breast, chicken thigh, chicken livers, white beans, kashkaval, filo, eggplant, cabbage, leek, peas (all in the Cook tab). 26 Bulgarian dishes (🇧🇬) in the plan: mish-mash, banitsa, popara, eggs Panagyurishte style, bob chorba, kyufteta, musaka, kavarma, lamb with rice, rabbit stew, pork with cabbage, stuffed peppers, gyuvech, peas with chicken, veal kebap, tarator, shopska salad, grilled lamb, baked rabbit, chushki burek, kyopoolu, duck with cabbage, chicken livers, leeks with rice, snezhanka, yogurt with honey, kashkaval toast. A meal template may carry its own recipe: `st` (steps, `{id}` = amount of that product) and `min`; Bulgarian steps are the 3rd item of the meal in `bg-data.js`.
- **Household measures (v10)**: `measures.js` shows a second measure under the grams everywhere (plan, Cook, recipes) and a list in the product sheet: count with small/medium/large sizes ("≈ 3 small potatoes", "≈ 2 medium eggs"), pieces (slices, cans), tbsp/tsp, 200 ml glasses, ml and liters. v11: every product has a measure (meats as steaks/fillets/palm-size patties, tofu blocks), chopped onion in glasses, grains also in tbsp, and recipe steps show it too ("onion (60 g ≈ 1 small onion)", `MEASURE.short`). Sizes and units per product are in the `M` table; unit words in English and Bulgarian are in the same file.
- **Backup & restore (v12)**: Calculator tab card. `backup.js` + `Backup.java` (`Android.backupExport(webJson, name)` → Android "Save as" picker, `Android.backupImport()` → file picker). One JSON file: `web` = all `nutri-*` localStorage keys, `prefs` = SharedPreferences steps/daily/rem/hist (typed values; not the step sensor baseline `last`/`lastT`), `history` = location CSV files. Restore replaces settings, merges workouts (by id), steps (higher per day) and history days, then reloads.
## Files
- `assets/` — the app (index.html, style.css, foods.js, meals.js, levels.js, app.js, cook.js, recipes.js, activity.js, maps.js, route.js, history.js, gym.js, measures.js, i18n.js, bg-ui.js, bg-data.js).
- `src/com/marin/nutrition/` — MainActivity (WebView + JS bridge `Android`), Reminders (alarms, notifications, boot, midnight summary, hourly step fallback), StepStore (daily/hourly steps and active minutes in SharedPreferences), TrackService (foreground GPS workout service, checkpoint every minute), DailyService (all-day foreground service: motion-sensor steps + location history), HistoryService (history file storage).
- Assets also include maps.js (map engine), route.js (route planner), history.js (day map + map/history settings).
- `AndroidManifest.xml`, `res/` (icon), `build.ps1` (build without Gradle).

## Build
Tools live in `%LOCALAPPDATA%\AndroidBuildTools` (JDK 17, Android SDK platform 34, build-tools 34.0.0).
```powershell
pwsh -File build.ps1
```
Output: `Nutrition.apk`. Bump `versionCode` in AndroidManifest.xml for every new release.

**Signing key**: `%LOCALAPPDATA%\AndroidBuildTools\nutrition-release.jks` (alias `app`). Keep it: updates must be signed with the same key, or Android refuses to install them over the old app.

## Online services (need internet)
- Map: Google Maps JavaScript API (user's key).
- Walking routes: Google Routes API (`Route.computeRoutes`, WALKING), falling back to the Directions service. The key needs "Maps JavaScript API" + "Routes API" (or "Directions API").

## iPhone / web version
Claude artifact "Daily nutrition calculator": https://claude.ai/artifact/LafZDkDZ8cPf86xiL34M4i (has v2 + safe-area fixes; no native features).
