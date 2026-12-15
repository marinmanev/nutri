# Nutri project

The user's own nutrition & fitness app, **"Nutri"**. Main target: **Android APK** (`nutrition-app/Nutrition.apk`), installed by sideloading. See `nutrition-app/README.md` for features, file layout and services.

## How to work here
- Build: `pwsh -File nutrition-app/build.ps1` (no Gradle; JDK 17 + Android SDK 34 in `%LOCALAPPDATA%\AndroidBuildTools`). If those tools are missing, reinstall them (Microsoft OpenJDK 17 zip + Google cmdline-tools → `platforms;android-34`, `build-tools;34.0.0`; the user accepted the Android SDK license on 2026-12-14).
- **Increase `versionCode`/`versionName` in `nutrition-app/AndroidManifest.xml` for every release** (v9.0 / code 9 on 2026-12-14; v10.0 / code 10 on 2026-12-15: meats + Bulgarian dishes; v11.0 / code 11 on 2026-12-15: measures for every product; v12.0 / code 12 on 2026-12-15: backup & restore).
- **Signing key**: the keystore `nutrition-release.jks` in `%LOCALAPPDATA%\AndroidBuildTools` must be reused, or updates won't install over the old app. Never delete it. Its password is in `keystore.pass` in the same folder (read by build.ps1); never put it in the project or git.
- **Release in one step**: `release.ps1` in the project root builds the APK, commits, pushes and creates the GitHub release `v<versionName>` with the APK. Put the commit message (first line) and release notes in `release-notes.txt` first. Output goes to `release.log`. Claude can't type into terminals with computer use, so start it from File Explorer (right-click > Run with PowerShell) and read `release.log` afterwards.
- **GitHub**: private repo https://github.com/marinmanev/nutri (branch `main`, set up 2026-12-15). Commit and push each release, and attach `Nutrition.apk` to a GitHub release `v<version>` (`gh release create`). APK, build/, keystore and *.pass are git-ignored. Git and gh are in `C:\Program Files\Git\cmd` and `C:\Program Files\GitHub CLI` (refresh PATH from the registry if a shell doesn't find them).
- Keep asset files in the root of `nutrition-app/assets/` (no subfolders): aapt2 on Windows stores subfolder paths with backslashes.
- Test the web part in the browser pane with an inline copy plus a mock `window.Android` bridge (the preview blocks file loading, localStorage and network). The test page must sit inside this project folder (e.g. `nutrition-app/test.html`, never in `assets/`) or the preview can't script it; delete it afterwards.
- Maps are **Google Maps only** (the user asked to remove OpenStreetMap on 2026-12-14; don't add OSM/Leaflet/OSRM back). Google Maps: only through the official Maps JavaScript API with the user's own key (entered by the user in the app), or Google Maps app links. Never use Google tile URLs directly.
- App is English + Bulgarian: wrap every new UI text in `T('…')` and add its Bulgarian to `assets/bg-ui.js`; native texts via `Lang.t(ctx, en, bg)`. javac runs with `-encoding UTF-8`.
- `MEALS` and `BG_DATA.meals` are matched by position: only add new meals at the end of a list (`.push`), with the Bulgarian entry at the same place.
- Saved user data must keep loading: localStorage key `nutri-app-v2` (settings), `nutri-workouts` (GPS workouts); native SharedPreferences `steps` (days JSON, `h_<date>` hourly, `m_<date>` light/walk/run minutes), `rem`, `hist`, `daily`, `track`.
- All-day steps + location history run in one foreground service, `DailyService` (step chip → step detector → raw accelerometer fallback), saved every minute; midnight alarm (`Reminders.scheduleMidnight`) posts yesterday's summary. `HistoryService` is now only file storage.

## User preferences
- Wants to SEE everything Claude does on the PC: before acting on the PC, say what will happen; while/after, send screenshots of each step (computer screenshots saved and sent) and the result.
- Writes short messages in simple English; answer in plain, simple English with step-by-step phone instructions.
- Wants a real installable Android app (APK). iPhone/web version is the Claude artifact https://claude.ai/artifact/LafZDkDZ8cPf86xiL34M4i (older v2 features, no native parts).
