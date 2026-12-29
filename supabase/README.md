# Bulker on Supabase

The app keeps working on the phone exactly as it does today. This folder adds the
server copy of the same data, so an uninstall, a new phone, or the coming APK
re-sign stops being a data loss.

## What is in here

- `migrations/0001_init.sql` — the phase-1 schema (15 tables, RLS on every one),
  plus `app_state`, a per-user key/value mirror for the small keys the app already
  writes to the device.

## The project

- Name: `bulker` · ref `prtrgsgqmkhgzarabcne` · org Cozmox (Free plan, no card)
- Region: `eu-west-1` (Ireland) - the "Europe" general region resolved to Ireland,
  not Frankfurt.
- URL: `https://prtrgsgqmkhgzarabcne.supabase.co`
- Anon (publishable) key: in `mobile/sync/supabase.ts`, public by design.
- Applied 2026-12-29: 16 tables, all 16 with RLS, 16 policies, 3 builtin plans and
  their 7 days seeded, `exercises` empty (catalogue not imported yet).
- Anonymous sign-ins are enabled in Auth -> Sign In / Providers.

## Apply it

1. Supabase dashboard → SQL editor → paste the whole of `migrations/0001_init.sql`
   → Run. It is written to be re-runnable (`if not exists`, `on conflict do nothing`,
   `drop policy if exists` before each create).
2. Settings → API → copy the **Project URL** and the **anon public key**.
3. Put them in `mobile/app.json` under `expo.extra`, or export them before a build:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```

   Without both values the sync layer does nothing and the app behaves exactly as
   before — no crash, no error screen.

## How identity works, and why there is no password

- First launch signs in **anonymously**: Supabase issues a real user id and a JWT,
  and every row is owned by that id.
- The session is kept on the device (`bulker.session.v1`), so restarts stay signed in.
- An anonymous session does **not** survive an uninstall or a new phone. That is the
  one gap, and the fix is the email step in حسابي: enter an email, receive a code,
  and the same user (with all its rows) becomes permanent. No password is ever set
  or stored, and the same email + code brings the data back on a new phone.
- Until that email is added, the data is safe against everything except losing the
  device's session.

## Security model

- RLS is on for every table. The client only ever has the anon key, and the policies
  are `auth.uid() = user_id` (or `= id` for `profiles`), so a request with the anon
  key and no session returns nothing, and one user's JWT cannot read another's rows.
- Catalogue tables (`plans`, `plan_days`, `plan_exercises`, `exercises`) are
  read-only for clients; writes need the service role, which is never in the app.
- Progress photos go to the private `progress-photos` bucket, whose policy is
  `owner = auth.uid()`; links are signed and temporary.
- The anon key is public. It is in the APK by design; the rows are protected by the
  policies above, not by hiding the key.

## What is synced

Every `bulker.*` key the app writes: profile, plan and plan choice, the day's meals,
the day's water and the water presets, the logged sets and exercise log, weight
history, reminder switches, language, and the last Health Connect reading. Each keeps
its exact JSON, so a restore puts back what was there.

## One behaviour worth knowing

If a stored session cannot be refreshed (revoked, or the project was paused for a
long time), the app does not quietly sign in as a new anonymous user: it stops,
reports `failed`, and keeps the local data untouched until the next launch. Silently
minting a second identity would leave the real rows on the server and point the phone
at an empty account.

## What is not

- Health Connect readings themselves are not uploaded as a history; only the last
  reading the app cached is mirrored with the rest.
- Progress photos are not uploaded by this pass (the table and the bucket exist).
- The normalised tables (`meal_logs`, `water_logs`, `set_logs`, `weight_logs`) are
  created but not written yet: the app still keeps those as day-keyed local JSON and
  mirrors them through `app_state`. Moving them onto the real tables is the next step.
