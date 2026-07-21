# Kryvio V18 Auth Hotfix

Diese Version behebt den Hänger beim Login:

- Login redirectet nach erfolgreicher Supabase Auth direkt ins Dashboard.
- Auth Requests haben Timeouts und zeigen Fehler statt endlos zu laden.
- Live-Daten Loader zeigt nach 12 Sekunden klare Hinweise.
- Supabase Tabellenfehler werden mit Tabellennamen angezeigt.
- Google Login Button startet keinen kaputten OAuth Flow mehr, bis Google Provider eingerichtet ist.
- Manifest-Link wurde entfernt, damit die 401 PWA-Manifest Meldung in der Console nicht mehr verwirrt.

Nach Deployment weiterhin nötig:

1. Vercel Env Variables setzen.
2. supabase/schema.sql ausführen.
3. Supabase Email Confirmation für Tests deaktivieren oder Email wirklich bestätigen.
4. Google Login erst später in Supabase aktivieren.
