# Kryvio V22, Real Premium Core

## Audit, 20 konkrete Probleme
1. AI Food Scan war nicht sichtbar genug in Ernährung.
2. Free Scanner-Limits hatten keinen guten Gegenwert.
3. Challenges waren zu allgemein.
4. Rewards wirkten wie XP-Bloat statt Produktlogik.
5. Scan Credits wurden nicht klar angezeigt.
6. Premium erklärte Features, aber nicht den Nutzen.
7. Food-Einträge hatten keine Quelle.
8. AI Scan hatte keinen sauberen Bestätigungsflow.
9. Fehlerzustände bei AI Scan waren zu schwach.
10. Mehrsprachigkeit fehlte.
11. Arabisch hatte kein RTL-Fundament.
12. Settings waren nicht strukturiert genug.
13. Nutrition hatte zu wenig klare Aktionen.
14. Barcode und AI Scan waren nicht klar getrennt.
15. Device Sync wirkte zu sehr wie Live, obwohl Integrationen vorbereitet sind.
16. Challenge Rewards wurden nicht manuell abgeholt.
17. XP konnte zu häufig wirken.
18. Premium war zu sehr Pricing-Tabelle.
19. Onboarding/Core Loop brauchte Rewards und Scan Credits.
20. Supabase Schema hatte keine V22 Tabellen für Food Scan und Wallet.

## Umsetzung
- i18n Basis für 13 Sprachen mit Settings Sprache.
- AI Food Scan Fullscreen Flow mit Bildupload, Analyse, Ergebnisprüfung, Mahlzeit speichern.
- `/api/ai/food-scan` Server Route. API Key bleibt serverseitig.
- Reward Wallet mit Barcode Credits, AI Scan Credits, Premium Trial, Level und Streak.
- Challenges mit Progress und Claim Button.
- Nutrition Actions: KI Scan, Barcode, Suche, Favoriten, Manuell.
- Food Source wird gespeichert und im Verlauf gezeigt.
- Scan Limit Logik für Free/Pro/Ultra.
- V22 SQL mit RLS Policies.

## Wichtig
Nach Deploy `supabase/schema.sql` erneut ausführen. Das SQL ist safe zum erneuten Ausführen.
