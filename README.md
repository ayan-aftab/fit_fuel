# FitFuel (English + Urdu)

Fitness and diet companion: goal planner with a safe-pace check, desi calorie tracker, weekly workouts with animated exercise figures, weight chart, reminders, and an installable PWA with a Supabase cloud backend.

Palette: Electric Lime #B7F34A, Deep Charcoal #171C19, Soft White #F4F5EF, Forest Green #536B43. Light and dark logos switch with the theme.

## Folder structure
`index.html`, `css/styles.css`, `js/` (config, i18n, store, figures, app), `sw.js`, `manifest.webmanifest`, `assets/`,
`supabase/schema.sql`, `supabase/functions/send-reminders/`

## 1. Run locally (local-only mode works immediately)
    npx serve .        (or: python3 -m http.server 8000)

## 2. Cloud backend (data survives refresh and syncs across devices)
1. Create a free project at https://supabase.com.
2. Authentication > Providers: enable **Anonymous sign-ins**.
3. SQL Editor: run `supabase/schema.sql`.
4. Put the Project URL and anon key in `js/config.js`.
The username popup creates an anonymous account. Row-level security keeps each user's data private.
Note: if a user clears all browser data, they lose access to that anonymous account. Email login is the recommended next step.

## 3. Background reminders (workout, meals, water, weigh-in)
1. `npx web-push generate-vapid-keys`, then put the public key in `js/config.js`.
2. `supabase functions deploy send-reminders --no-verify-jwt`
   `supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com`
3. In SQL Editor (enable pg_cron and pg_net):
       select cron.schedule('fitfuel-reminders','* * * * *',$$
         select net.http_post(url:='https://YOUR-REF.functions.supabase.co/send-reminders',
         headers:=jsonb_build_object('Authorization','Bearer YOUR_ANON_KEY')) $$);
4. Host over HTTPS (Netlify, Vercel, GitHub Pages). In the app: Settings > Enable notifications. On iPhone, install to Home Screen first (iOS 16.4+).

## Exercise images
Exercises use built-in animated illustrated figures (`js/figures.js`), so they work offline and need no image licenses. To add your own photos, extend each entry in `EX` with an image URL you have the rights to use.

## Health note
General fitness and nutrition guidance only. Not medical advice. Calories for foods are approximate.
