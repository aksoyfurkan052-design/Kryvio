# Kryvio - Plans and Entitlements

Stand: 2026-07-19

## Produktgrenze

- **Pro:** vollstaendiges Tracking und Planen, einschliesslich Nutrition, Barcode, Food Scan im Kontingent, Cookbook, Training, Body Check-in, Health Sync, Supplements und Basis-Trends.
- **Ultra:** Readiness, persoenliche Baselines, adaptive Vorschlaege, Recommendation Evidence, datenbewusster Coach, Live Replan, Weekly Review und erweiterte Analysen.

Ultra ist nicht `Pro plus mehr Scans`. Es ist die adaptive Interpretationsebene.

## Technischer Vertrag

- Screens fragen zentrale Capability-Namen ab, nicht Planstrings.
- AI-Kontingente kommen serverseitig aus Entitlement und Usage Events.
- Clientwerte koennen keinen Tarif freischalten.
- Webpreise kommen aus Stripe; Androidpreise aus Play Billing.
- Production-Kauf bleibt waehrend Closed Beta gesperrt.
- Paywalls bewerben nur end-to-end vorhandene Funktionen.

## Status

Die zentrale Policy verwendet Free `3 Food Scans/lokaler Tag`, Pro `60/Monat` als noch freizugebende sichere Policy und Ultra `fair_use_unlimited` ohne verstecktes regulaeres Tages-/Monatslimit. Free besitzt keine interpretierte Analyse, Pro reicht bis 30 Tage und Ultra bis 90 Tage. Personalisierte Coach-Analyse, Live Replan und Prepared Activity bleiben Ultra-Capabilities.

Der Server ist fuer Entitlement, Quota, Day Key, Environment und Idempotenz autoritativ. Privacy Export und Account-Loeschung bleiben planunabhaengig. Play-Produkte, Service Account, RTDN, Internal-Track-Kauf und Restore sind externe Release-Blocker; Production Billing bleibt deaktiviert.
