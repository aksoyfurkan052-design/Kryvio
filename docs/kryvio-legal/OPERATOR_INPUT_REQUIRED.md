# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Operator Input Required

No values in this document may be guessed. Supply only details approved for public display.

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
- Whether Fair Use and genuinely unlimited normal personal Food Scans will be offered. Current code has finite quotas and must not advertise unlimited use.

## Release evidence still required

- Professional review of all DE/EN/TR documents.
- Remote migration and RLS verification with two accounts.
- Account export and deletion E2E against a dedicated QA account.
- Google Play Data Safety and Health Apps declarations.
- Public deletion URL entered and verified in Play Console.
- Billing purchase, pending, restore, refund, cancellation, and account-conflict tests.
- Incident response, secret rotation, backup restore, and deletion-from-backups procedures.
- Physical Android accessibility, offline legal access, export, and deletion QA.

