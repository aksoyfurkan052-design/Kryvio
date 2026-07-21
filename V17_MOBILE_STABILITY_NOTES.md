# Kryvio V18 Mobile Stability

This version fixes the issues reported on phone:

- Mobile scrolling is forced back on with touch scrolling rules.
- Training is rebuilt as a mobile-first flow with Session, Plans and Rank tabs.
- AI Coach always answers. If OPENAI_API_KEY is missing, it uses a local coach fallback instead of freezing.
- Barcode scanner no longer logs a wrong Porridge fallback when a product is not found.
- AI Food Estimate works as an Ultra text-estimate flow.
- Register redirects to onboarding so the goal questions are visible.
- Plan selection is stored in localStorage as a V18 override and also synced to Supabase, so Ultra does not randomly fall back to Free on reload.

Deploy as a new Vercel project and set the same environment variables:

NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL

Then redeploy without build cache.
