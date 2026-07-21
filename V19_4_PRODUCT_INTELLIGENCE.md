# Kryvio V19.4 Product Polish + Intelligence Upgrade

Diese Version kombiniert V19.3 Product Polish und V19.4 Intelligence Upgrade.

## Fokus

- Dashboard wirkt klarer und produktreifer.
- Nutrition hat Quick Add, Recent Foods, Micro Score, Food Quality und bessere Timeline.
- AI Coach nutzt echte Userdaten, Tagesdaten, Recovery, Wearables, Workouts und Planstatus.
- Training zeigt Wochenload, Volumen, Training Memory und Progressionskontext.
- Premium zeigt professionelle Planstruktur, Feature-Vergleich und klare Gates.
- Keine neuen Pflicht-Env-Variablen.
- Kein neues Supabase-Projekt nötig.

## Wichtig

Wenn du schon V19.2 SQL ausgeführt hast, brauchst du für V19.4 kein neues SQL. Du kannst `supabase/schema.sql` erneut ausführen, es ist safe.

## Deploy

```powershell
cd kryvio-v19-4-product-intelligence
npm install
npm run build
npx vercel --prod
```

Bei Vercel:

```txt
Link to existing project? n
Project name? kryvio-v19-4-product-intelligence
Directory? ./
Override settings? n
```

Danach Env Values setzen:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
```

Optional:

```txt
OPENAI_API_KEY
OPENAI_MODEL
```

Danach redeploy ohne Build Cache.

## Testreihenfolge

```txt
/debug
/register
/login
/dashboard
/nutrition
/workouts
/ai
/premium
/barcode
/profile
```
