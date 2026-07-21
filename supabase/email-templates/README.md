# Kryvio Auth Mail Templates

Apply these templates only after the V28 auth routes are live in production.

- Confirmation subject: `Confirm your Kryvio email / E-Mail bestätigen`
- Recovery subject: `Reset your Kryvio password / Passwort zurücksetzen`
- Confirmation body: `confirmation.html`
- Recovery body: `recovery.html`

Both templates use `token_hash` and send the user to `/auth/confirm`. The token is consumed only after the user presses the visible confirmation button.
