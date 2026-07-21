# Kryvio V23, Core Stability + Real Premium Core

## Audit, 20 konkrete Probleme

1. Der Plan-Erstellen-Screen konnte während Profil-Loading erscheinen.
2. Onboarding-Status, Profilstatus und Auth-Status waren nicht sauber getrennt.
3. Route-Wechsel wirkten blockierend, wenn Live-Daten langsam kamen.
4. Lokaler Planstatus wurde nicht stabil als UI-Cache genutzt.
5. AppShell konnte während Supabase-Loading verschwinden.
6. Page Loading war zu global statt page-basiert.
7. Dashboard konnte nach Onboarding kurz leer wirken.
8. Training brauchte verlässliche Starter-Daten.
9. Nutrition brauchte sichtbaren AI Food Scan und klare Food-Quellen.
10. Scan Credits und Wallet mussten ruhiger angezeigt werden.
11. Rewards durften nicht für kleine Klicks ausgelöst werden.
12. Challenges brauchten manuelles Claiming statt Popups.
13. Device Sync musste Demo/Bereit/Native klar unterscheiden.
14. Premium musste Wert erklären statt nur Pläne listen.
15. Settings enthielt zu wenig rechtliche Zugänge.
16. Öffentliche Legal Pages fehlten.
17. Sidebar unten konnte bei großen Inhalten zu eng wirken.
18. Mehrsprachigkeit war vorbereitet, aber nicht genug in Settings verankert.
19. Debug war hilfreich, aber Plan-Status war im Core nicht stabil genug.
20. Die erste App-Minute nach Login musste robuster sein.

## V23 Fixes

- AppShell zeigt Onboarding nur noch, wenn der Planstatus sicher geladen wurde.
- Planstatus wird pro User in localStorage gecacht.
- Während Profil-/Plan-Loading bleibt die App Shell sichtbar.
- Cached Plan Status verhindert 5 bis 10 Sekunden Blockaden beim Seitenwechsel.
- Provider trennt `authStatus` und `planStatus`.
- Root/Home zeigt bei unbekanntem Planstatus Skeletons statt Onboarding.
- Legal Pages ergänzt: Impressum, Datenschutz, AGB, Widerruf, Kontakt.
- Settings enthält Legal Links.
- Supabase SQL wurde um Indexes für häufige User-Queries ergänzt.
- V23 bleibt kompatibel mit bestehenden V22 Tabellen.

## Testreihenfolge

1. Login.
2. Dashboard öffnen.
3. Nutrition öffnen.
4. Training öffnen.
5. Coach öffnen.
6. Geräte öffnen.
7. Profil öffnen.
8. Settings öffnen.
9. Browser Refresh.
10. Neuer Tab.
11. Logout.
12. Wieder Login.

Erwartung: Plan-Erstellen erscheint nur auf `/onboarding` oder wenn ein User nachweislich keinen Plan hat.
