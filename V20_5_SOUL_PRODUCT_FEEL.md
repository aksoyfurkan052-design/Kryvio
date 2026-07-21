# Kryvio V20.5, Soul, Product Feel & Daily Use Redesign

## Product rule
Kryvio does not remove features just to look cleaner. Every removed text block is replaced by a better flow, action, or empty state.

Core product idea:

Trainiere wie ein Athlet. Entscheide wie ein Coach.

## UX audit, highest impact problems fixed

1. Too many explanatory texts. Replaced with status, action, and progress.
2. Dashboard felt like a data grid. Rebuilt around today, recovery, next action, and daily progress.
3. Training felt like a form. Rebuilt as workout mode with set tracking, rest timer, history, progression, heatmap, and muscle analysis.
4. Scanner felt like a route. Rebuilt as fullscreen overlay in the app shell.
5. Nutrition felt like a macro dashboard. Simplified around calories open, macros, meal slots, and clear actions.
6. Coach felt like a chatbot. Rebuilt as daily analysis first, chat second.
7. Device sync looked fake when not connected. It now separates prepared/demo state from connected state.
8. Community looked like empty social media. Reduced to relevant PR, streak, and steps updates.
9. Premium was too much like a price table. Rebuilt around Ultra value, features, pricing, and FAQ.
10. Empty states were dead. Replaced with clear actions.
11. Sidebar felt technical. Restructured into Hauptseiten, Tools, Konto, Creator.
12. Mobile had too many pages competing. More sheet and scanner overlay keep flows focused.
13. Dopamine moments were too broad. They now trigger on real actions only.
14. Recovery was shown as data, not decision. It now gives a training decision.
15. AI texts were too long. Coach output is shorter and action-based.
16. Food logging lacked a clear first action. Meal slots now guide the flow.
17. Workout completion lacked product moment. It now shows XP, streak, volume, sets, and PR context.
18. Device sync needs trust. Unsupported integrations are marked as prepared or demo.
19. Navigation was too flat. It now reflects actual user intent.
20. Too much static UI. The app now creates moments around logging, scanning, workout, and analysis.

## Main changes

- Dashboard, nutrition, training, scanner, coach, device sync, community, profile, premium and navigation were simplified.
- Existing functions stay in the product.
- Unhelpful copy was removed.
- Better flows were added where copy was removed.
- Google users still go through onboarding when no plan exists.
- New users do not get fake filled data.

## Deploy

Use a new Vercel project first.

```powershell
cd kryvio-v20-5-product-feel
npm install
npm run build
npx vercel --prod
```

Vercel answers:

```txt
Link to existing project? n
Project name? kryvio-v20-5-product-feel
Directory? ./
Override settings? n
```

Environment variables:

```txt
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
OPENAI_API_KEY optional
OPENAI_MODEL optional
```

Then redeploy without build cache.
