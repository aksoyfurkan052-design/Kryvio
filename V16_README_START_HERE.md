# Kryvio V18 Live Stable

Diese Version ist gebaut, damit Vercel-Deployments weniger Chaos machen.

## Wichtigste Regeln

1. Deploy immer aus dem inneren Ordner, dort wo `package.json` liegt.
2. Nie mit alten kaputten Vercel-Projekten verbinden.
3. Bei `Link to existing project?` immer `n` schreiben, wenn du sauber neu anfangen willst.
4. Nach Env-Änderungen in Vercel immer `Redeploy without Build Cache` machen.
5. Erst Email + Passwort testen. Google Login kommt später.

## Start lokal

```powershell
cd kryvio-v18-production-core
npm install
npm run dev
```

## Deploy

```powershell
Remove-Item .vercel -Recurse -Force -ErrorAction SilentlyContinue
npx vercel --prod
```

Antworten:

```txt
Link to existing project? n
Project name? kryvio-v18-production-core
Directory? ./
Override settings? n
```

## Vercel ENV

Setze in Vercel > Project > Environment Variables:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
```

Danach redeployen.

## Debug

Öffne:

```txt
/debug
```

Diese Seite prüft, ob Vercel die Env Values im aktuellen Deployment wirklich liest und ob Supabase erreichbar ist.
