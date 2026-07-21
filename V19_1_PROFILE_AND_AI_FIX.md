# Kryvio V19.1 Profile + AI Nutrition Fix

Diese Version behebt zwei konkrete Probleme aus V19:

1. Profilwerte wie Gewicht werden nach dem Speichern nicht mehr auf alte Defaults zurückgesetzt.
2. AI Food Estimate nutzt jetzt eine mengenbasierte Nährwertlogik statt einen generischen 180-kcal-Fallback.

## Wichtig

- Keine neue Supabase Datenbank nötig.
- Kein neues SQL nötig, wenn V19 SQL schon läuft.
- Nutze dieselben Vercel ENV Werte wie V19.

## Deploy

```powershell
cd kryvio-v19-1-persistence-ai-fix
npm install
npm run build
npx vercel --prod
```

Vercel Fragen:

```txt
Link to existing project? n
Project name? kryvio-v19-1-persistence-ai-fix
Directory? ./
Override settings? n
```

Danach Vercel ENV setzen:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
OPENAI_API_KEY optional
```

Dann Redeploy ohne Build Cache.

## Test

1. /profile öffnen.
2. Gewicht auf 88 setzen.
3. Speichern.
4. Seite neu laden.
5. Gewicht muss 88 bleiben.

AI Scan Test:

- `300g haferflocken` sollte ca. 1116 kcal liefern.
- `döner` sollte deutlich andere Werte liefern.
- Unbekannte Foods geben 0 kcal und verlangen Prüfung statt falsche Werte zu speichern.
