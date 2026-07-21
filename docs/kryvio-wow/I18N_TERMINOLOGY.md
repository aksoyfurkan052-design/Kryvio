# Kryvio - i18n und Terminologie

Stand: 2026-07-20

## Locale-Vertrag

Die Prioritaet bleibt unveraendert:

1. aktive Auswahl des Nutzers;
2. gespeicherte Profil-Locale;
3. lokaler Speicher beziehungsweise Cookie;
4. Englisch.

Browser-, Geraete- oder Regionssprache erzwingt niemals Deutsch. Unterstuetzt werden ausschliesslich `en`, `de` und `tr`.

## Zentrale Quellen

- Foundation-, Navigation-, Overlay-, Auth-, Sync-, Onboarding- und Quick-Add-Texte: `packages/product-ui/src/foundation-copy.ts`.
- Legal-Inhalte: locale-vollstaendige Datensaetze in `packages/product-ui/src/legal.tsx`.
- Diagramm- und Signaltexte: locale-vollstaendige Datensaetze in `packages/product-ui/src/data-viz.tsx`.
- Morning Briefing, Today, Recovery, Evidence und Datenbasis: `packages/product-ui/src/daily-copy.ts`.
- Fachspezifische Screen-Texte duerfen in dedizierten Copy-Resolvern liegen, aber nicht als bedingte JSX-Fragmente.

## Terminologie

| Begriff | Englisch | Deutsch | Tuerkisch |
| --- | --- | --- | --- |
| Today | Today | Heute | Bugun |
| Nutrition | Nutrition | Ernaehrung | Beslenme |
| Training | Training | Training | Antrenman |
| Recovery | Recovery | Erholung | Toparlanma |
| Coach | Coach | Coach | Coach |
| Confidence | Confidence | Einschaetzungssicherheit | Guven duzeyi |
| Data coverage | Data coverage | Datenabdeckung | Veri kapsami |
| Data freshness | Data freshness | Datenaktualitaet | Veri guncelligi |
| Quick Add | Quick Add | Schnell hinzufuegen | Hizli ekle |
| Check-in | Check-in | Check-in | Check-in |
| Today important | Important today | Heute wichtig | Bugun onemli |
| Why today? | Why today? | Warum heute? | Neden bugun? |
| Prepared by Kryvio | Prepared by Kryvio | Von Kryvio vorbereitet | Kryvio tarafindan hazirlandi |
| Available data | Available data | Verfuegbare Daten | Mevcut veriler |
| Signals used | Signals used | Verwendete Signale | Kullanilan sinyaller |

Die Tabelle beschreibt die Produktterminologie. Tatsaechliche UI-Texte enthalten die korrekten Unicode-Zeichen in den Copy-Dateien.

## Formatierung

Zahlen, Datum, Uhrzeit und Einheiten laufen ueber die Core-Formatter. Fehlende Messwerte werden als nicht verfuegbar dargestellt und niemals als numerische Null erfunden.

## Abnahme

- Automatisiert: Englisch-Fallback, Vollstaendigkeit der Foundation- und Daily-Copy, natuerliche Signalzaehlung sowie typische UTF-8-Artefakte.
- Offen: kompletter Runtime-Wechsel DE/EN/TR ueber Reload, Logout und OAuth mit dedizierten QA-Profilen.
