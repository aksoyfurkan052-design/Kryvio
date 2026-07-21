# Screen- und Flow-Inventar

> Historische Kurzfassung. Die vollstaendige aktuelle Screen-Matrix steht in [SCREEN_INVENTORY.md](./SCREEN_INVENTORY.md), die 36 kritischen End-to-End-Flows in [FLOW_MATRIX.md](./FLOW_MATRIX.md).

## Web-Seiten

### Public, Auth und Entry

| Route | Zweck | Status in Teil 1 |
| --- | --- | --- |
| `/` | Landing fuer ausgeloggte Nutzer, App-Routing fuer eingeloggte Nutzer | Production HTTP 200; visuelle Public-QA nicht erneut aufgenommen |
| `/login` | Gemeinsamer Auth-Screen im Login-Modus | Production HTTP 200; Real-Login bestand bereits auf Native |
| `/register` | Gemeinsamer Auth-Screen im Register-Modus | Production HTTP 200; Fresh-account-E2E offen |
| `/auth/callback` | PKCE/OAuth Code Exchange | Implementiert und getestet; Real-Google-Callback offen |
| `/auth/confirm` | Nutzerbestaetigte Email-Verifikation | Implementiert; Live-Mailflow offen |
| `/auth/mfa` | AAL2/TOTP | Native Owner-Session runtime-verifiziert |
| `/auth/recovery` | Recovery-Anforderung | Implementiert; Live-Mailflow offen |
| `/auth/update-password` | Passwort aktualisieren | Implementiert; Live-E2E offen |
| `/mobile-auth/callback` | Native PKCE-Rueckkehr | Implementiert; Deep-Link-E2E offen |
| `/mobile-return` | Browser-zu-App Rueckkehr | Implementiert; Store-/Checkout-Rueckkehr offen |
| `/setup` | Fehlende Supabase-Konfiguration | Implementiert; Production hat Konfiguration |
| `/onboarding` | Gemeinsamer Einstieg in Kalibrierung | Reused `HomeScreen`; Fresh-account-E2E offen |
| `/demo` | Statische 60-Sekunden-Produktdemo | Production HTTP 200, keine Supabase-Writes |

### Core Product

| Route | Zweck | Status in Teil 1 |
| --- | --- | --- |
| `/dashboard` | Today / Daily Decision | Native Gegenstueck runtime-verifiziert |
| `/nutrition` | Tagesziele, Timeline, Suche, Cookbook, Scans | Native runtime-verifiziert; Web Build 549 kB First Load |
| `/workouts` | Today, Plaene, Verlauf, Session | Native Startscreen runtime-verifiziert |
| `/recovery` | Readiness, Check-in, Signals, Analytics | Native runtime-verifiziert |
| `/ai` | Action Coach und Meal Review | Native Startscreen, reale Textantwort und sicherer Foto-Fallback runtime-verifiziert; Action-Resolve offen |
| `/barcode` | Barcode Einstieg | Native Kamera runtime-verifiziert |

### Account und Sekundaerbereiche

| Route | Zweck | Status in Teil 1 |
| --- | --- | --- |
| `/connect` | Devices und Sync Center | Native mit realen Health-Records verifiziert |
| `/supplements` | Routinen und Logs | Native runtime-verifiziert; Mengenformat auffaellig |
| `/community` | Freunde und Challenges | Native runtime-verifiziert; mixed locale/prototypische Inhalte |
| `/premium` | Membership und Billing | Implementiert; reale Kaufpfade extern offen |
| `/profile` | Profil, Gewicht, Datenrechte | Native runtime-verifiziert |
| `/settings` | Sprache, Briefing, Privacy und Account | Native in Profile Settings gebuendelt |
| `/feedback` | Closed-Beta Feedback | Implementiert; Submit nicht ausgeloest |

### Operations und Legal

| Route | Zweck | Status in Teil 1 |
| --- | --- | --- |
| `/launch` | Start-/Intro-Sequenz | Implementiert; nicht als Kernnavigation exponiert |
| `/debug` | Diagnose | Route vorhanden; nicht fuer normalen Beta-Flow |
| `/developer` | Owner-/Developer-Funktionen | Client-Gate sichtbar; keine sensitiven Daten ohne Zugriff |
| `/impressum` | Offline Legal | Production HTTP 200; finale Angaben extern zu pruefen |
| `/datenschutz` | Offline Legal | Production HTTP 200; fachliche Freigabe offen |
| `/agb` | Offline Legal | Production HTTP 200; fachliche Freigabe offen |
| `/widerruf` | Offline Legal | Build erfolgreich |
| `/kontakt` | Offline Kontakt | Production HTTP 200 |

## Native Screens

| Ebene | Screens |
| --- | --- |
| Entry | Environment Guard, Auth, MFA, Legal Gate, Onboarding |
| Root | Today, Nutrition, Training, Recovery, Coach |
| Overlay | Quick Add, Food Capture, Barcode Camera, Food Review, Meal Coach Review, Check-in, Workout Session |
| Account | More Hub, Devices, Membership, Profile & Settings, Supplements, Community, Feedback |
| Legal | Imprint, Privacy, Terms |

Native nutzt dieselben Core-Vertraege und mehrere Product-UI-Komponenten, aber nicht dieselben kompletten Screens wie Web. `mobile/src/App.tsx` enthaelt weiterhin Root-Controller und mehrere Screenimplementierungen.

## Kernflows

| Flow | Implementierung | Teil-1-Nachweis | Offener Release-Nachweis |
| --- | --- | --- | --- |
| Registrierung -> Legal -> Kalibrierung -> Starterplan | Servervalidierter idempotenter Onboarding-Endpunkt | Code + Tests | Frischer echter Account auf Web und Android |
| Login -> MFA -> Bootstrap | Supabase PKCE/AAL2, typisierte Bootstrap-Fehler | Runtime-verifiziert | OAuth-Deep-Link und abgelaufene Session real |
| App Start/Resume -> Health Sync -> Bootstrap Refresh | Native Lifecycle, Health Plugin, Summary API | Reale Records sichtbar | revoked/partial permission und Zeitzonenwechsel real |
| Check-in -> Recovery -> Decision | Daily Check-in, Recalculate, Intelligence Refresh | Code + Tests, Entry sichtbar | Neuer realer Submit ohne bestehende Daten zu veraendern |
| Food Search -> Reference -> Gramm -> Confirm | Provider, signed reference, server recalculation | Code + Tests | kompletter Real-Search-E2E |
| Barcode -> Freeze -> Produkt -> Review -> Meal | ML Kit, Barcode API, Food Review | Kamera runtime-verifiziert | echter Code bis Persistenz, inkl. fehlender Makros |
| Foto -> Vision -> Rueckfrage -> Review -> Meal | AI Gateway, Reconcile, deterministic nutrition | Capture runtime-verifiziert | echtes Foto, Timeout, Retake und Persistenz |
| Meal -> Live Replan | Meal Confirm + Intelligence Refresh | Bestehende Activity sichtbar | Differenznachweis vor/nach neuer Mahlzeit |
| Plan -> Start -> Sets -> Pause/Restore -> Finish | Template/Session APIs | Startscreen sichtbar, Tests | echter Session-Restart und Abschluss |
| Coach Prompt -> Evidence -> Proposal -> Confirm | serverseitiger Kontext, AI Schema, Action API | Startscreen sichtbar | echter Prompt, Fallback und Action Resolve |
| Supplement -> Reminder -> Log -> Resume | API, Local Notifications, Queue | Routinen sichtbar | Notification-Permission, Deep Link, timezone |
| Membership -> Purchase/Restore -> Entitlement | Stripe/Google APIs + central capabilities | Code + Build | Stripe Test-E2E und Play Internal Testing |
| Export/Delete | Privacy APIs | Code vorhanden | Export pruefen; Delete nur mit bewusstem Testaccount |

## Navigationswahrheit

- Root-Tabs sind konsistent: Today, Nutrition, Training, Recovery, Coach.
- Account ist kein Root-Tab und wird ueber das Profilicon geoeffnet.
- Native verwendet intern trotzdem `tab = "more"`; das ist technische Sekundaernavigation.
- Quick Add ist global und funktioniert als Sheet.
- Android Back-/Modal-Prioritaet ist implementiert, aber noch nicht als automatisierter real-device Test festgehalten.
- Sekundaerscreens zeigen aktuell Root-Header, Back-Button und Bottom-Tabs gleichzeitig. Diese dreifache Navigation ist ein visueller und ergonomischer Folgepunkt.
