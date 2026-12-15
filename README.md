# 🥗 Nutri – nutrition & fitness app for Android

**Nutri** (app name *Nutrition*) is a personal nutrition and fitness app for Android.
It works out your daily calories, gives you a meal plan for every day of the year with recipes,
counts your steps all day, tracks GPS workouts and gives you gym programs, in **English and Bulgarian 🇬🇧 🇧🇬**.

![Android](https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white)
![Version](https://img.shields.io/badge/version-12.0-e8452c)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Български-1fa971)
![Offline](https://img.shields.io/badge/works-offline-blue)

---

## 📲 Install on your phone

1. Open the [**Releases**](../../releases/latest) page on your phone and download **`Nutrition.apk`**.
2. Open the downloaded file. If Android asks, allow *"Install unknown apps"* for your browser or file manager.
3. Tap **Install**, or **Update** if you already have the app. Your saved data stays.
4. Open **Nutrition** and allow notifications, physical activity and location when asked.

> New versions install over the old one because they are all signed with the same key.

---

## ✨ Features

| Tab | What it does |
|---|---|
| 🧮 **Calculator** | Name, sex, weight, height, age and activity → calories to keep your weight, a **Light / Medium / Hard** calorie deficit (−15 / −20 / −25 %), protein, carbs, fat, water and BMI. Language switch is at the top. |
| 🍽️ **Plan** | A different menu for **every day of the year**, in grams, for your level. Includes a drink plan, a tip of the day, a shopping list for the day and a **step-by-step recipe** for every meal. 26 Bulgarian dishes 🇧🇬 (banitsa, musaka, kavarma, tarator, shopska salad…). |
| 🥗 **Cook** | Tap the products you have at home → a balanced meal for your calorie level, plus recipes you can make. |
| 🏃 **Activity** | All-day **step counting** with the motion sensor (also when the app is closed), active minutes, steps by hour, GPS workouts (walk / run / bike) with live calories, random **walking routes** on Google Maps, statistics for 7 days / 30 days / 12 months, and an optional map of where you were each day. |
| 🏋️ **Gym** | **30, 60 or 90-day programs** at **Easy / Medium / Hard** level, a workout and a **daily challenge** for every day, 21 exercises with sets, reps, rest, how-to steps, tips and an **animated figure**. |
| 📖 **Guide** | How to eat and drink at each deficit level. |

**Also:**
- 🥄 **Household measures** next to the grams: *"110 g ≈ 2 medium eggs"*, *"30 g ≈ 3 tbsp chopped onion"*, *"80 g rice ≈ 90 ml · ½ glass"*, *"300 g ≈ 3 small potatoes"*.
- 💾 **Backup & restore**: save all your data in one file (on the phone or Google Drive) and open it on another phone to continue there.
- 🔔 **Reminders** for water and meals, and a **midnight summary** of yesterday's steps.
- 💾 Saved every minute. Everything stays **on your phone**, with no account and no cloud (unless you save a backup to Google Drive yourself).
- 🌐 Whole app, including notifications, in **English or Bulgarian**.

---

## 🗺️ Google Maps (optional)

Maps and walking routes use **Google Maps** with **your own API key**:

1. Open [Google Cloud Console](https://console.cloud.google.com/) → create a project.
2. Turn on **Maps JavaScript API** and **Routes API**.
3. *Credentials* → *Create API key*.
4. In the app: **Activity → Map & location history → Google Maps API key** → paste it → **Save key**.

Google gives a free monthly amount. Without a key, everything else in the app still works.

---

## 🛠️ Build from source

No Android Studio or Gradle needed. The build uses plain JDK + Android SDK tools.

**Needs** (in `%LOCALAPPDATA%\AndroidBuildTools`): JDK 17, Android SDK `platforms;android-34` and `build-tools;34.0.0`.

```powershell
pwsh -File nutrition-app/build.ps1
```

The result is `nutrition-app/Nutrition.apk`.

- Raise `versionCode` / `versionName` in `nutrition-app/AndroidManifest.xml` for every release.
- The APK is signed with the release keystore, which is kept **outside this repository**. Its password is read from a local file and is never committed.
- `release.ps1` builds, commits, pushes and creates a GitHub release in one step. It takes the notes from `release-notes.txt`.

---

## 📁 Project structure

```
nutri/
├── nutrition-app/
│   ├── assets/              # the app itself (HTML + CSS + JavaScript, works offline)
│   │   ├── index.html, style.css, app.js       # screens, calculator, plan, navigation
│   │   ├── foods.js, meals.js, levels.js        # products, meal templates, deficit levels
│   │   ├── cook.js, recipes.js, measures.js     # Cook tab, recipes, household measures
│   │   ├── activity.js, route.js, maps.js, history.js   # steps, GPS, routes, day map
│   │   ├── gym.js                               # gym programs, exercises, animations
│   │   └── i18n.js, bg-ui.js, bg-data.js        # language system + Bulgarian texts
│   ├── src/com/marin/nutrition/   # native Android (Java)
│   │   ├── MainActivity.java      # WebView + JavaScript bridge
│   │   ├── DailyService.java      # all-day steps + location history
│   │   ├── TrackService.java      # GPS workout tracking
│   │   ├── StepStore.java         # daily / hourly steps, active minutes
│   │   ├── Reminders.java         # water, meal and midnight notifications
│   │   ├── HistoryService.java    # location history files
│   │   └── Lang.java              # English / Bulgarian for notifications
│   ├── res/, AndroidManifest.xml
│   ├── build.ps1                  # build without Gradle
│   └── README.md                  # detailed developer notes
├── release.ps1                    # build + commit + push + GitHub release
└── CLAUDE.md                      # working rules for this project
```

**How it works:** a native Android shell (`MainActivity`) shows the web app from `assets/` in a WebView and gives it a JavaScript bridge (`Android`) for notifications, sensors, GPS and background services.

---

## 🔒 Privacy

- No account, no server, no tracking: all data is saved on the phone.
- Location history is **off by default** and is only saved on the phone.
- The only online parts are Google Maps and routes, used only if you add your own key.

---

## ⚠️ Health note

The calorie numbers are estimates from the Mifflin–St Jeor formula for healthy adults. The app is not for pregnancy, breastfeeding, people under 18 or people with a medical condition: ask a doctor or dietitian first. Stop an exercise if it hurts.

---

## 🇧🇬 На български

**Nutri** е приложение за хранене и фитнес за Android. То изчислява калориите ти, дава меню с рецепти за всеки ден, брои крачките ти, следи GPS тренировки и има фитнес програми за 30, 60 и 90 дни.
Изтегли **`Nutrition.apk`** от [**Releases**](../../releases/latest), отвори файла на телефона и натисни **Инсталирай**. Езикът се сменя най-горе в раздел **Калкулатор**.

---

*Private project. All rights reserved.*
