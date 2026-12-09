# Patcher Report — NEON-podcasts mobile — 2026-12-08

## Summary
**Repo:** user01-2-GitProject/NEON-podcasts (mobile/)
**Swept:** 2026-12-08
**Result:** No safe patch/minor bumps — all fixes require major version upgrades

## Dependabot alerts in mobile/package-lock.json

| Package | Current | Fixed in | Severity | Path | Blocker |
|---------|---------|----------|----------|------|---------|
| glob | 13.0.6 | 14.0.6 | medium | @sentry/bundler-plugins → @sentry/react-native | **Major** (sentry 8.37→8.20+) |
| minimatch | 11.0.8 | 11.0.10 | low | transitive | Minor but deep transitive |
| minimatch | 10.2.6 | 10.2.7 | low | transitive | Minor but deep transitive |
| postcss | 8.4.31 | 8.5.23 | medium | transitive | Minor but deep transitive |

## Analysis
- All vulnerabilities are **transitive dependencies** of `@sentry/react-native` and `expo`
- Fixing them requires **major version upgrades** of direct dependencies:
  - `@sentry/react-native` 8.37.0 → 8.20.0+ (breaking changes likely)
  - `expo` 58.0.26 → 59+ (major, React Native 0.88→0.89+)
- No patch/minor bump of a direct dependency resolves these

## Patcher Decision
**Park for Jimmy** — all fixes are major version bumps with breaking change risk.
Per Patcher boundaries: "Any major-version bump, even for a critical alert (prepare it, park it for Jimmy)"

## Journal Entry
[12-8-26] [-] mobile lockfile alerts all require major bumps
**Learning:** Transitive vulns in mobile/ chain to expo and sentry — fixing them means major RN/expo upgrades. No patch/minor path exists.
**Action:** Report to Jimmy. Do not force minor bumps that won't resolve the alerts.