# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Operator Input Required

No values in this document may be guessed. Supply only details approved for public display.

Status reviewed: 2026-07-27. Public, paid and store release remain blocked.

## Public operator details

| Configuration | Required input | Status |
| --- | --- | --- |
| `KRYVIO_LEGAL_OPERATOR_NAME` | Full legal name of the service provider | Missing |
| `KRYVIO_LEGAL_BUSINESS_NAME` | Trading/business name, if different | Open |
| `KRYVIO_LEGAL_FORM` | Legal form | Open |
| `KRYVIO_LEGAL_ADDRESS_LINE1` | Serviceable public address | Missing |
| `KRYVIO_LEGAL_POSTAL_CODE` | Postal code | Missing |
| `KRYVIO_LEGAL_CITY` | City | Missing |
| `KRYVIO_LEGAL_COUNTRY` | Country | Missing |
| `KRYVIO_LEGAL_PUBLIC_EMAIL` | Public legal contact | Missing |
| `KRYVIO_LEGAL_PHONE` | Phone, if legally/operationally required | Open |
| `KRYVIO_LEGAL_COMPANY_NUMBER` | Company-register number, if applicable | Open |
| `KRYVIO_LEGAL_REGISTER_COURT` | Register court, if applicable | Open |
| `KRYVIO_LEGAL_VAT_ID` | VAT ID, if applicable | Open |
| `KRYVIO_LEGAL_TRADE_AUTHORITY` | Trade authority, if applicable | Open |
| `KRYVIO_LEGAL_CHAMBER_MEMBERSHIP` | Chamber membership, if applicable | Open |
| `KRYVIO_LEGAL_BUSINESS_PURPOSE` | Business purpose/activity | Open |
| `KRYVIO_LEGAL_REPRESENTATIVE` | Authorized representative, if applicable | Open |
| `KRYVIO_LEGAL_MEDIA_OWNER` | Media owner, if applicable | Open |
| `KRYVIO_LEGAL_EDITORIAL_PURPOSE` | Basic editorial direction, if applicable | Open |

`KRYVIO_RELEASE_MODE=public_beta` or `paid` is blocked by code if the minimum operator name, address, country, and public email fields are absent. This technical gate is not a legal completeness check.

## Contact operations

Confirm forwarding, access controls, owners, escalation path, and tested delivery for:

- `support@kryvio.app`
- `privacy@kryvio.app`
- `security@kryvio.app`
- `billing@kryvio.app`

Decide support languages, business hours, target first-response times, emergency wording, attachment handling, identity-verification steps, support-data retention, and deputy ownership. Do not publish an SLA or bug-bounty promise until the process exists.

## Privacy and processor decisions

- Controller identity and exact legal bases for each purpose: `LEGAL_REVIEW_REQUIRED`.
- Supabase and Vercel regions, DPAs, subprocessors, backup behavior, deletion commitments, and transfer mechanisms.
- AI Gateway/provider model list, processing region, zero-data-retention availability, and no-training contractual status.
- PostHog and Vercel Analytics activation decision, hosting region, retention, and DPA.
- Stripe and Google Play billing activation, merchant identity, tax handling, and retention obligations.
- Email/support provider and push provider, if introduced.
- Retention periods for account data, support, feedback attachments, security logs, AI usage events, rate-limit events, billing evidence, legal acceptances, analytics, and backups.
- Whether an EU representative, DPO, or additional authority contact is required.

## Subscription and consumer-law decisions

- Final store product IDs, localized price presentation, billing periods, trial/introductory offers, renewal, downgrade behavior, refunds, grace periods, and cancellation instructions.
- Withdrawal/right-of-cancellation wording for digital services and immediate performance: `LEGAL_REVIEW_REQUIRED`.
- Professional approval of the current Ultra
  `fair_use_unlimited` policy for normal personal Food Scan use, including
  warning, throttling, review and appeal wording. This is a product contract,
  not legal approval, and must not be promoted in a paid store build before
  review.

## Release evidence still required

- Professional review of all DE/EN/TR documents.
- Remote migration and RLS verification with two accounts.
- Account export and deletion E2E against a dedicated QA account.
- Google Play Data Safety and Health Apps declarations.
- Public deletion URL entered and verified in Play Console.
- Billing purchase, pending, restore, refund, cancellation, and account-conflict tests.
- Incident response, secret rotation, backup restore, and deletion-from-backups procedures.
- Physical Android accessibility, offline legal access, export, and deletion QA.
- QA Account A, QA Account B, and a separate deletable QA account for
  mutating durability, isolation, export, and deletion evidence.
- Preview application and two-account verification of
  `20260727102000_workout_session_durability.sql`.
- Google Play Internal Testing catalog, real localized provider prices,
  server verification, acknowledgement, RTDN, pending, grace, expired,
  refund, restore, upgrade, downgrade, and account-conflict evidence.
