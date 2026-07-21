# Kryvio V18 Performance Hotfix

## Ziel
V18 reduziert den langen Fullscreen-Loader nach Login. Die App Shell erscheint sofort mit einem optimistischen Profil. Supabase lädt Profil, Meals, Workouts und Devices danach parallel im Hintergrund.

## Neue Features
- Kein 5 bis 10 Sekunden blockierender Loader mehr.
- Supabase Queries laufen parallel und mit kurzen Timeouts.
- Dashboard lädt nur heutige Meals und die letzten Workouts.
- Background Defaults blockieren die UI nicht mehr.
- Wearable Readiness Engine V18.
- Schlaf, Tiefschlaf, REM, Sleep Score, Stress, HRV, Body Battery, Schritte und Aktivkalorien beeinflussen Tageskalorien und Makros.
- Adaptive BMR Anzeige: BMR bleibt Formel-Basis, Readiness verändert die Tagesberechnung.
- Neue Health Provider Felder in `supabase/schema.sql`.

## Wichtiges SQL Upgrade
Führe `supabase/schema.sql` einmal neu im Supabase SQL Editor aus.
Es ist sicher wiederholbar und ergänzt:

```sql
sleep_deep_hours
sleep_rem_hours
sleep_score
```

## Vercel Env
Im neuen V18 Projekt brauchst du wieder:

```env
NEXT_PUBLIC_SUPABASE_URL=https://dein-projekt.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=dein-publishable-key
NEXT_PUBLIC_SITE_URL=https://dein-v16-1-link.vercel.app
```

Nach Env Änderungen immer:

```txt
Deployments > Redeploy > Redeploy without Build Cache
```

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
