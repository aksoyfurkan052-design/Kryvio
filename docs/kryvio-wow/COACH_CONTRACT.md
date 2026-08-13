# Kryvio Coach Contract

Stand: 2026-07-29

## Zweck

Der Coach ist eine Erklaerungs- und Aktionsebene ueber derselben taeglichen
Produktwahrheit, die Today und Recovery verwenden. Er ist keine zweite
Recommendation Engine und berechnet weder Readiness noch Confidence im Client.

## Aktuelle produktive Action

Die erste produktive Coach-Action ist
`adjust_calorie_target`: eine kleine, temporaere und vollstaendig
rueckgaengig machbare Anpassung des bestehenden Kalorienziels.

Sie wurde gewaehlt, weil das vorhandene Profil bereits ein persistiertes
Kalorienziel besitzt und die bestehende Expenditure-Domain eine konservative
TDEE-Bewegung liefert. Die Action:

- erfindet keine Mahlzeiten, Health-Werte oder Trainingsdaten;
- veraendert weder Supplements noch medizinische oder Recovery-Empfehlungen;
- erhaelt den bereits vom Nutzer gesetzten Zielabstand, indem nur die
  vorhandene TDEE-Differenz auf das aktuelle Ziel angewendet wird;
- ist auf maximal `75 kcal` und den vorhandenen Zielbereich
  `1.200-5.000 kcal` begrenzt;
- ist nur fuer volljaehrige Konten, Safety `clear`, eine aktive canonical
  Nutrition-Recommendation und einen aktuellen Expenditure-Zustand
  `adapting` mit `medium` oder `high` Confidence verfuegbar;
- wird bei fehlender, abgelaufener, aelter als 36 Stunden oder widerspruechlich
  gewordener Product Truth nicht angeboten beziehungsweise serverseitig als
  stale abgelehnt.

`packages/core/src/coach-action.ts` ist der gemeinsame typsichere Builder.
Das Sprachmodell erzeugt diese Mutation nicht. Es darf weiterhin erklaeren;
der Server haengt eine bereits deterministisch berechnete Action an die
Coach-Antwort.

## Canonical Source

Web und Android bilden den Coach-Zustand in dieser Reihenfolge:

1. `BootstrapPayloadV8.truth`
2. `buildDailyIntelligenceView(...)`
3. `buildCoachExperienceView(...)`
4. gemeinsame Coach-Presentation-Komponenten

`CoachExperienceViewModel` uebernimmt die vorhandenen Objekte fuer:

- `decision`, einschliesslich Recommendation ID und Version;
- `readiness`, einschliesslich meaning-first Status, echtem Score oder Range;
- `evidence`, einschliesslich fehlender und veralteter Signale;
- die erste bereits vorhandene offene Tagesplan-Aufgabe.

Der Adapter veraendert diese Objekte nicht. Damit koennen Today, Recovery und
Coach keine voneinander abweichenden IDs, Readiness-Werte oder Confidence-Bands
darstellen, solange sie denselben Bootstrap-Snapshot verwenden.

## Darstellung

Coach Home folgt dieser Hierarchie:

1. aktuelle Tagesentscheidung;
2. kompakter Readiness-Status;
3. eine bereits vorhandene offene Aufgabe;
4. Quick Questions;
5. Conversation.

Readiness ist meaning-first. Eine Range ohne serverseitigen Score bleibt eine
Range; es wird kein Mittelpunkt als Score erzeugt. Confidence erscheint nur als
`low`, `medium` oder `high` aus canonical Evidence. Die numerische Confidence
des unveraenderten Provider-Vertrags wird nicht als zweite UI-Wahrheit gerendert.

Eine strukturierte Antwort zeigt zuerst:

- direkte Antwort;
- wichtigsten canonical Grund;
- Evidence und fehlende Daten hinter Disclosure;
- canonical Confidence;
- bestaetigbare, zur aktuellen Recommendation passende Aktionen.

## Quick Questions und Requests

- Ein Tap sendet eine Quick Question direkt.
- Ein synchroner Request-Ref sperrt Doppeltaps vor dem ersten React-Render.
- Es gibt keine kuenstliche Verzoegerung und keinen Fake-Fortschritt.
- Waehrend einer echten Anfrage bleibt der Tageskontext sichtbar.
- Timeout, Offline und Providerfehler besitzen einen Retry mit dem letzten
  unveraenderten Prompt.
- Fehler veraendern keine Nutzerdaten.

## Proposal-, Confirm-, Apply- und Undo-Vertrag

Der persistierte Vertrag enthaelt:

- Action-, Nutzer-, Environment-, Recommendation- und Request-Referenzen;
- Recommendation-, Rule-, Model- und Action-Policy-Versionen;
- `beforeSnapshot` und `proposedAfterSnapshot`;
- Erzeugungs- und Ablaufzeitpunkt;
- explizite Confirmation-Pflicht;
- Status `proposed`, `confirmed`, `applied`, `undone`, `rejected`, `stale`
  oder `failed`;
- Idempotency-, Apply- und Undo-Request-IDs;
- Apply-/Undo-Zeitpunkte und eine monotone Result-Version.

Flow:

1. `/api/ai/coach` erzeugt und persistiert hoechstens ein gueltiges Proposal.
2. Web und Android zeigen denselben Before-/After-Diff, Wirkung, Dauer und
   Rueckgaengigkeit.
3. Erst ein ausdrueckliches Confirm ruft
   `/api/coach/actions/[id]/resolve` auf.
4. `v50_resolve_productive_coach_action` sperrt konkurrierende Resolves,
   revalidiert Recommendation, Expenditure und aktuelles Profilziel und
   mutiert Profil plus `plan_adjustments` in einer Transaktion.
5. Die Route liest das kanonisch gespeicherte Resultat erneut. Es gibt keine
   optimistische Erfolgsmeldung.
6. `/api/coach/actions/[id]/undo` und
   `v50_undo_productive_coach_action` stellen den exakten Before-Wert wieder
   her, solange keine spaetere manuelle Zielaenderung vorliegt.
7. Apply- und Undo-Replays geben das gespeicherte Resultat zurueck und
   erzeugen keine zweite Mutation.

Legacy-`adjust_targets` kann nicht mehr als produktive Mutation bestaetigt
werden, weil dieser Altvertrag kein verlaessliches Undo besitzt. Reine
Navigation bleibt Navigation und wird nicht als Mutation gezaehlt.

## Persistenz, RLS und Isolation

Die additive lokale Migration
`20260729120000_productive_reversible_coach_action.sql`:

- erweitert `coach_action_proposals` ohne destructive Datenoperation;
- fuehrt account- und environmentgebundene Idempotenz ein;
- behaelt die eigene SELECT-Policy;
- entfernt Client-INSERT/UPDATE/DELETE und erlaubt Mutationen nur der
  `service_role`;
- qualifiziert Tabellenzugriffe und setzt fuer beide
  `security definer`-Funktionen einen festen Search Path;
- bindet Proposal, Recommendation, Adjustment und Profil an denselben Nutzer;
- behaelt die Audit-Historie nach Apply und Undo.

SHA-256 der bytegenau geprueften Migration:
`EAFF62F7A038B65C6EAA5037805B8444A83352037FDC2FA4E997AED4D5DAAC32`.

Die Migration wurde nach erneutem Target Guard ausschliesslich auf
`Kryvio Preview` angewendet. Production blieb unveraendert. Die
Preview-History enthaelt danach die vier vorherigen Versionen plus exakt
`20260729120000`; es wurde keine weitere Migration angewendet.

## Accessibility und Motion

- Quick Questions und Action Buttons besitzen native Button-Semantik und
  Disabled-Zustaende.
- Der echte Processing-State verwendet eine einmalige polite Live Region.
- Evidence verwendet ein fokussierbares natives Disclosure.
- Die vorhandene Reduced-Motion-Regel entfernt nicht notwendige Animationen.
- Web und Android verwenden dieselbe DE-/EN-/TR-Copy.
- Android Back schliesst weiterhin zuerst Coach-Foto-Picker oder Review-Sheet.

## Verifikation

Automatisiert bestanden:

- gleiche Decision-Objektidentitaet und Recommendation ID/Version;
- gleiche Readiness- und Evidence-Objekte;
- Range-only ohne erzeugten Score;
- Missing HRV und stale Signale bleiben sichtbar;
- genau eine canonical Confidence-Darstellung;
- Direct Send und synchroner Double-Tap-Schutz;
- Offline, Error und Retry;
- Android-Back-Vertrag;
- DE, EN und TR;
- Proposal-Diff und Safety-Gates;
- Confirmation-Pflicht;
- Apply- und Undo-Idempotenzvertrag;
- stale Recommendation und stale Product Truth;
- Account-/Environment-Isolation und service-only Grants;
- gemeinsamer Web-/Mobile-Action-Vertrag.

Aktueller Gesamtstand:

- fokussiert: **6/6 Testdateien, 38/38 Tests**;
- vollstaendig: **151/151 Testdateien, 750/750 Tests**;
- Typecheck und ESLint: **PASS**;
- Next Production und Preview: **PASS**;
- Mobile Production und QA sowie Capacitor Production und QA: **PASS**;
- Android `assembleRelease` und QA `assembleDebug`: **PASS**;
- Samsung-Installation, Coach Home und 5/5 Root-Tabs: **PASS**;
- Runtime: **0 Crash, 0 ANR, 0 ungefangener TypeError**.

Der Pass veraendert Product Truth, Recommendation Ranking, Readiness,
Confidence, Entitlements und Provider-/API-Vertraege nicht.

## Reale Preview-Abnahme

Der aktuelle QA-Debug-Build wurde am 2026-07-29 auf dem Samsung SM-S931B
installiert. Der verifizierte lokale Preview-Adapter lieferte Bootstrap 200;
Coach Home und alle fuenf Root-Tabs wurden auf dem physischen WebView
geprueft. Der sichere synthetische Screenshot liegt unter
`evidence/coach-action-qa-coach-home-2026-07-29.png`.

Der produktive Golden Path ist bestanden:

1. QA Account A: Proposal, Diff, Confirm, Apply und Reload;
2. Apply-Replay ohne zweite Mutation;
3. Undo, Reload und exakter Ausgangswert;
4. Undo-Replay ohne zweite Mutation;
5. QA Account B: fremdes Proposal weder les-, resolve- noch undo-faehig;
6. Audit-Historie, Result-Version 2 und Cleanup bestaetigt.

Der erste echte Lauf deckte einen heterogenen PostgREST-Bulk-Upsert auf. Die
Persistenz gruppiert produktive Proposal- und Navigationseintraege nun nach
einheitlicher Spaltenmenge; ein Regressionstest sichert den Fix.

Die vollstaendige Evidenz steht in
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

**Urteil: COACH ACTION GOLDEN PATH PASS.**

## Generated-answer Grounding Boundary - 2026-08-13

Generated language is now explicitly downstream of canonical Product Truth.
Web and Android send a minimal context reference from the same Daily view model
used by Today. The server reloads account-scoped state, rejects stale decision
or readiness versions, and verifies that Product Truth did not change while
the provider was running.

Provider output is structurally limited to an answer, decision/evidence keys,
confidence band, approved knowledge references, an allowlisted action ID and a
safety boundary. A deterministic semantic verifier rejects unsupported
workout state, HRV/sleep values or trends, readiness numbers, exercise/load
details, foreign scope IDs, mutations and medical conclusions.

One bounded regeneration is allowed. Otherwise Kryvio returns a deterministic
fallback built only from canonical fields. Raw invalid output is neither
returned nor logged. The provider cannot create routes or persistence
payloads; server-owned actions still require confirmation.

Focused and clean-chain verification pass. The live five-question publication
matrix approved only two question-specific provider runs; two later calls were
rate-limited and one failed the strict explicit-missing-evidence assertion.
Therefore Coach Home is public-media eligible, while a generated-answer
screenshot is intentionally omitted. See
[KRYVIO_COACH_GROUNDING_CONTRACT.md](./KRYVIO_COACH_GROUNDING_CONTRACT.md) and
[KRYVIO_COACH_PROVIDER_VERIFICATION.md](./KRYVIO_COACH_PROVIDER_VERIFICATION.md).
