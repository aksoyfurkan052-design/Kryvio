# Kryvio Productive Coach Action - Preview Golden Path

Stand: 2026-07-29

Diese Datei ist die kanonische technische Evidenz fuer die erste produktive,
reversible Coach-Action auf dem isolierten Projekt `Kryvio Preview`.

## Ergebnis

**COACH ACTION GOLDEN PATH PASS**

| Gate | Ergebnis |
| --- | --- |
| Preview Target Guard | **PASS** |
| Migration Hash | **PASS** |
| Preview-only Migration Apply | **PASS** |
| Proposal und Before-/After-Diff | **PASS** |
| Explizite Confirmation | **PASS** |
| Apply genau einmal | **PASS** |
| Reload im Applied State | **PASS** |
| Apply-Replay ohne zweite Mutation | **PASS** |
| Undo genau einmal | **PASS** |
| Reload mit exaktem Ausgangswert | **PASS** |
| Undo-Replay ohne zweite Mutation | **PASS** |
| QA-A/B-Isolation | **PASS** |
| Audit-Historie und Result-Version | **PASS** |
| Fixture- und Nutzungs-Cleanup | **PASS** |
| Production unveraendert | **PASS** |

## Target Guard und Migration

Vor der Remote-Anwendung wurden CLI, Web, Mobile QA, Auth und die erwartete
Preview-Konfiguration erneut miteinander verglichen. Alle Quellen zeigten auf
dasselbe isolierte Preview-Projekt und nicht auf Production.

Freigegebene Datei:

`supabase/migrations/20260729120000_productive_reversible_coach_action.sql`

- Groesse: 17.035 Bytes
- SHA-256:
  `EAFF62F7A038B65C6EAA5037805B8444A83352037FDC2FA4E997AED4D5DAAC32`
- angewendete neue Migrationen: exakt **1**
- angewendete Version: `20260729120000`
- nachgelagerter Dry Run: keine weitere Migration ausstehend
- Production-Migrationen oder Production-Datenmutationen: **0**

Wegen der bekannten divergenten lokalen Historie wurde kein blindes
`--include-all`, kein `migration repair` und kein Replay alter Migrationen
verwendet. Ein isoliertes temporaeres Workdir enthielt ausschliesslich die
vier bereits registrierten Preview-Versionen und die freigegebene neue
Migration.

## Golden Path

Der Test verwendete ausschliesslich synthetische QA-Konten und den echten
Preview-API-/Supabase-Pfad:

1. QA Account A erhielt eine gueltige Nutrition-Recommendation.
2. Der Coach erzeugte ein persistiertes `adjust_calorie_target`-Proposal.
3. Before-/After-Diff, Wirkung und Rueckgaengigkeit wurden verifiziert.
4. Ohne explizite Confirmation erfolgte keine Mutation.
5. Apply erzeugte genau eine Profilmutation und genau einen Adjustment-Datensatz.
6. Bootstrap/Reload zeigte den kanonischen Applied State.
7. Derselbe Apply-Request lieferte das gespeicherte Resultat ohne zweite Mutation.
8. Undo stellte den exakten Before-Wert wieder her.
9. Bootstrap/Reload bestaetigte den exakten Ausgangswert.
10. Derselbe Undo-Request erzeugte keine zweite Mutation.
11. QA Account B konnte das Proposal von A weder lesen noch resolven oder undoen.
12. Audit-Historie, Statusfolge und monotone Result-Version wurden verifiziert.

Gemessene Laufzeiten des kontrollierten E2E:

| Phase | Dauer |
| --- | ---: |
| Proposal | 3.789,6 ms |
| Apply | 637,1 ms |
| Applied Reload | 2.681,7 ms |
| Undo | 485,9 ms |
| Undone Reload | 1.465,7 ms |

Das Endresultat besass Result-Version **2**. Der maximale
`plan_adjustments`-Bestand des Tests war **1**. Apply-, Apply-Replay-, Undo-
und Undo-Replay-Zaehler blieben jeweils bei **1**.

## Gefundener und behobener Laufzeitfehler

Der erste echte Preview-Lauf stoppte sicher mit
`503 coach_storage_unavailable`.

Ursache: `/api/ai/coach` versuchte ein heterogenes Array aus produktivem
Proposal und Navigationseintrag in einem gemeinsamen PostgREST-Upsert zu
persistieren. Bulk-Upserts benoetigen eine einheitliche Spaltenmenge.

Fix: produktive Proposal-Zeilen und Navigationseintraege werden in homogenen
Gruppen separat upserted. Es wurden weder Product Truth noch Recommendation,
Readiness, Confidence, Entitlements oder der Migrationvertrag veraendert.
Ein eigener Regressionstest deckt den Persistenzvertrag ab.

## Isolation und Cleanup

- Proposal, Request IDs und Idempotency Keys blieben account- und
  environmentgebunden.
- QA Account B erhielt fuer fremdes Resolve und Undo jeweils `404`.
- Profilziel, Recommendation-Ranks, Expenditure- und AI-Usage-Zustand von QA A
  wurden nach dem Test auf den vorherigen synthetischen Zustand
  zurueckgesetzt.
- Nach Cleanup verblieben **0** Test-Proposals, **0** Test-Adjustments und
  **0** zugehoerige Recommendation-/Expenditure-Fixtures.
- Es wurden keine privaten Hauptkonten, keine Health-Daten, kein Account
  Delete und kein Store-Kauf verwendet.

## Tests, Builds und Samsung

| Nachweis | Ergebnis |
| --- | --- |
| Coach-fokussiert | 6/6 Dateien, 38/38 Tests |
| Vollstaendige Regression | 151/151 Dateien, 750/750 Tests |
| Typecheck | **PASS** |
| ESLint quiet | **PASS** |
| Next Production Build | **PASS**, 48/48 Seiten |
| Next Preview Build | **PASS**, 48/48 Seiten |
| Mobile Production Build | **PASS**, 374 Module |
| Mobile QA Build und Capacitor Sync | **PASS**, 378 Module |
| Android Debug Build | **PASS**, 309 Tasks |
| Samsung Installation | **PASS** |
| Root-Tabs | **5/5 PASS** |
| Coach Home | **PASS** |
| Background/Foreground | **PASS** |
| Android Back | **PASS** |
| Fatal Exception / ANR / ungefangener TypeError | **0 / 0 / 0** |

Aktuelles QA-Debug-APK:

- Version: **45.2 (47)**
- Groesse: **54.533.706 Bytes**
- SHA-256:
  `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`

Sichere synthetische Geraete-Evidenz:

`evidence/coach-action-qa-coach-home-2026-07-29.png`

## Verbleibende Hinweise

- Der Datenbank-Advisor meldet fuer den Foreign Key
  `coach_action_proposals.recommendation_id` einen nicht blockierenden
  Performance-Hinweis. Die bestehende Mehrspalten-Indexierung ist nicht
  linksfuehrend fuer diesen Foreign Key; eine separate additive
  Performance-Migration benoetigt ein eigenes Review.
- Leaked-password protection ist im Preview-Auth-Projekt weiterhin
  deaktiviert.
- QA Account Delete, Google Play Internal Testing sowie externe Legal- und
  Betreiberfreigaben bleiben ausserhalb dieses Coach-Action-Gates offen.
- Es erfolgten kein Deployment, kein Commit, kein Push und keine
  Production-Aktion.
