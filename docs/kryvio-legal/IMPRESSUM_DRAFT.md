# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Imprint Draft

The runtime imprint at `/impressum` is generated from `lib/legalConfig.ts` and the shared DE/EN/TR content in `packages/core/src/legal.ts`. It deliberately shows an incomplete-configuration warning in closed beta instead of inventing public details.

## Required final sections

1. Operator's full legal name and legal form.
2. Business/trading name, where applicable.
3. Serviceable address.
4. Public email and any legally required direct-contact channel.
5. Authorized representative, where applicable.
6. Company register number and court, where applicable.
7. VAT ID, trade authority, trade authorization, and chamber membership, where applicable.
8. Business purpose/activity.
9. Media owner and basic editorial direction, where applicable.
10. Content, external-link, and copyright wording reviewed for the actual service.

No register, VAT, trade, authority, chamber, representative, media-owner, address, or dispute-resolution claim may be published until the operator supplies it and counsel confirms applicability. No outdated EU ODR clause has been copied into the product.

## Release behavior

- `closed_beta`: missing public details may be displayed only as an explicit incomplete closed-beta warning.
- `public_beta` or `paid`: the application build is blocked when minimum operator name, address, country, and public email are missing.
- The technical minimum is not proof that all Austrian disclosure duties are satisfied.

## Legal review source

Applicability depends on the actual operator, legal form, and activity. Review should include Austrian ECG/UGB/GewO/media-law requirements. The current technical reference includes [Austrian ECG §5](https://ris.bka.gv.at/Dokumente/Bundesnormen/NOR40025801/NOR40025801.pdf).

