# NEON → Google Cloud: Handoff (as of 2026-11-29 ~02:00 UTC)

Goal: NEON running on Google Cloud for the Google grant call **Mon 2026-11-30**. Deadline to be solid: **Sun 11-29**.

## Where it stands

- **LIVE** on Cloud Run: https://neon-podcasts-1074370921087.us-central1.run.app
  - `/` → 307 → `/login` → 200. App serves. `/api/health` → 401 (protected, expected).
- **PR #122 MERGED** into `main` (merge sha `c298ff7`, 2026-11-29T02:00Z). GCP deploy (Dockerfile, standalone build, deploy/env scripts) is now on main.
- **Google sign-in WORKS** for jimmy@ (OAuth client "NEON web (Cloud Run)", **testing mode**).
- **Cloud Scheduler DONE**: job `neon-dispatch`, `0 8 * * *` UTC, HTTP target, ENABLED — replaces the Vercel cron.

## THE BLOCKER — generation/storage env not on Cloud Run

Cloud Run `neon-podcasts` currently has only these env keys:
`APP_PASSWORD, AUTH_SECRET, AUTH_TRUST_HOST, AUTH_URL, CRON_SECRET, DATABASE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OWNER_EMAILS, OWNER_SIGNUP_SECRET`

**Missing everything needed to actually generate a podcast.** Login works; generation + audio will fail.
NOTE: the secret values are NOT on disk anywhere on the Rig (Vercel marks them sensitive/un-pullable; Vercel CLI not installed). Only `LLM_PROVIDER=openrouter` is known from `~/Projects/neon-podcasts/.env.local`. Everything below must come from Jimmy (clipboard / Vercel dashboard / password store). Fastest path: Jimmy pastes his full working prod env into a gitignored `~/Projects/neon-gcp/.env.prod`, then one `gcloud run services update --env-vars-file` pushes the missing keys.
Must add:

- **LLM:** `LLM_PROVIDER` + the chosen provider's keys — one of
  `ANTHROPIC_API_KEY`/`ANTHROPIC_MODEL`, `OPENAI_API_KEY`, or `OPENROUTER_API_KEY`/`OPENROUTER_MODEL`
- **TTS:** `TTS_PROVIDER` + one of `ELEVENLABS_API_KEY`/`ELEVENLABS_MODEL_ID`/`ELEVENLABS_VOICE_ID` or `OPENAI_TTS_MODEL`/`OPENAI_TTS_VOICE`
  (NOT `LOCAL_TTS_*` — a localhost TTS won't reach from Cloud Run)
- **Storage (R2/S3):** `STORAGE_PROVIDER` + `S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET, S3_ENDPOINT, S3_REGION, S3_PUBLIC_BASE_URL`

### How to load them (Jimmy's pattern — keep steps tiny)
Per convention Jimmy loads secrets himself. Per-key from clipboard:
```
gcloud run services update neon-podcasts --region us-central1 --project neon-podcasts-app \
  --update-env-vars KEY="$(wl-paste -n)"
```
Or push the whole missing set at once from `.env.local` (run from `~/Projects/neon-gcp`):
```
gcloud run services update neon-podcasts --region us-central1 --project neon-podcasts-app \
  --env-vars-file <(grep -E '^(LLM_PROVIDER|TTS_PROVIDER|STORAGE_PROVIDER|ANTHROPIC_|OPENAI_|OPENROUTER_|ELEVENLABS_|S3_)' .env.local | sed 's/^/ /;s/=/: /' | sed '1i\ ' )
```
(verify the YAML the heredoc produces before trusting it; simpler = add keys in small batches with `--update-env-vars`.)

## FIXED + VERIFIED 2026-11-29 02:35Z — multi-host audio works (PR #123)

The bug below is fixed and deployed (Cloud Run rev 00006; env-timeout fix rev 00007). PR #123 (branch `claude/fix-multihost-audio`) open against main, 1 check passing / 1 pending.
- Fix: `lib/claude.ts` prompts for `Name:` labeled dialogue when a show has 2+ hosts; `lib/generate.ts` passes `show.hosts`; `lib/generate-episode-audio.ts` falls back to single-voice chunking if speaker runs are empty.
- Verified on Cloud Run: script now generates as `Butch:`/`Frank:` dialogue; auto-narration run renders **two distinct voices** (audio chunks providers `{edge, openai}`, MBs stored, no crash) and keeps advancing to publish.
- Separate reliability fix: OpenRouter calls were timing out at the 60s default cap → set `OUTBOUND_FETCH_TIMEOUT_MS=180000` on the service (limit in `lib/request-timeout.ts`). **Add it to `gcp.env.yaml`** so it survives `--env-vars-file` redeploys.

## (original finding) VERIFIED 2026-11-29 02:10Z — generation bug found (multi-host audio crash)

Ran a real generation on Cloud Run (show "You Play To Win The Game", run 86bc7d26). Result:
- **LLM/OpenRouter WORKS** — script written (8101 chars), model `anthropic/claude-sonnet-4.5`. Key came via the shared Neon DB (app_settings), no env needed. DB storage default works (no S3 needed).
- **FAILED at audio** with `Cannot read properties of undefined (reading 'content_type')`.

Root cause (deployed `lib/generate-episode-audio.ts:22-27,54` + `lib/tts.ts speakerRuns`):
- Show has 2 hosts (Butch, Frank) → audio path uses `speakerRuns(script, hosts)`, which only matches `Name: text` labeled lines.
- The script-writer emitted **narrative prose** (no `Name:` labels) → `speakerRuns` returns `[]` → `chunks.length===0` → passes the `length !== ` guard → `allChunks[0].content_type` on empty array → crash.
- So: **multi-host shows whose script has no speaker labels crash at audio assembly.** Single-host shows (plain `chunkText` path) are unaffected.

Fix options:
1. **Robustness (small):** in `generate-episode-audio.ts`, if `units.length===0` fall back to `chunkText(script).map(t=>({text:t,voice:null}))` so audio still renders in one voice instead of crashing; and replace the `allChunks[0]` access with an explicit empty-check error.
2. **Real fix:** make multi-host script generation emit `Name:` labeled turns (prompt/format in the script-writer) so `speakerRuns` gets both voices.
Demo shortcut for Monday: generate on a **single-host** show (works today).

## Remaining to prove it for Monday

1. **Load the env above**, then **run one full generation end-to-end** on Cloud Run (create a show → generate → audio lands in R2 → plays). Login alone does NOT exercise this.
2. **OAuth testing mode**: only added testers can sign in. Fine for a jimmy@ demo; publish the consent screen if others need in.
3. Optional: confirm `neon-dispatch` actually hits `/api/cron/dispatch` with the right `CRON_SECRET` header (check job config/logs).

## Facts
- Project `neon-podcasts-app` · region `us-central1` · service `neon-podcasts` · org "jimmy-org" (standalone, can't rename)
- GCP account = jimmy@needlesslyengineeredonlinenetwork.com (Workspace), NOT the gmail login
- `gcloud` is on the Rig via mise (`~/.local/share/mise/installs/gcloud/latest/bin/gcloud`), project already set
- Worktree `~/Projects/neon-gcp`, branch `claude/google-cloud-run` (merged). Repo `~/Work/neon-podcasts`.
- `.env.gcp` (501B) = non-sensitive deployed set; `.env.local` (0600) = full secret source of truth
- Vercel kept as fallback (Neon Postgres + R2 shared)

## Budget note
Both Claude accounts ~85% used, ~3 days to reset. Prefer continuing env/verification work on codex or post-reset; this doc is the pickup point.
