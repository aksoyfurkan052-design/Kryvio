# Kryvio V20.1 Native UX Cleanup

## Die 20 größten UX-Probleme aus V20

1. Dashboard hatte zu viele erklärende Cards statt einer klaren Tagesentscheidung.
2. Viele Texte erklärten Features, statt direkt eine Aktion anzubieten.
3. Google Login konnte neue Nutzer direkt in die App lassen, ohne Plan-Onboarding.
4. Neue Accounts bekamen Default-Werte wie Gewicht, Ultra-Plan, Workouts und Challenges.
5. Training zeigte bei neuen Nutzern bereits Beispiel-Workouts, obwohl nichts getrackt wurde.
6. Device Sync zeigte Fake-Schlaf und Fake-Stress, obwohl kein Gerät verbunden war.
7. Auth-Screen erwähnte Apple Login, obwohl Apple Setup bewusst nicht aktiv ist.
8. Onboarding war zu wortreich und wirkte wie ein Formular, nicht wie ein Plan-Flow.
9. Public Landing erklärte technische Dinge wie Supabase, statt Wert zu zeigen.
10. Empty States wirkten teilweise wie Demo-Daten.
11. Quick Actions enthielten erklärende Sätze, die mobile UI schwerer machten.
12. Loading und Setup-Screens waren zu textlastig.
13. Nutrition zeigte viele Metriken gleichzeitig und wenig klare nächste Aktion.
14. Training hatte starke Funktionen, aber zu wenig Fokus auf die aktive Session.
15. Community sollte nur echte relevante Ereignisse zeigen, keine gefüllte Social-Fläche.
16. Premium wirkte teilweise wie Feature-Liste, nicht wie Kaufentscheidung.
17. Recovery sollte aus echten Device-Daten entstehen, nicht aus Default-Provider-Werten.
18. Level, Streak und Plan mussten bei neuen Nutzern bei 0 und Free starten.
19. App-Shell musste Onboarding erzwingen, unabhängig vom Login-Typ.
20. Die App brauchte mehr native Momente: Scanner Overlay, Bottom Sheets, schnelle Aktionen, weniger Website-Text.

## Priorität

1. Onboarding-Gate für Google Login.
2. Keine automatisch gefüllten Profile mehr.
3. Keine Fake-Workouts, Fake-Challenges oder Fake-AI-Messages für neue User.
4. Device-Daten nur anzeigen, wenn verbunden.
5. Text radikal kürzen.
6. Jede Seite auf eine Primäraufgabe reduzieren.

## Umgesetzt in V20.1

- Neue User starten mit Free, Level 0, 0 XP, 0 Streak.
- Kein Gewicht, Zielgewicht oder Kalorienziel wird automatisch gesetzt.
- Google OAuth Callback führt zuerst ins Onboarding.
- AppShell blockiert Dashboard, solange Onboarding nicht fertig ist.
- Demo-Workouts und Challenges werden nicht mehr automatisch in Supabase geschrieben.
- Workouts, Friends, Challenges und AI Messages bleiben leer, bis der Nutzer handelt.
- Device Cards zeigen keine Fake-Daten mehr, solange nicht verbunden.
- Apple Login Button wurde entfernt, bis Apple Developer Setup wirklich aktiv ist.
- Public Landing und Onboarding wurden textlich stark reduziert.
- Setup, Loading und Quick Actions wurden gekürzt.

## Nicht entfernt

- Dashboard
- Ernährung
- Training
- Scanner
- Coach
- Devices
- Community
- Profil
- Premium
- Debug
- Developer Mode

Die Funktionen bleiben erhalten. Die Experience wurde reduziert.
