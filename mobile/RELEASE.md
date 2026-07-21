# Kryvio Native Beta

The mobile client is bundled from `mobile/dist`; `capacitor.config.ts` intentionally has no remote `server.url`.

## Local build

1. Create `mobile/.env` from `.env.example`.
2. Run `npm ci` and `npm run sync` inside `mobile`.
3. Open Android with `npm run android` or iOS on macOS with `npm run ios`.

Android requires JDK 21 and Android SDK 36. iOS requires current Xcode, the `com.kryvio.app` App ID, and the HealthKit capability.

## GitHub beta secrets

- `NATIVE_SUPABASE_URL`
- `NATIVE_SUPABASE_PUBLISHABLE_KEY`
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
- `PLAY_SERVICE_ACCOUNT_JSON`
- `APPLE_TEAM_ID`
- `APP_STORE_CONNECT_KEY_ID`
- `APP_STORE_CONNECT_ISSUER_ID`
- `APP_STORE_CONNECT_PRIVATE_KEY`

Set repository variable `KRYVIO_API_URL` to the production HTTPS origin. Trigger `Native beta` manually after configuring Google Play's Health Apps declaration and the App Store privacy disclosures.
