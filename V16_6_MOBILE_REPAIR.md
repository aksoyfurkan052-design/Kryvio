# Kryvio V18 Mobile Repair

Focus fixes:
- Training page is mobile-first with tabs instead of desktop grid.
- Barcode scanner no longer forces a fake porridge fallback for drinks.
- Live EAN lookup uses OpenFoodFacts through /api/barcode/[code].
- If no product is found, Kryvio asks for search/manual fallback instead of logging the wrong food.
- AI Coach returns stable demo answers if OPENAI_API_KEY is missing, so no endless spinner.
- AI Scan has a working Ultra demo flow for text/product descriptions.

Deploy as a new Vercel project. Use the same Supabase Env values.
