# Kryvio V18 Website Setup Guide

## 1. Supabase

1. Öffne Supabase.
2. Erstelle ein neues Projekt.
3. Öffne SQL Editor.
4. Klicke New Query.
5. Kopiere `supabase/schema.sql` komplett hinein.
6. Klicke Run.
7. Öffne Settings, API Keys.
8. Kopiere Project URL.
9. Kopiere Publishable Key. Nicht Secret Key.

## 2. Vercel

1. Öffne dein Kryvio Projekt in Vercel.
2. Öffne Environment Variables.
3. Erstelle:

```txt
NEXT_PUBLIC_SUPABASE_URL = deine Supabase Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY = dein Publishable Key
NEXT_PUBLIC_SITE_URL = deine Vercel Domain
```

4. Speichere alle Variablen für Production, Preview und Development.
5. Öffne Deployments.
6. Klicke drei Punkte beim neuesten Deployment.
7. Klicke Redeploy.
8. Nutze Redeploy without Build Cache.

## 3. OpenAI

1. Erstelle einen API Key.
2. Speichere ihn in Vercel als `OPENAI_API_KEY`.
3. Redeploy.
4. Teste `/api/ai/coach`.

## 4. Stripe

1. Erstelle Stripe Account.
2. Erstelle Product `Kryvio Pro`.
3. Erstelle Product `Kryvio Ultra`.
4. Ultra Preis: 27,99 € monatlich.
5. Speichere Keys in Vercel.
6. Richte später Webhook auf `/api/stripe/webhook` ein.

## 5. Wearables

Garmin braucht Developer Approval oder Terra/ROOK. Apple Health braucht iOS Bridge. Google Health Connect braucht Android Bridge. Huawei braucht Huawei Developer Setup.
