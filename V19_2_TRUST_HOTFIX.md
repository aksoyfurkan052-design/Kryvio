# Kryvio V19.2 Trust Hotfix

V19.2 ist kein Feature-Bloat. Diese Version repariert Vertrauen.

## Fixes

- Profilwerte speichern stabiler.
- Profilseite zeigt Speicherstatus: Bereit, Speichern läuft, Gespeichert, Sync-Fehler.
- Profilwerte werden lokal gesichert und danach mit Supabase synchronisiert.
- Wenn Supabase kurz alte Daten liefert, gewinnt der frischere lokale Profilstand.
- Plan/Abo wählt den stärksten bekannten Stand aus Supabase Profil, Subscription und lokalem Backup. Ultra springt nicht mehr einfach auf Free.
- Food AI Estimate erkennt mehr Lebensmittel und arbeitet mengenbasiert.
- Unbekannte Foods werden nicht mit Fake-Werten geloggt.
- Scanner hat jetzt manuelle Produktanlage.
- Produktwerte sind vor dem Loggen editierbar.
- AI Estimate zeigt Warnungen bei Schätzung.
- Kein falscher Porridge-Fallback.

## Tests nach Deployment

1. `/debug` öffnen, alles grün prüfen.
2. `/profile` öffnen, Gewicht auf 88kg setzen, speichern, neu laden.
3. Prüfen, ob 88kg bleibt.
4. `/barcode` öffnen.
5. AI Estimate testen:
   - `300g haferflocken`
   - `döner`
   - `wasser 500ml`
   - `protein drink 330ml`
6. Unbekanntes Produkt eingeben und prüfen, ob Kryvio nicht automatisch Fake-Werte loggt.
7. `/premium` öffnen und Ultra aktivieren, neu laden, prüfen, ob Ultra bleibt.

## Deploy

```powershell
cd kryvio-v19-2-trust-hotfix
npm install
npm run build
npx vercel --prod
```

Bei Vercel:

```txt
Link to existing project? n
Project name? kryvio-v19-2-trust-hotfix
Directory? ./
Override settings? n
```

Danach Env setzen:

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

Dann: Redeploy without Build Cache.
