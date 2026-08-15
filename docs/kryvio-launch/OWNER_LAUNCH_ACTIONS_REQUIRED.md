# Owner Launch Actions Required

## Current next actions - 2026-08-15

1. **Completed - reviewed Web fixes committed and pushed.** Auth, hydration, Body Composition date, retry copy, tests, and launch documentation are on `main`; clean-chain verification passed.
2. **OAuth owner cost decision required.** Identify or purchase an owned Kryvio brand domain and decide whether to upgrade the Supabase organization from Free. The public baseline is USD 25/month for Pro plus USD 10/month for the Custom Domain add-on, before any domain-registration cost or usage overages. No purchase is authorized.
3. Complete professional legal/operator review and verify a real support-capable mailbox before Google brand verification. The currently configured brand-domain role addresses have no authoritative DNS/MX evidence.
4. Configure Google Branding with accurate Kryvio name/logo/public links and minimal identity scopes, then submit only when the owned-domain and legal gates are complete.
5. After the domain/cost decision, prepare the branded Supabase callback while retaining the default callback for rollback.
6. **Completed - replacement staged Production deployment.** Reviewed `main` was rebuilt in the Production environment with `--skip-domain`; the candidate is `READY`, protected by Vercel SSO, and the canonical alias remains unchanged.
7. Confirm the exact replacement staged callback in Production Supabase Auth and repeat same-origin Google login/re-login, account chooser, consent, PKCE, cancellation, replay, and external-`next` tests.
8. Repeat the non-destructive synthetic account golden path, including Body Composition save and zero hydration warnings.
9. Assign monitoring/security escalation ownership and complete a disposable backup restore rehearsal.
10. Separately authorize disposable Account Delete E2E if the public launch gate is to close.
11. Only after all evidence passes, request a separate canonical traffic-promotion review.

The OAuth branding workblock permits a staged `--skip-domain` deployment and
accurate provider configuration, but does not permit a domain purchase, paid
Supabase plan/add-on, canonical alias change, traffic promotion, billing
activation, account deletion, migration, legal publication, or store action.

Actions are intentionally ordered. Do not skip forward into billing/store activation while public data, legal or support gates are incomplete.

## Stage 1 - Public foundation

1. **Completed - exact Production migration approved.** The owner approval named path, version, hash, and byte count and authorized no deployment or other mutation.
2. **Completed - exact migration applied and verified.** Version `20260813152724` is registered once; Production now has the required 73-table contract, Preview is unchanged, and object/RLS/grant/function/data/index checks pass. See `PRODUCTION_MIGRATION_APPLY_RESULTS.md`.
3. **Provide/approve Production environment configuration.** Add the matrix variables in Vercel Production without exposing values; verify Production/Preview isolation.
4. **Provide final operator facts.** Confirm controller/operator identity, legal form/address/contact and all applicable Austrian/EU business facts.
5. **Complete professional legal review.** Review Privacy, Terms, Imprint, subscription terms, withdrawal/cancel, Fair Use, Health/AI, processors, retention and DE/EN/TR publication copies.
6. **Verify role mailboxes.** Demonstrate send/delivery/reply and assign owners for support, privacy, security and billing.
7. **Approve Production Auth configuration.** Exact Site URL/redirects, Google OAuth branding/client, mail sender/templates and abuse controls; then run signup/login/recovery/logout E2E.
8. **Approve disposable account-delete E2E.** Separate explicit permission for one synthetic account only; verify all rows/storage/session/local artifacts and isolation.
9. **Select monitoring and backup posture.** Assign uptime/error/security/billing alerts, retention and a tested restore procedure. Approve any paid plan before purchase.
10. **Approve first Production deployment.** Review commit SHA, env presence, migration verification, smoke plan and rollback; deployment and traffic promotion require separate confirmation.

## Stage 2 - Web paid launch

11. **Approve Stripe commercial configuration.** Legal seller, tax/refund/cancellation policy, exact products and localized prices. No values are hardcoded in UI.
12. **Approve Stripe sandbox lifecycle E2E.** Free/Pro/Ultra, upgrade/downgrade/cancel/failure/refund/restore/replay/out-of-order/account conflict.
13. **Approve live Stripe setup and controlled purchase.** Configure live keys/webhook only after source ordering gate is closed; run one owner-approved transaction/refund.
14. **Approve paid release activation.** Change release/billing gates only after legal/support/monitoring matrices pass.

## Stage 3 - Google Play

15. **Approve signing strategy.** Play App Signing, upload key creation/storage/recovery and restricted CI secrets.
16. **Configure Play Internal Testing.** App record, service account, test users, `kryvio_pro`/`kryvio_ultra` products/base plans, RTDN and store listing.
17. **Approve signed AAB upload to Internal Testing.** Name exact SHA/version/certificate; upload is not Production publication.
18. **Run and approve billing/device matrix.** Purchase, pending, ack, grace, hold, expiry, refund, restore, account conflict, reinstall and cross-platform entitlement.
19. **Approve Data Safety and Health declarations.** Verify against exact final AAB/SDKs/data flows; professional review where needed.
20. **Approve public store publication.** Separate final approval after closed-track evidence, support readiness and zero unresolved P0/P1.

## Explicitly still prohibited

- Any further Production migration or data mutation without a new exact approval.
- Vercel Production deployment/promotion without approval.
- Live Stripe/Google billing activation or product/price creation without approval.
- Real signing secret generation/use, Play upload/publication or DNS change without approval.
- Account deletion, legal/store submission or paid service purchase without approval.
