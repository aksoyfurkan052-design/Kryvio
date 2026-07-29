# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Legal and Store Review Checklist

## Operator and publication

- [ ] All `OPERATOR_INPUT_REQUIRED.md` fields supplied and applicability confirmed.
- [ ] Role email forwarding/access tested.
- [ ] Imprint reviewed for operator/legal form/activity.
- [ ] DE/EN/TR translation reviewed by qualified native/legal reviewers.
- [ ] No placeholder, draft marker, or incomplete-configuration warning remains in public/paid release.

## Privacy

- [ ] Controller, purposes, legal bases, special-category processing, Article 22 analysis, recipients, regions and transfers reviewed.
- [ ] Processor DPAs, subprocessors, retention and AI no-training/ZDR claims verified.
- [ ] Retention periods approved and implemented with cleanup jobs/tests.
- [ ] Health/wearable/analytics choices separate, off by default where optional, and withdrawal verified.
- [ ] Export covers deployed schema and excludes secrets/other accounts.
- [ ] Account deletion, backups, providers, support and legally retained billing records accurately disclosed.
- [ ] Data-subject request identity verification and response process operated.

## Terms and subscriptions

- [ ] Terms, consumer rights, digital-service conformity, liability, governing law and age gate reviewed.
- [ ] Store price, period, tax, renewal, cancellation, downgrade, grace period, refund, restore and account-conflict disclosures match actual store behavior.
- [ ] Withdrawal/right-of-cancellation wording reviewed for each sales channel.
- [ ] Production billing E2E completed without dark patterns.
- [ ] Implemented Ultra Food Scan Fair Use wording, abuse controls, warning/review/appeal process and support ownership reviewed end to end before paid launch.
- [ ] Pro Food Scan quota receives a final product/cost decision; current 60/month policy is not silently presented as final approval.

## Wellness, AI and safety

- [ ] No medical-device, diagnosis, treatment, injury-prevention, allergen-safety, or guaranteed-result claim.
- [ ] Food Scan review, Coach uncertainty, Recovery wellness, and Body check-in notices appear in relevant flows.
- [ ] Urgent warning flow stops normal training recommendations and uses approved local-emergency wording.
- [ ] Configured AI providers, model training/retention, image handling, and fallback behavior match policy.

## Google Play

- [ ] Final AAB dependency and permission audit.
- [ ] Data Safety form completed from actual production behavior.
- [ ] Health Apps declaration and permission justifications completed.
- [ ] Privacy and account-deletion URLs stable and entered in Play Console.
- [ ] Internal Testing billing/restore/pending/cancel/refund/RTDN/acknowledgement evidence.
- [ ] Store listing and in-app disclosures match capabilities, Free/Pro limits and Ultra Fair Use exactly.

## Security and operations

- [ ] Remote migrations, grants and RLS verified with two accounts.
- [ ] Independent threat/security assessment completed.
- [ ] Admin least privilege, MFA, access review, secret rotation, backups and incident response tested.
- [ ] Logging/analytics reviewed to exclude sensitive payloads.
- [ ] Physical Android delete/export/offline/legal/accessibility QA completed.
