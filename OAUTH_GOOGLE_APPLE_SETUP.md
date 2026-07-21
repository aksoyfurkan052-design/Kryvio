# Kryvio V18, Google und Apple Login Setup

Diese App hat die Buttons schon drin. Damit sie echt funktionieren, musst du die Provider in Supabase aktivieren.

## 1. Supabase Redirect URLs

Supabase öffnen:

Authentication > URL Configuration

Setze:

```txt
Site URL = https://deine-v18-domain.vercel.app
```

Redirect URLs hinzufügen:

```txt
https://deine-v18-domain.vercel.app/**
https://deine-v18-domain.vercel.app/auth/callback
http://localhost:3000/**
http://localhost:3000/auth/callback
```

## 2. Google Login aktivieren

Supabase:

Authentication > Providers > Google

Dort steht eine Callback URL. Sie sieht so aus:

```txt
https://dein-supabase-projekt.supabase.co/auth/v1/callback
```

Google Cloud Console öffnen:

1. APIs & Services > Credentials
2. OAuth Client ID erstellen
3. Application type: Web application
4. Authorized redirect URI = Supabase Callback URL einfügen
5. Client ID und Client Secret kopieren
6. In Supabase Google Provider einfügen
7. Enable Google aktivieren

Danach Vercel neu deployen ist nicht nötig, solange nur Supabase Provider Settings geändert wurden.

## 3. Apple Login aktivieren

Apple Developer Account wird benötigt.

Apple Developer:

1. Identifier/App ID mit Sign in with Apple Capability aktivieren
2. Services ID für Web Login erstellen
3. Website Domain eintragen
4. Return URL eintragen:

```txt
https://dein-supabase-projekt.supabase.co/auth/v1/callback
```

5. Key für Sign in with Apple erstellen
6. Team ID, Key ID, Services ID und Private Key in Supabase Apple Provider eintragen
7. Enable Apple aktivieren

## 4. Wichtig

Email + Passwort muss zuerst funktionieren. Danach Google. Danach Apple.

Wenn Google oder Apple einen Fehler zeigt, prüfe:

- Supabase Provider ist enabled
- Callback URL stimmt exakt
- Site URL stimmt
- Redirect URLs enthalten deine Vercel Domain
- Du nutzt die neue V18 Domain, nicht einen alten Preview-Link
