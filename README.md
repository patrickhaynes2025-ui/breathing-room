# Breathing Room v0.1

A five minute ritual for people working toward one big goal: settle, then take one real step. It opens on the nebula and its score. First visit: a short tour, the goal, one minute of breathing, the plan, the first step. Every day after: Breathe (3 min), Plan, Do (2 min). The heart check is optional, Dusk is a separate evening wind down, and there is a weekly review. The sample news brief is no longer part of the flow. The guide route (api/guide.js) writes its own prompts from a kind and a few fields, checks the caller and limits overuse.
The visual is the breath nebula (app/js/nebula.js): a ray-marched 3D gas volume with a light at its core. The earlier Liquid Sky version is kept in app/js/sky.js but no longer used.

## Run it

    cd app && python3 -m http.server 8000
    open http://localhost:8000          # add ?demo to fill a week of sample history

Camera heart rate needs HTTPS or localhost, and works best on a phone with a rear flash.

## What is live and what is mocked

| Part | State |
|---|---|
| Goal and plan: one 90-day goal in your own words, and a 3-milestone plan the guide drafts and you edit. Home shows the goal, plan progress and how the ten minutes work. | Live. In the preview Claude drafts the plan through the page's sample capability (viewer's own account); elsewhere a written starting plan appears. |
| Breathe: 3D breath nebula. Inhale gathers the gas to its core light, exhale releases it. Drag to orbit, tap to light the gas. Each finished session adds a cloud coloured by that day's intention. | Live. Needs tuning on a real mid-range phone for frame rate. |
| Breath pacer, 5.5 a minute, adjustable 4.5 to 6.5 | Live. Inhale share 40 percent (a guess, see config.js). |
| Generative score in D (felt piano, bowls, cello harmonics, low strings), HRTF 8D | Live, synthesised in Web Audio. Not yet tuned on reference headphones. |
| Optional binaural layer, "may help some people relax" | Live, off by default. |
| Fingertip camera heart rate and HRV (RMSSD), before and after | Live, skips gracefully. Needs real-phone testing; the algorithm is untested on people. |
| Know: three items and a money move with sources, each with a "For your goal" line | Goal lines written by Claude in the preview, hand-written fallback otherwise. Real sources, hand curated 27 Nov 2026 for four fields. Mocked pipeline: Atlas not connected. |
| Do: three steps on the current milestone (Claude in the preview), "suggest other steps", your own step, intention, follow-up tomorrow | Live, stored on device only. Milestones are marked reached by hand after 3 steps. |
| Weekly review | Live, from on-device memory. |
| Memory screen: see, forget, export, delete everything | Live. |
| Guide voice | Plan, goal lines and steps by Claude in the preview (js/ai.js); greetings are hand-written lines (js/guide.js). Claude prompt drafted in server/guide-prompt.md. |
| Narrator | Captions only. Voice needs ElevenLabs credits. |
| Accounts (optional, email link) | Live, one row per person in `br_state` (server/br_state.sql). |
| Usage counts | Live in the app (js/events.js): anonymous events go to the `br_events` table once server/br_events.sql has been run in Supabase. Read results with `select * from br_summary;`. Tag a tester or channel with a link ending in `?t=name`. |
| Price question | After a third step the done screen asks once whether the person would pay `PRICE_MONTH` (config.js). Set `CHECKOUT_URL` to a payment link to sell. |
| Nightly claim check, weekly self-review | Not built. Table drafted (brief_checks). |
| WAV stems, walkthrough video | Not done. |

## Files

- `app/index.html`, `app/app.css`: all screens
- `app/js/nebula.js`: the breath nebula (3D volume, orbit, tap lights, session clouds)
- `app/js/sky.js`: the earlier Liquid Sky painting, unused
- `app/js/score.js`: generative score
- `app/js/ppg.js`: camera heart rate
- `app/js/store.js`: on-device memory, same shape as the Supabase schema
- `app/js/guide.js`: guide lines and weekly suggestion
- `app/js/config.js`: model id and every tunable in one place
- `app/content/know.json`: today's brief, every claim with its URL
- `server/`: draft guide prompt and database schema

## Go live (Vercel)

This folder is ready to be a repository root:

- `app/` is the static site (Vercel serves it via `vercel.json`, `outputDirectory: app`).
- `api/guide.js` is a serverless route that asks Claude with the server's key, so the guide works outside the Claude preview.
- `vercel.json` also allows the camera for the site itself (`Permissions-Policy: camera=(self)`), which the heart rate check needs. Camera access needs https, which Vercel provides.

Steps:
1. Create an empty GitHub repo (for example `breathing-room`) and push this folder to it.
2. On vercel.com, Add New, Project, import the repo, keep the defaults, Deploy.
3. In the Vercel project, Settings, Environment Variables: add `ANTHROPIC_API_KEY` (and optionally `GUIDE_MODEL`, default `claude-opus-5-5`). Redeploy.
4. Put the live URL in `app/js/config.js` as `APP_URL` so calendar reminders link back to it.

Without the key the site still works: the guide falls back to the written plans and steps.

Camera heart rate: works best on Android Chrome, where the app can switch the flash on. iPhone browsers do not let web pages control the flash, so the app asks you to face a bright lamp or window instead.
