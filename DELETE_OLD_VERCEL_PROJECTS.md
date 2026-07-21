# Alte Vercel Projekte löschen

## Dashboard Methode

1. Öffne https://vercel.com/dashboard
2. Klicke auf ein altes Projekt.
3. Links auf Settings.
4. Ganz unten zu Danger Zone scrollen.
5. Delete Project klicken.
6. Den Projektnamen zur Bestätigung eingeben.
7. Löschen bestätigen.

Lösche nur alte Testprojekte wie:

- kryvio-v10
- kryvio-v14
- kryvio-v15
- kryvio-v15-1-auth-hotfix

Lösche nicht dein aktuelles funktionierendes Projekt.

## CLI Methode

```powershell
vercel remove projektname
```

Beispiel:

```powershell
vercel remove kryvio-v15-1-auth-hotfix
```

Vercel fragt nach Bestätigung.

## Tipp

Behalte nur ein aktuelles Projekt:

```txt
kryvio-v18-production-core
```
