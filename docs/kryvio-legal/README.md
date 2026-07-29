# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Kryvio Legal, Privacy and Protection Pack

Status: technical implementation draft for the invite-only closed beta. This directory is not legal advice, does not certify GDPR, DDG, ECG, consumer-law, health-app, or Google Play compliance, and must not be treated as release approval.

## Implemented in code

- One typed DE/EN/TR source for imprint, privacy, terms, withdrawal, support, privacy requests, security reports, billing support, account deletion, subscription terms, Fair Use status, and health/AI notices.
- Public web routes plus an offline-capable mobile legal reader.
- Server-only public operator configuration with a release gate for `public_beta` and `paid` modes.
- Separate support, privacy, security, and billing contact roles.
- Versioned mandatory legal acceptance with localized SHA-256 document hashes.
- Explicit, withdrawable product-analytics choice. Analytics does not start before opt-in.
- Authenticated privacy export with secret redaction.
- Authenticated account deletion with a recent-authentication requirement and private feedback-file removal.
- Public account-deletion information at `/account-deletion`.
- Android backup disabled, cleartext disabled, cache-scoped FileProvider, release shrinking/minification, read-only Health Connect permission scope, and server-verified billing foundations.

## Not completed

- No professional legal review has been performed.
- Final operator details have not been supplied or verified.
- Role-address forwarding and response processes have not been verified.
- The additive legal migration has not been applied to the remote database in this pass.
- Retention periods, backup deletion behavior, processor contracts, transfer mechanisms, support SLAs, and incident-response ownership require operator input.
- Google Play Data Safety, Health Apps declaration, account-deletion URL, and store disclosures have not been submitted.
- Production checkout and public/paid launch remain blocked.
- Physical Samsung QA is pending because no device is currently connected.

## Documents

- `LEGAL_DATA_INVENTORY.md`: data categories, storage, export, deletion, risk, and unresolved legal basis.
- `PROCESSOR_INVENTORY.md`: repository-backed service-provider inventory.
- `OPERATOR_INPUT_REQUIRED.md`: exact missing operator decisions and public details.
- `IMPRESSUM_DRAFT.md`, `PRIVACY_POLICY_DRAFT.md`, `TERMS_OF_SERVICE_DRAFT.md`, `SUBSCRIPTION_TERMS_DRAFT.md`: review drafts mirrored by the shared runtime content.
- `FAIR_USE_POLICY_DRAFT.md`: implemented Ultra runtime policy and disclosure draft; professional legal review remains required.
- `HEALTH_AND_AI_DISCLOSURES.md`: wellness, AI, scan, and safety copy contract.
- `PLAN_DISCLOSURE_MATRIX.md`: actual capability and quota truth.
- `ACCOUNT_DELETION_CONTRACT.md`, `RETENTION_SCHEDULE.md`: technical lifecycle contracts and unresolved decisions.
- `GOOGLE_PLAY_DATA_SAFETY_DRAFT.md`: form-preparation draft, not a submitted declaration.
- `APP_PROTECTION.md`: implemented controls, gaps, and verification tasks.
- `LEGAL_REVIEW_CHECKLIST.md`, `RELEASE_BLOCKERS.md`: release gates.

## Authoritative references used for implementation review

- [Google Play User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
- [Google Play Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
- [Google Play account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [Google Play Health Apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)
- [Google Play Health Content and Services](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en)
- [Android Health Connect permissions](https://developer.android.com/health-and-fitness/health-connect/ui/permissions)
- [Austrian Data Protection Authority: data subject rights](https://dsb.gv.at/rechte-pflichten/ihre-rechte-als-betroffene-person)
