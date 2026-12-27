# Hosted version (Vercel + Supabase)

A private website for one person. Supabase handles sign-in and stores progress and notes. Vercel serves the app, and `middleware.ts` checks the sign-in before every file, so audio, slides and PDFs are private too.

**Keep the GitHub repository private.** It holds the Arabic lessons and narration in a voice licensed for non-commercial use only.

## Supabase

1. Create a project (the free plan is enough).
2. SQL Editor: paste all of `supabase/setup.sql` and run it. Running it twice is harmless.
3. Authentication → Users → Add user: the owner's email, a strong password, and auto-confirm on. After this first account the database refuses any other.
4. Settings → JWT Keys: the current signing key must be asymmetric (ES256). This is the default for new projects. If it says "Legacy HS256", migrate to signing keys there, or the site will answer "could not verify this sign-in".
5. Note the project URL (`https://….supabase.co`) and the **publishable** key (`sb_publishable_…`). Never use the secret or service_role key.

## Vercel

1. Add New → Project → import the private repository. It must belong to a personal GitHub account: the free plan cannot connect organization repositories. The settings come from `vercel.json`.
2. Before the first deploy, add these environment variables for Production and Preview:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | the project URL, no trailing slash |
| `VITE_SUPABASE_KEY` | the publishable key |
| `OWNER_EMAIL` | the email of the Supabase user |

3. Deploy. After changing a variable, redeploy: the `VITE_` ones are built into the pages.

Deploy through GitHub, not the Vercel CLI: the free plan limits CLI uploads to 100 MB of source, and the audio alone is about 180 MB. The documentation states that limit only for the CLI. If a GitHub deployment is ever refused for size, move `public/lessons/` to a private Supabase Storage bucket (1 GB on the free plan) and have `src/lib/videos.ts` use signed URLs.

## Check it

- A private window on the site's address shows the sign-in page, and `/lessons/ar/v01.ogg` answers 401.
- After sign-in, open a module, switch to عربي and play a video.
- Settings → Account and sync says "Synced". Sign in on a second device and the progress is there.

## Good to know

- **Progress from the Android app:** in the app, Settings → Export backup; on the site, Settings → Import backup. Importing adds to what is there. The Android app itself does not sync.
- **What syncs:** progress, notes, highlights, quiz and exam results, certificates, flashcards, lab work and most settings. The Gemini key, theme, text size and Library files stay on each device.
- **Two devices offline at once:** both sets of changes are kept. If the same note was edited on both, the result holds both texts.
- **Free Supabase projects pause after a week without use.** The site then cannot sign anyone in. Open the Supabase dashboard and press Restore; the data is kept.
- **Phone or tablet:** open the site in the browser and choose Add to Home Screen. The audio is Ogg Opus, so iPhone and iPad need iOS 18.4 or later.
- **News** comes from the daily feed that the older public repository `abdhkamal92/ai-mastery-hub` publishes on GitHub Pages. If that is switched off, the site shows the copy in `public/news.json`.
