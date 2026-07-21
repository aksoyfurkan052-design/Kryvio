# Kryvio V18 Production Core

V18 basiert auf V18, aber mit Produktions-Fokus:

- echter AI Coach Server-Endpunkt `/api/ai/coach`
- Google OAuth Button
- Apple OAuth Button
- OAuth Callback Page `/auth/callback`
- Barcode Server API `/api/barcode/[code]`
- stabileres Subscription/Plan Syncing mit Supabase
- Debug zeigt OpenAI Status
- SQL ergänzt AI Usage und Social Connections

## Deploy

```powershell
cd kryvio-v18-production-core
npm install
npm run build
npx vercel --prod
```

Bei Vercel:

```txt
Link to existing project? n
Project name? kryvio-v18-production-core
Directory? ./
Override settings? n
```

## Vercel ENV

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
OPENAI_API_KEY optional
OPENAI_MODEL optional
```

Nach ENV Änderung immer redeployen:

```txt
Deployments > Redeploy > without Build Cache
```

## Supabase SQL

Führe `supabase/schema.sql` einmal komplett aus.

## Reihenfolge

1. Email Login testen
2. Dashboard testen
3. AI Coach testen
4. Barcode testen
5. Google Provider einrichten
6. Apple Provider einrichten
