# Health Connect Debugging

Dieses Protokoll trennt vier Fehlerklassen: Android-Berechtigung, nativer Read,
Vercel-Sync und UI-State. Es werden keine Health-Rohdaten in Logs geschrieben.

## 1. Build und Manifest prüfen

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
Set-Location mobile\android
.\gradlew.bat processDebugMainManifest
Select-String `
  -Path app\build\intermediates\merged_manifests\debug\processDebugManifest\AndroidManifest.xml `
  -Pattern 'READ_STEPS|READ_ACTIVE_CALORIES_BURNED|READ_HEART_RATE|READ_SLEEP|READ_RESTING_HEART_RATE|READ_HEART_RATE_VARIABILITY'
```

Erwartet werden ausschließlich die benötigten Read-Rechte. Kryvio fordert keine
Health-Write-Rechte an.

## 2. Installation und Laufzeitrechte prüfen

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices -l
& $adb -s RFCY30S2LDW shell dumpsys package com.kryvio.app |
  Select-String 'READ_STEPS|READ_ACTIVE_CALORIES_BURNED|READ_HEART_RATE|READ_SLEEP|READ_RESTING_HEART_RATE|READ_HEART_RATE_VARIABILITY'
```

Danach in Kryvio `Mehr > Devices & Sync > Health verbinden` öffnen. Die
Berechtigungsanfrage muss durch eine bewusste Nutzeraktion ausgelöst werden.
Teilfreigaben sind erlaubt und werden pro Signal angezeigt.

## 3. Letzte 24 Stunden nativ lesen

Der Einstiegspunkt ist `readNativeHealthSnapshot()` in `mobile/src/health.ts`.
Er verwendet für alle Signale dasselbe Intervall:

```ts
const end = new Date()
const start = new Date(end.getTime() - 24 * 60 * 60 * 1000)
```

Jeder Reader läuft isoliert mit Deadline und liefert einen dieser Zustände:
`loaded`, `empty`, `denied`, `timeout` oder `error`. Dadurch wird ein leeres
Provider-Ergebnis nicht mehr fälschlich als Berechtigungsfehler behandelt.

Kontrollpunkte:

1. `checkHealthAccess()` enthält den erwarteten Datentyp in `readAuthorized`.
2. `readNativeHealthSnapshot()` liefert pro Signal `recordCount` und
   `latestAt`.
3. `setHealthRead(...)` wird direkt nach dem nativen Read aufgerufen; dadurch
   rendert React auch vor dem Server-Sync neu.
4. Bei `empty` zeigt Today eine konkrete Reparaturaktion statt `0` als echten
   Messwert.

## 4. Vercel-Sync prüfen

`syncSummaries()` sendet Tages-Summaries sowie den Device-Status an
`POST /api/health/summaries`. Auch bei null Records wird der Verbindungsstatus
aktualisiert. Eine Recovery-Neuberechnung läuft nur, wenn mindestens ein
Datum mit Health-Daten vorhanden ist.

Im Browser oder Logcat müssen folgende Phasen sichtbar bleiben:
`checking -> requesting -> reading -> syncing -> current|empty|error`.

## 5. UI- und Bootstrap-Pfad prüfen

Nach erfolgreichem Sync:

1. `/api/app/bootstrap` erneut laden.
2. `healthRead.snapshot` für sofortige lokale Werte verwenden.
3. Server-Historie danach als dauerhafte Quelle übernehmen.
4. `0` nur anzeigen, wenn wirklich ein gemessener Nullwert vorliegt. Fehlende
   Daten werden als `Keine Daten (24 h)` beziehungsweise `Nicht verfügbar`
   dargestellt.

## 6. Fehler ohne private Daten erfassen

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb -s RFCY30S2LDW logcat -c
# In Kryvio jetzt einmal manuell synchronisieren.
& $adb -s RFCY30S2LDW logcat -d -v time `
  Capacitor:D Capacitor/Console:D AndroidRuntime:E '*:S'
```

Nicht protokollieren: Health-Werte, Tokens, E-Mail-Adressen oder komplette API-
Payloads. Für die Diagnose genügen Signalname, Phase, Fehlercode und HTTP-Status.

## 7. Häufige Ursachen

- `denied`: Datentyp wurde im System nicht freigegeben oder später widerrufen.
- `empty`: Berechtigung besteht, aber im 24-Stunden-Fenster liefert keine App
  passende Records. Datenquelle und Zeitbereich prüfen.
- `timeout`: Provider oder Plugin antwortet nicht innerhalb der Deadline; App
  erneut öffnen und Health Connect aktualisieren.
- lokaler Wert vorhanden, Serverwert fehlt: API-Status, Session und
  `/api/health/summaries` prüfen.
- Serverwert vorhanden, Today bleibt leer: Bootstrap neu laden und prüfen, ob
  `setHealthRead` beziehungsweise der zentrale App-State aktualisiert wurde.

## Referenzen

- Android: https://developer.android.com/health-and-fitness/health-connect/read-data
- Datentypen: https://developer.android.com/health-and-fitness/health-connect/data-types
- Capacitor-Adapter: https://github.com/Cap-go/capacitor-health
