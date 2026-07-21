# Kryvio V19 Pro System

V19 ist der nächste Produkt-Schritt nach der stabilen Live-Version.

## Neu

- Smart Coach mit echtem User-Kontext.
- Coach kennt Profil, Ziel, Makros, heutige Meals, Wearables, Recovery und letzte Workouts.
- Training Memory: Du kannst dein Training als Text eingeben und speichern.
- Progression-Vorschläge pro Übung.
- Reminder-System für nächste Trainingseinheit.
- Professionelleres Abo-System Free, Pro, Ultra.
- Feature-Gates für AI, Scan, Wearables, Training Memory und Ultra Tools.
- Developer Console unter `/developer`.
- V19 SQL Upgrade für neue Tabellen.

## Start lokal

```powershell
cd kryvio-v19-pro-system
npm install
npm run dev
```

## Vercel Deployment

```powershell
npx vercel --prod
```

Antworten:

```txt
Link to existing project? n
Project name? kryvio-v19-pro-system
Directory? ./
Override settings? n
```

## Vercel ENV

Setze im neuen Vercel-Projekt:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
```

Optional für echte AI:

```txt
OPENAI_API_KEY
OPENAI_MODEL=gpt-4.1-mini
```

Danach redeployen ohne Build Cache.

## Supabase SQL

Führe in Supabase einmal aus:

```txt
supabase/schema.sql
```

Das SQL ist safe zum erneuten Ausführen.

## Test Reihenfolge

```txt
/debug
/register
/login
/dashboard
/ai
/workouts
/nutrition
/barcode
/premium
/developer
```
