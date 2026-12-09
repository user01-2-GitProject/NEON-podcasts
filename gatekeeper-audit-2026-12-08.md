# Gatekeeper Audit — NEON-podcasts — 2026-12-08

## Summary
**Repo:** user01-2-GitProject/NEON-podcasts
**Audited:** 2026-12-08
**Overall:** Drift detected — main unprotected, Actions over-permissive, open security alerts

---

## 1. Branch Protection (main) ❌
**Standard:** Default branch protected, enforced, no force-push
**Actual:** **Not protected** (404 on branch protection API)
**Risk:** Direct pushes, history rewrites, unreviewed merges possible
**Fix:** Enable branch protection: require PR reviews, status checks, no force-push

---

## 2. GitHub Actions Permissions ⚠️
**Standard:** Least privilege — allowed_actions: "local" or select; SHA pinning required
**Actual:**
- `enabled: true`
- `allowed_actions: "all"` (all GitHub Marketplace actions allowed)
- `sha_pinning_required: false`
**Risk:** Supply chain via compromised third-party actions
**Fix:** Restrict to `local` + specific org actions; enable SHA pinning

---

## 3. Workflow Permissions ✅
**Standard:** `default_workflow_permissions: "read"` (least privilege)
**Actual:** `read` — **compliant**
**Risk:** None

---

## 4. Access List ✅
**Collaborators:** Only `user01-2-GitProject` (admin) — **clean**
**Deploy keys:** None — **clean**
**Webhooks:** None — **clean**
**Installed apps:** Not queried (requires org-level token)

---

## 5. Secrets Inventory ✅
**Repo secrets:** 0 — **clean**
**Env secrets:** Not queried

---

## 6. Dependabot Alerts — Open & Reachable
| # | Package | Severity | Fixed in | Path | Status |
|---|---------|----------|----------|------|--------|
| 12 | glob | medium | 14.0.6 | mobile/package-lock.json | **open** |
| 10 | minimatch | low | 11.0.10 | mobile/package-lock.json | **open** |
| 9 | minimatch | low | 10.2.6 | mobile/package-lock.json | **open** |
| 8 | postcss | medium | 8.5.23 | mobile/package-lock.json | **open** |
| 7 | minimatch | low | 11.0.10 | mobile/package-lock.json | **open** |
| 6 | postcss | high | 8.5.19 | mobile/package-lock.json | **open** |
| 5 | postcss | medium | 8.5.18 | mobile/package-lock.json | **open** |
| 4 | postcss | medium | 8.5.23 | package-lock.json | **fixed** (2026-11-24) |
| 3 | postcss | high | 8.5.18 | package-lock.json | **fixed** (2026-11-24) |
| 2 | postcss | high | 8.5.12 | package-lock.json | **fixed** (2026-11-24) |
| 1 | postcss | medium | 8.5.10 | package-lock.json | **fixed** (2026-11-24) |

**Note:** Root `package-lock.json` alerts are fixed. `mobile/package-lock.json` has **5 open alerts** (3 minimatch, 1 glob, 1 postcss) — same packages, separate lockfile.

---

## Decisions for Jimmy

| Item | Recommendation | Requires Jimmy? |
|------|----------------|-----------------|
| Protect main branch | Enable: require 1 review, status checks, no force-push | **Yes** (policy) |
| Restrict Actions | `allowed_actions: "local"` + pin SHA | **Yes** (policy) |
| Enable SHA pinning | `sha_pinning_required: true` | **Yes** (policy) |
| Fix mobile lockfile alerts | Update `mobile/package-lock.json` (Patcher lane) | **No** (routine patch) |

---

## Journal Entry
[12-8-26] [-] NEON-podcasts main unprotected; Actions over-permissive
**Learning:** Main branch has zero protection — any push bypasses review. Actions allows all marketplace actions without SHA pinning. Mobile lockfile has 5 open alerts duplicate of root (already fixed).
**Action:** Report to Jimmy for branch protection and Actions policy. Mobile lockfile alerts go to Patcher queue.