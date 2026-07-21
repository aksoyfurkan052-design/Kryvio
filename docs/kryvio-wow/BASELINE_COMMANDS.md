# Baseline-Kommandos und Ergebnisse

Stand: 2026-07-19  
Ausfuehrung: 2026-07-18 bis 2026-07-19, Europe/Vienna  
Projektwurzel: `C:\Users\aksoy\Downloads\kryvio-v24-adaptive-i18n\kryvio-v24-adaptive-i18n`

Dieses Dokument protokolliert die tatsaechlich ausgefuehrten lokalen Baseline-Gates. In diesem Durchlauf wurde kein Produktcode umgebaut und kein Redesign begonnen.

## Verfuegbare Projektkommandos

### Root

| Zweck | Kommando | Quelle |
| --- | --- | --- |
| Development Server | `npm.cmd run dev` | `next dev` |
| Production Build | `npm.cmd run build` | `next build` |
| Production Start | `npm.cmd run start` | `next start` |
| Unit-/Domain-Tests | `npm.cmd test` | `vitest run` |
| Typecheck | `npm.cmd run typecheck` | `tsc --noEmit` |
| Lint | `npm.cmd run lint` | `eslint .` |

### Mobile

| Zweck | Kommando | Quelle |
| --- | --- | --- |
| Vite Development Server | `npm.cmd run dev --workspace mobile` | `vite` |
| Mobile Web-Bundle | `npm.cmd run build --workspace mobile` | Asset-Sync, `tsc -b`, `vite build` |
| Capacitor Sync | `npm.cmd run sync --workspace mobile` | Mobile-Build, `cap sync` |
| Android Studio oeffnen | `npm.cmd run android --workspace mobile` | `cap open android` |
| iOS/Xcode oeffnen | `npm.cmd run ios --workspace mobile` | `cap open ios` |
| Android Debug APK | `mobile\android\gradlew.bat -p mobile\android assembleDebug` | Gradle |
| Android Release Bundle | `mobile\android\gradlew.bat -p mobile\android bundleRelease` | Gradle |

### Nicht konfiguriert

- Es gibt kein `format`-Script und keine Prettier-/Biome-Konfiguration. Deshalb wurde kein unbekannter Formatter installiert und kein automatischer Rewrite ausgefuehrt.
- Es gibt kein separates Component-/Widget-Testkommando. Die acht Tests unter `packages/product-ui/src` sind Node-basierte View-Model-/Formatierungs-Tests, keine gerenderten React-Komponententests.
- Es gibt kein separates Integrationstestkommando.
- Es gibt keine konfigurierte Playwright-, Cypress-, Appium- oder Maestro-E2E-Suite.
- Auf diesem Windows-Host existiert kein Android Virtual Device. Der Runtime-Start erfolgte auf dem physischen Samsung.
- Ein iOS-Simulator- oder iOS-Release-Build ist auf Windows ohne Xcode nicht lokal ausfuehrbar.

## Ausgefuehrte Baseline

Die Laufzeit ist die gemessene End-to-End-Dauer des lokalen Kommandos. Alle Exit Codes stammen aus dem jeweiligen Prozess.

| Kommando | Exit | Laufzeit | Ergebnis |
| --- | ---: | ---: | --- |
| `npm.cmd run lint` | 0 | 12,153 ms | 0 Fehler, 19 Warnungen |
| `npm.cmd run typecheck` | 0 | 9,251 ms | `tsc --noEmit` ohne Befund |
| `npm.cmd test` | 0 | 5,655 ms | 60/60 Dateien, 247/247 Tests bestanden; Vitest intern 4.18 s |
| `npx.cmd vitest run packages/product-ui/src` | 0 | 3,856 ms | 8/8 Dateien, 17/17 Tests bestanden; keine DOM-/Widget-Montage |
| `npm.cmd run build` | 0 | 68,192 ms | Next 15.5.19 erfolgreich; 48 Seiten generiert |
| `npm.cmd run build --workspace mobile` | 0 | 14,303 ms | 107 Assets, TypeScript und Vite erfolgreich; 304 Module |
| `npx.cmd cap sync android` aus `mobile` | 0 | 3,055 ms | Android-Projekt und 7 Capacitor-Plugins synchronisiert |
| `android\gradlew.bat -p android assembleDebug` aus `mobile` | 0 | 4,750 ms | `BUILD SUCCESSFUL`; 309 Tasks, 25 ausgefuehrt |
| `android\gradlew.bat -p android bundleRelease` aus `mobile` | 0 | 80,331 ms | `BUILD SUCCESSFUL`; 364 Tasks, 65 ausgefuehrt |
| `adb shell am start -W -n com.kryvio.app/.MainActivity` | 0 | 400 ms Android WaitTime | Kaltstart erfolgreich auf Samsung SM-S931B |

## Testzaehlung und Flakes

- Unit-/Domain-Baseline: 247 bestanden, 0 fehlgeschlagen.
- Product-UI-Subset: 17 bestanden, 0 fehlgeschlagen; diese 17 sind bereits Teil der 247 Gesamttests.
- Beobachtete Flakes: keine in diesem Durchlauf.
- Die Flake-Aussage gilt nur fuer die vorhandenen Vitest-Suites. Fuer nicht vorhandene E2E- und echte Component-Suites kann keine Stabilitaetsaussage getroffen werden.

## Build-Ergebnisse

### Web

- Next.js kompilierte in 22.1 s und erzeugte 48 Seiten.
- Typecheck, Lint-Phase, Page Data und Static Generation innerhalb des Builds bestanden.
- First Load JS bleibt fuer mehrere Kernrouten ueber dem frueher gesetzten 500-kB-Ziel:
  - Nutrition: 549 kB
  - Workouts: 537 kB
  - Dashboard: 532 kB
  - AI: 529 kB
  - Recovery: 521 kB
  - Shared: 108 kB

### Mobile

- 107 Produktassets wurden in den nativen Build synchronisiert.
- Groesster Vite-Chunk: `kryvio-product-ui-BYGRFgZZ.js`, 321.37 kB beziehungsweise 116.70 kB gzip.
- Capacitor erkannte sieben Plugins: Barcode Scanning, App, Browser, Camera, Local Notifications, Preferences und Capgo Health.

### Android

- Debug APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`, 55,424,660 Bytes.
- Release AAB: `mobile/android/app/build/outputs/bundle/release/app-release.aab`, 35,681,245 Bytes.
- `KRYVIO_ANDROID_KEYSTORE_PATH` war nicht gesetzt. Das lokale Release Bundle ist deshalb nicht fuer Play Upload signiert.
- Android-Konfiguration: minSdk 26, compile/target SDK 36, versionCode 46, versionName 45.1.
- Build-JDK: Android Studio JBR 21.0.10.

## Warnungen und bestehende Schulden

### ESLint

`npm.cmd run lint` meldet 19 Warnungen und keine Fehler:

- anonyme Default Exports in `eslint.config.mjs` und `mobile/postcss.config.mjs`
- 15 unbenutzte Imports, Variablen oder Helfer in `mobile/src/App.tsx`
- 2 unbenutzte Werte in `mobile/src/api.ts`

### Gradle

- Zwei `flatDir`-Repository-Warnungen.
- Veraltete Gradle-Funktionen sind mit Gradle 9.0 nicht kompatibel.
- Der Build erzeugt einen Problems Report, bricht aber nicht ab.

### Android Runtime

- Der physische Kaltstart renderte den Today-Screen ohne Crash, ANR oder App-/Capacitor-Exception.
- Das Startlog enthaelt geraete-/WebView-nahe Warnungen: fehlende WebView-Variationssignatur, `libpenguin.so` nicht vorhanden und Adreno-Vulkan-Shader-/Pipeline-Warnungen. Der sichtbare Screen wurde trotzdem korrekt gerendert.
- Local Notifications meldet, dass exakte Alarme in den Systemeinstellungen nicht erlaubt sind; der Morning-Briefing-Alarm wird deshalb ungenau geplant.
- Der gestartete installierte Build ist App-Version 45.1. In diesem Teil wurde die frisch erzeugte Debug-APK nicht erneut installiert, um vorhandene App-Daten und Signaturzustand nicht unnoetig zu veraendern.

## Runtime-Evidenz

- Geraet: Samsung SM-S931B, ADB-Serial `RFCY30S2LDW`.
- Paket: `com.kryvio.app`.
- Activity: `com.kryvio.app/.MainActivity`.
- Kaltstart: Status `ok`, LaunchState `COLD`, TotalTime 399 ms, WaitTime 400 ms.
- Screenshot: [`android-current.png`](../../artifacts/kryvio-wow-part-01/baseline-2026-07-19/android-current.png).
- Startlog: [`android-launch-logcat.txt`](../../artifacts/kryvio-wow-part-01/baseline-2026-07-19/android-launch-logcat.txt).
- UI-Dump: [`android-ui.xml`](../../artifacts/kryvio-wow-part-01/baseline-2026-07-19/android-ui.xml). Die Capacitor WebView exponiert darin keine einzelnen HTML-Texte; der Dump belegt deshalb nicht die inhaltliche Accessibility-Struktur.

## Baseline-Urteil

Es gab keinen Blocker, der Analyse, Tests, Web-/Mobile-Build oder Android-Start verhindert. Deshalb wurde in diesem Teil kein Produktcode repariert. Die dokumentierten Warnungen, fehlenden Testgates, das unsignierte Release Bundle und die Runtime-/Performance-Schulden bleiben echte Folgearbeit und werden nicht als bestanden umgedeutet.
