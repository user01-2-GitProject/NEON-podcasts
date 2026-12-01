# NEON — Business Plan: Get the Phone App into the Stores

Written 2026-11-30. For Jimmy. Plain language.

This builds on the master plan at
`~/NeedlesslyEngineeredOnlineNetwork/Research-Development-Department/LAUNCH-PLAN.md` (dated 11-27).
Where this file differs from it, the difference is called out in **"Changed from LAUNCH-PLAN"** boxes.

---

## The big idea in one paragraph

The **phone app is the product.** People download NEON from the Apple App Store and Google Play.
The **website stays**, but it becomes the engine room: it runs the back end (the app talks to it),
hosts the privacy and terms pages, and shows a simple landing page. We do **one thing at a time**
(single track). Fancy extras, like the Producer's Booth, come **after** launch.

> **Changed from LAUNCH-PLAN:** the old plan ran many phases in parallel (fact-check council, Qwen
> fine-tune, live voice, video, web redesign). This plan puts them all **after launch**, except
> what the stores require. Fact-check council (Phase 5) and live voice (Phase 7) are parked.

---

## Where things stand today (inventory)

### 1. The live website
- Runs on Google Cloud Run: `neon-podcasts-1074370921087.us-central1.run.app`. Auto-deploys from `main`.
- Generating an episode works end to end (script + audio). Multi-host shows fixed 11-29 (PR #123).
- **Problem:** the phone app still points at the **old Vercel address** (`neon-podcasts.vercel.app`,
  set in `mobile/app.json` and `mobile/lib/config.ts`). It must be switched to the Cloud Run address,
  or better, a real domain like `app.needlesslyengineeredonlinenetwork.com`.

### 2. Website features vs phone app features

| Feature | Website | Phone app | Notes |
|---|---|---|---|
| Sign in with Google | Works | Built, **not switched on** | Needs iOS + Android Google client IDs (Jimmy, console step) |
| Sign in with Apple | Missing | **Missing** | **Apple requires it** because we offer Google sign-in |
| "Connect app" sign-in via website | Works | Works | Fallback today |
| Browse shows | Works | Works | |
| Home (feature + grid) | Works | Works, being polished | PR #145 (open) |
| Show page + episodes | Works | Works | |
| Audio player, lock screen, background play | Works | Works | |
| Downloads (offline) | n/a | Works | |
| Live rooms (text) | Works | Works (text only) | Live audio = draft PR #136, park it |
| Make a show (wizard) | Works | **Half-done** — the Create tab just opens the website in a browser | Must be built into the app (see Phase 3) |
| Generate an episode | Works | **Missing** in app | |
| Edit show / steering / pronunciations | Works | Missing | Can stay web-only at launch |
| Profile | Basic | Basic (avatar letter + sign out) | Favorites/My shows = PR #141 open |
| Settings | Works | Works | |
| Delete account | Works | **Works** (Settings → Delete account) | Store requirement met |
| Privacy / Terms pages | Works (`/privacy`, `/terms`) | Linked | Need final legal text + real domain |
| Report AI content | Missing | **Missing** | Apple + Google both expect it for AI apps |
| Paying / subscriptions | Missing | **Missing** | Prices not decided (D1–D3) |
| Push notifications | Server endpoint exists | Code exists, inactive | Needs EAS project ID |
| Crash reports (Sentry) | Works | Code exists | Needs the app's Sentry DSN set at build |
| Video shows | Draft | Missing | PR #137, park until after launch |

### 3. Known bugs

| Bug | Status | Launch blocker? |
|---|---|---|
| iPhone "string did not match pattern" / hung runs | **Fixed** (async generation, PRs #114–#119) | No, but re-test on the app |
| Multi-host audio crash | **Fixed** (PR #123, 11-29) | No |
| Script calls time out at 60s | Fixed by setting `OUTBOUND_FETCH_TIMEOUT_MS=180000` on Cloud Run | **Check it's in `gcp.env.yaml`** or it vanishes on next redeploy |
| RSS feed uses wrong address on Cloud Run | Draft PR #143 | Yes for podcast directories, not for app stores |
| App points at old Vercel address | Not fixed | **Yes** |
| Security gaps (per-show ownership checks, link-fetch safety, upload checks) | Listed in LAUNCH-PLAN 11.13, not done | **Yes** — before strangers can generate |

### 4. App-store readiness checklist

| Item | Status |
|---|---|
| App name / bundle ID | `NEON`, `com.needlesslyengineeredonlinenetwork.neon` (iOS + Android) — good |
| Icon, splash, adaptive icon | Present. Issue #138 says use the real circle-N logo — check |
| Version | 0.1.0 — fine for first submit |
| `eas.json` build profiles | Present |
| EAS project ID | **Missing** (`eas init` never run) |
| Submit settings (Apple ID, team ID, Play key) | **All `REPLACE_ME`** |
| Account deletion in app | Done |
| Sign in with Apple | **Missing — required** |
| Privacy policy + terms URLs | Pages exist; point to old address; legal text should be reviewed |
| Report / flag AI content | **Missing** |
| Paid plans | Apple rule 3.1.1: digital subscriptions bought **inside** the app must use Apple/Google in-app purchase. Stripe is fine on the website only. Plan: RevenueCat (handles both stores) |
| Age rating questionnaire | Not done. Likely 12+/Teen (AI-made talk shows, news). Jimmy answers in store consoles |
| Privacy "nutrition label" / Play data-safety form | Not done |
| Sentry | Code ready; set `EXPO_PUBLIC_SENTRY_DSN` |
| Push | Code ready; works after `eas init` |
| Store screenshots, description | Partial (Play feature graphic draft PR #142, issue #140) |
| Google Play testing rule | New personal accounts must run a **closed test with 12+ testers for 14 days** before going public. Start early |
| App must do more than a website (Apple 4.2) | Risk: if "make a show" just opens the browser, Apple may reject. Build creation into the app |

### 5. Open pull requests

| PR | What | Status | Plan |
|---|---|---|---|
| #146 | Clean show covers in mobile app | Open | Merge with Patch 1 work |
| #145 | Mobile home: sticky header, feature art, 1 tall + 2 square grid | Open, mergeable | **Patch 1** (see below) |
| #143 | RSS feed address fix on Cloud Run | Draft | Merge soon (small) |
| #142 | Play Store feature graphic | Draft | Merge in Phase 6 |
| #141 | Favorites + My shows | Open | After launch (or Phase 3 if small) |
| #137 | Outside video podcasts | Open | After launch |
| #136 | Live room audio | Draft | After launch |
| #133, #131 | Radio stream slot (two versions of same thing) | Draft | After launch; close one |
| #121 | Live voice back end | Draft | After launch |
| #120 | Mobile API: profile + show reads (M1) | Draft | **Review and merge in Phase 3** |
| #113 | Old master launch plan doc | Draft | Close; this file replaces the order |
| #112 | Fact-check council | Draft | After launch |
| #111 | Live-podcast agent scripts | Draft | After launch |
| #105 | Login + wizard brand pass (E6) | Draft | Fold into Phase 3 |

### 6. Open issues

| Issue | What | Plan |
|---|---|---|
| #140 | Play feature graphic | Phase 6 |
| #139 | Fact-check team built in | After launch |
| #138 | Use real NEON circle-N logo in app | Phase 6 (before screenshots) |
| #135 | Profiles: favorites + my shows | After launch (PR #141) |
| #134 | Video podcasts | After launch |
| #128 | App build board | Keep as tracker |
| #127 | Radio stream plug-in | After launch |
| #125 | NEON app main build (home UI) | Patch 1 |

### 7. Branches and worktrees (cleanup list — nothing deleted)

- 126 branch names total. **89 were merged** through PRs (safe to delete). 2 closed without merge
  (`claude/a4-circle-n-dark`, `neon/app-home-screen`) — safe to delete. 15 have open PRs (keep).
- Branches with no PR: `claude/fact-check-council`, `feat/community-media`, `feat/show-spec-parser`,
  `expo-main`, `claude/google-cloud-run` (its PR #122 merged). Check before deleting; most look stale.
- Worktree folders (13):

| Folder | Branch | Safe to remove? |
|---|---|---|
| `~/Projects/neon-podcasts` (main checkout) | detached at old Cloud Run branch | Keep; switch to `main` |
| `~/Projects/neon-artwork` | feat/show-artwork (merged) | Yes |
| `~/Projects/neon-async-generation` | fix/async-generation (merged) | Yes |
| `~/Projects/neon-community-media` | feat/community-media (no PR) | Check first |
| `~/Projects/neon-e2` | claude/e2-home-rails (merged) | Yes |
| `~/Projects/neon-fact-check` | claude/fact-check-council (PR #112 draft) | Keep (post-launch) |
| `~/Projects/neon-gcp` | claude/fix-multihost-audio (merged) | Yes, **after** copying `gcp.env.yaml` / `.env.gcp` somewhere safe |
| `~/Projects/neon-generation-ui` | fix/generation-ui-polling (merged) | Yes |
| `~/Projects/neon-live-voice` | codex/live-voice-backend (PR #121) | Keep (post-launch) |
| `~/Projects/neon-mobile-clean-cover-art` | PR #146 | Keep |
| `~/Projects/neon-mobile-m1` | PR #120 | Keep |
| `.claude/worktrees/neon-home-ui` | PR #145 | Keep |
| `~/Projects/neon-wire-auto-audio` | fix/wire-auto-audio (merged) | Yes |
| Codex folder `.../neon-podcasts-main` | feat/spotify-style-shows (merged) | Yes |

---

## What Jimmy must provide (money, accounts, decisions)

| What | Cost | Why | When |
|---|---|---|---|
| Michigan LLC | ~$50 | Store accounts in the company name; protects you | Week 1 (optional but recommended before Apple org account) |
| D-U-N-S number | Free | Apple needs it for a company account. Takes 1–2 weeks | Week 1 — start now |
| Apple Developer Program | $99/year | Required to ship on iPhone | Week 1 (as company after D-U-N-S, or as yourself today) |
| Google Play Console | $25 once | Required to ship on Android | Week 1 |
| Expo account (EAS) | Free tier OK; ~$19/mo if builds queue too slow | Builds the app in the cloud | Week 1 |
| RevenueCat | Free until $2.5k/mo revenue | Handles in-app subscriptions on both stores | Phase 5 |
| Stripe (website payments, optional) | Fees only | Only if selling on the website too | Phase 5 or later |
| Domain for app + legal pages | Already own `needlesslyengineeredonlinenetwork.com` | Store listings need stable privacy/terms URLs | Week 1 (DNS step) |
| 12+ Android testers for 14 days | Free (friends, Matt, John, Kevin) | Google rule for new personal accounts | Start of Phase 6 |
| Pricing decisions D1–D3 with Matt | — | Price, free tier, show cap. Blocks payments | **Before Phase 5** |
| Matt's $500: stake, loan, or gift? | — | Goes in the LLC operating agreement | Before LLC filing |
| Ongoing: OpenRouter, OpenAI TTS, Google Cloud | Usage-based (Google grant credits help) | Running costs | Ongoing |

Apple and Google take **15%** of subscriptions (small-business rate, under $1M/yr). Plan prices with that in mind.

---

## The plan — one track, in order

Legend: **JIMMY** = needs you (money, login, decision). **AGENT** = an AI agent can do it alone.

### Phase 0 — Start the slow clocks (this week, ~1 hour of Jimmy's time)
1. **JIMMY** — Request a D-U-N-S number (free, dnb.com). Takes 1–2 weeks.
2. **JIMMY** — Pay Google Play Console $25. Pay Apple Developer $99 (as yourself now, or wait for D-U-N-S to enroll as the LLC).
3. **JIMMY** — Create a free Expo account. Then run `eas init` in `mobile/` (an agent gives you the one command).
4. **JIMMY + Matt** — Book one call to decide D1–D3 (price, free tier, show cap). Use the "current thinking" in LAUNCH-PLAN Phase 9A.
5. **AGENT** — Clean up: list merged worktrees/branches above for Jimmy to OK, then remove them.

### Phase 1 — Point the app at the real back end (1–2 days)
6. **JIMMY** — Add a DNS record so `app.needlesslyengineeredonlinenetwork.com` points to Cloud Run (agent gives exact steps).
7. **AGENT** — Change the app's address from old Vercel to the new domain. Make sure `OUTBOUND_FETCH_TIMEOUT_MS` is saved in `gcp.env.yaml`. Merge RSS fix #143.
8. **JIMMY** — Create iOS and Android Google sign-in client IDs in Google Cloud console (agent walks you through).
9. **AGENT** — First test build to Jimmy's iPhone (TestFlight) and an Android phone. **Jimmy installs it and taps around.** This is the first time you will see the real app.

### Phase 2 — Store must-haves (about 1 week)
10. **AGENT** — Add **Sign in with Apple** (app + back end).
11. **AGENT** — Add **"Report this episode"** button on every episode and show, plus a simple review list for Jimmy.
12. **AGENT** — Label AI content: "Made with AI" note on shows/episodes and in terms.
13. **AGENT** — Security fixes from LAUNCH-PLAN 11.13 (ownership checks on every show/episode route, safe link fetching, upload checks).
14. **AGENT** — Turn on Sentry for the app and push notifications.
15. **JIMMY** — Read the privacy and terms pages once. Ideally John (lawyer) glances at them.

### Phase 3 — Make the app a real product (1–2 weeks)
16. **AGENT** — Merge mobile API PR #120 (M1).
17. **AGENT** — Build "Make a show" inside the app (port the web wizard, mobile first, with voice ▶ Listen buttons — rule from neon-voice-sample-rule).
18. **AGENT** — "Generate episode" button in the app, using the async run + progress polling already on the website.
19. **JIMMY** — Make one show and one episode on your phone, start to finish. Matt does the same with a 2-host show.

### Phase 4 — Patch 1: the look (a few days)
20. **AGENT** — Port the PR #145 website work into the app: sticky header (N mark + "EON", profile and settings circles), carousel (All, News, LIVE, Sports, Comedy…), footer, 1 tall + 2 square grid, clean art with no lettering (PR #146), real circle-N logo (issue #138).
21. **JIMMY** — Thumbs up on your phone.

> **Changed from LAUNCH-PLAN:** the user asked that the PR #145 header/carousel/footer be "Patch 1".
> It sits here, before payments, because store screenshots are taken from it. If you want it strictly
> after launch instead, move step 20 to "After launch" and take screenshots from the current look.

### Phase 5 — Getting paid (1–2 weeks, needs D1–D3 decided)
22. **JIMMY** — Create RevenueCat account; set up the subscription products in App Store Connect and Play Console (agent gives a click list).
23. **AGENT** — Subscription table, limits per plan, paywall screen, restore purchases, webhooks (LAUNCH-PLAN 9B1–9B7). In-app purchase only inside the app. **No "pay on our website" links inside the iOS app.**
24. **JIMMY** — Set daily cost caps (LAUNCH-PLAN 11.3) so a bug can't run up a bill.
25. **AGENT** — Move audio storage to R2/S3 (LAUNCH-PLAN 11.1).

### Phase 6 — Store listing and testing (2+ weeks, mostly waiting)
26. **AGENT** — Screenshots, description, keywords, Play feature graphic (#142, #140), privacy labels and Play data-safety drafts.
27. **JIMMY** — Fill the age-rating questionnaires and paste the privacy answers in both consoles.
28. **JIMMY** — Invite 12+ Android testers (Play closed test, 14 days) and TestFlight testers.
29. **AGENT** — Fix what testers report. Quick load test.

### Phase 7 — Submit
30. **JIMMY** — Press Submit in App Store Connect and Play Console. Give Apple a demo login in the review notes (agent prepares it).
31. **AGENT** — Answer any rejection notes with fixes. **JIMMY** resubmits.
32. **JIMMY** — Launch. Tell Matt, John, Kevin. Submit RSS feeds to Apple Podcasts + Spotify (LAUNCH-PLAN 11.5).

Rough total: **5–7 weeks**, mostly set by D-U-N-S, Google's 14-day test, and Apple review.

---

## After launch (in this order)

1. **First update: the Producer's Booth** — the "needlessly engineered" showpiece. A screen that shows the
   AI staff (writer, researcher, fact-checker, voice actors) working on your episode live while it generates.
   It reuses the run-progress data from step 18.
2. Favorites + My shows (PR #141).
3. Fact-check council (PR #112, issue #139).
4. Live rooms with voice (PRs #121, #136).
5. Video and outside video podcasts (PR #137, issue #134).
6. Radio stream slot (PRs #131/#133, issue #127).
7. Qwen fine-tune, Rig narration worker.

---

## Top 5 blockers right now

1. **No store accounts yet** (Apple $99, Google $25, D-U-N-S) — only Jimmy can do this.
2. **Prices not decided** (D1–D3 with Matt) — blocks payments, and paid apps need in-app purchase.
3. **No Sign in with Apple** — Apple rejects apps with Google sign-in but no Apple sign-in.
4. **App can't make shows or episodes itself** — opens the website instead; risk of Apple "just a website" rejection.
5. **App points at the old Vercel address**, and EAS was never set up (`eas init`, submit settings all `REPLACE_ME`).

Also required: report-AI-content button, security ownership checks.
