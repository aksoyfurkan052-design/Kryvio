# Owner Launch Actions Required

Actions are intentionally ordered. Do not skip forward into billing/store activation while public data, legal or support gates are incomplete.

## Stage 1 - Public foundation

1. **Approve the exact Production migration.** Use the path/version/hash/byte payload in `OWNER_PRODUCTION_MIGRATION_APPROVAL.md`. Object diff, conflict prechecks, static audit, disposable apply/reapply, RLS, A/B, Stripe ordering, quota isolation, export, index and forward-fix reviews have passed. This approval authorizes no deployment or other mutation.
2. **Apply and verify exactly the approved migration.** Reconfirm target/history/hash first, apply only the named version, then repeat object, RLS, grant, function, account and provider-order verification while public/billing gates remain disabled.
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

- Production migration or data mutation without exact approval.
- Vercel Production deployment/promotion without approval.
- Live Stripe/Google billing activation or product/price creation without approval.
- Real signing secret generation/use, Play upload/publication or DNS change without approval.
- Account deletion, legal/store submission or paid service purchase without approval.
