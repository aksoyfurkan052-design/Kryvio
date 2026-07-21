# Kryvio V20 Product Owner Redesign

## 20 größte Probleme aus der bisherigen App

1. Dashboard führte nicht klar genug durch den Tag.
2. Training wirkte noch wie ein Feature, nicht wie das Hauptprodukt.
3. Scanner war eine normale Seite, kein Scanner-Modus.
4. App enthielt zu viele interne Versions- und Marketingtexte.
5. Coach gab teilweise generische Antworten.
6. Device Sync zeigte Daten, leitete aber nicht genug Entscheidungen ab.
7. Community wirkte zu breit statt relevant.
8. Premium zeigte Pläne, aber noch zu wenig Produktlogik.
9. Mobile Navigation versteckte wichtige Bereiche.
10. Food Logging brauchte zu viele Klicks.
11. Barcode-Flow brauchte klarere Bestätigung vor dem Loggen.
12. Training brauchte Rest Timer und Satz-für-Satz Fokus.
13. Workout History brauchte Volumen, PRs und Heatmap.
14. Muskelgruppenanalyse fehlte als Trainingsfeedback.
15. Empty States waren noch nicht ruhig genug.
16. Loading und Sync Texte wirkten technisch.
17. Developer/Debug war für normale Nutzer zu sichtbar.
18. Abo-Gates waren nicht professionell genug erklärt.
19. Scanner und AI Estimate mussten klar trennen: verified, estimate, manual.
20. App wirkte teilweise wie eine Sammlung von Pages statt ein Produktfluss.

## V20 Prioritäten

1. Dashboard als Tagesführung.
2. Training als bestes Feature.
3. Scanner als Fullscreen Overlay.
4. KI nur mit echtem Nutzen.
5. Device Sync als Entscheidungssystem.
6. Premium als klares Produkt.
7. Weniger Text. Mehr Klarheit.
8. Mobile-first QA.

## V20 Umsetzungen

- AppShell bereinigt.
- Keine technischen Versionsnamen in der Nutzeroberfläche.
- Kein „Aura Fitness OS“ oder unnötige interne Texte.
- Scanner kann als Fullscreen Overlay geöffnet werden.
- Dashboard zeigt Tagesstand, Bereitschaft und nächste Aktion.
- Training erhält Workout-Modus, Satz-Tracking, Rest Timer, Heatmap, History und Muskelgruppenanalyse.
- Device Sync zeigt konkrete Handlungsempfehlungen.
- Community zeigt nur relevante Updates.
- Premium Seite zeigt professionelle Planlogik, Featurevergleich und Payment-Vorbereitung.

## Vor V20 Payments

Kryvio sollte erst qualitativ stabil bleiben:

- Profilwerte speichern zuverlässig.
- Plan bleibt stabil.
- Coach nutzt echte Daten.
- Scanner speichert keine ungeprüften Daten.
- Training speichert zuverlässig.
- Mobile Scroll und Navigation bleiben stabil.

Danach kommt Payment:

- Checkout Route aktivieren.
- Webhook Route bauen.
- Abo Status in Supabase speichern.
- Customer Portal bauen.
- Ultra nach erfolgreicher Zahlung automatisch aktivieren.
