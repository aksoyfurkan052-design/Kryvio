# Kryvio - Release Truth

Stand: 2026-07-19

Die priorisierte Blockerliste steht in [RELEASE_BLOCKERS.md](./RELEASE_BLOCKERS.md), externe Abhaengigkeiten in [EXTERNAL_BLOCKERS.md](./EXTERNAL_BLOCKERS.md).

## Freigabeentscheidung

| Ziel | Entscheidung | Bedingungen |
| --- | --- | --- |
| aktueller Owner-Test | **Conditional Go** | ein Account, keine pending Queue beim Accountwechsel, keine destruktiven Mutationen |
| fuenf externe Ultra-Tester | **No-Go** | Offline-, Health-, Weight- und Notification-State noch nicht account-sicher |
| Android Internal Beta | **No-Go** | Kern-E2E, Release-Signing und Play-Billing-Nachweis fehlen |
| Public Web/Play | **No-Go** | Legal, Privacy/Delete, A11y, Store und Support offen |
| Production Checkout | **Locked** | im Produkt bewusst deaktiviert |

## Was wirklich live oder runtime-belegt ist

- Next/Vercel, Supabase und Android-App starten erfolgreich.
- Owner-AAL2 und Bootstrap laden reale Accountdaten.
- Today, Nutrition, Training, Recovery, Coach und Account sind erreichbar.
- Health Connect liest reale Records, wenn die Quelle sie liefert.
- Barcode-Aufloesung und Grammskalierung zeigen Makros korrekt.
- globale Food-Suche liefert lokale und USDA-Produkte.
- Coach liefert reale Antwort mit Evidence/Actions und sicheren Foto-Fallback.
- Production Checkout ist nicht live.

## Was nicht behauptet werden darf

- `Offline ist account-sicher`: Die aktuelle Native Queue ist global.
- `Alle Kernflows funktionieren`: Meal Save/Reload, Workout Restore/Finish, Coach Action und Fresh Onboarding sind nicht vollstaendig belegt.
- `Health ist vollstaendig`: HRV, aktuelle aktive Energie und Workouts fehlten im Testfenster.
- `10/10 bedeutet volle Datenabdeckung`: Es bezeichnet aktuell Berechtigungsumfang.
- `Web und Android sind identisch`: Shared Contracts existieren, komplette Screen-Paritaet nicht.
- `Play Billing funktioniert`: Bridge und APIs kompilieren, echter Store-Test fehlt.
- `AI kennt versteckte Zutaten`: Diese bleiben bestaetigungspflichtige Annahmen.
- `Legal ist freigegeben`: Betreiberangaben und fachliche Pruefung fehlen.
- `Kryvio ersetzt medizinische Beratung`: Das Produkt bleibt Wellness/Fitness.

## Entscheidungsregel

Ein Feature ist erst releasefaehig, wenn es erreichbar, funktional, persistiert, wieder geladen, bei Fehlern kontrolliert, account-isoliert, entitlement-korrekt und mit realem oder automatisiertem Nachweis belegt ist. Ein sichtbarer Button oder ein gruener Build reicht nicht.
