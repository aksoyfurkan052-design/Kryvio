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

## Final Visible Sweep 2026-07-22

Zusaetzlich zentralisiert:

- Security-Check-Pflicht im Auth-Flow.
- Onboarding-Fehler fuer ungueltige Eingaben, fehlende Berechtigung, Timeout, Service-Ausfall und fehlgeschlagenes Speichern.
- Body-Data-Consent und Weight-Save-Fehler im Profile-Flow.

Formatter-Vertrag:

- Sichtbare Werte verwenden `formatMetric`, `formatNumber` oder `formatTime`.
- Deutsche Dezimalwerte verwenden Komma und geschuetzten Abstand, z. B. `90,0 kg`.
- Ueberfluessige Praezision wird vor der Darstellung begrenzt, z. B. `28.001 g` wird als `28 g` gerendert, sofern keine Dezimalstelle fachlich noetig ist.
- Mobile Health Summary formatiert Schlaf, HRV, Ruhepuls, Schritte und aktive Energie ueber denselben Core-Vertrag wie Web.

Neuer Guard:

- `lib/i18n-visible-copy.test.ts` blockiert bekannte sichtbare Systemstrings in Auth, Home, Profile und Mobile App, wenn sie erneut direkt in Screen-Dateien auftauchen.
- Der Guard prueft, dass diese Phrasen in zentralen Copy-Quellen liegen und dass EN, DE und TR fuer die neuen Keys vollstaendig sind.

## Devices und Health Trust

| Konzept | Deutsch | Englisch | Tuerkisch |
| --- | --- | --- | --- |
| Permission coverage | Berechtigungen | Permissions | Izinler |
| Available data | Verfuegbare Daten | Available data | Mevcut veriler |
| Current data | Aktuelle Daten | Current data | Guncel veriler |
| Used for current decision | Fuer die aktuelle Entscheidung verwendet | Used for the current decision | Guncel karar icin kullaniliyor |
| Needs attention | Pruefen | Needs attention | Kontrol gerekli |
| Last sync | Letzter Sync | Last sync | Son senkronizasyon |
| No recent data | Keine aktuellen Daten | No recent data | Guncel veri yok |

Die produktive Copy verwendet korrekte UTF-8-Zeichen. Die ASCII-Schreibweise in dieser Dokumentation vermeidet lediglich Encoding-Drift in historischen Markdown-Dateien. Technische Source IDs werden zentral auf Produktnamen gemappt; unbekannte IDs bleiben verborgen.

## System Starter Plan Names

| Semantic key | Englisch | Deutsch | Tuerkisch |
| --- | --- | --- | --- |
| `kryvio.full_body_starter` | Kryvio Full Body Starter | Kryvio Ganzkoerper-Einstieg | Kryvio Tuem Vucut Baslangic |

Die produktive zentrale Copy verwendet die korrekten Zeichen `Kryvio Ganzkörper-Einstieg` und `Kryvio Tüm Vücut Başlangıç`. Nur sicher erkannte Kryvio-Systemplaene werden lokalisiert. Frei benannte Nutzerplaene, einschliesslich Namen mit dem Wort `Kryvio`, bleiben exakt gespeichert und werden bei Locale-Wechsel nicht uebersetzt.

## Atomic Runtime Locale Contract 2026-07-22

- Web und Android wechseln die aktive Presentation Locale mit genau einem React-State-Commit.
- Fachliche Product-Truth-Snapshots duerfen weiterhin ihre serverseitige Locale tragen; sichtbare Daily-, Readiness-, Evidence-, Coach- und Membership-View-Models erhalten immer die aktive `presentationLocale`.
- Kein voruebersetzter Decision-, Greeting-, Readiness- oder Evidence-Satz wird als dauerhafter Locale-State gespeichert.
- `<html lang>`, `dir` und `data-kryvio-locale` werden im Layout-Effekt vor dem Paint mit demselben Snapshot aktualisiert.
- Die Android-Persistierung schreibt Settings und Profil asynchron, loest aber keinen Bootstrap-Refetch nur wegen des Sprachwechsels aus.
- Ein noch alter Profil- oder Product-Truth-Snapshot darf die aktive Auswahl desselben Accounts nicht ueberschreiben. Accountwechsel ignorieren eine Auswahl des vorherigen Accounts.
- `Devices & Datenschutz` ist kein gueltiger Mischbegriff. Die sichtbaren Titel lauten `Devices & Privacy`, `Geräte & Datenschutz` und `Cihazlar ve gizlilik`.
- Der Commit-Trace-Test rendert EN -> DE -> TR -> EN und weist fuer jeden sichtbaren Snapshot ausschliesslich Marker der aktiven Systemlocale nach.
