# Codex Art & Brand Brief — NEON Mobile App

## Goal
Match the mobile app's art, backgrounds, and brand visuals to the website (needlesslyengineeredonlinenetwork.com).

## Key Files

### Brand Assets (MobileApp/assets/brand/)
- `NEONspelledout.png` — wordmark used on home screen
- `neon-logo-orbit-still.png` — static orbit logo
- `neon-logo-orbit-360-clean.gif` — animated orbit logo
- `neon-letter-n.png` — letter N logo
- `n-removebg-preview.png` — N with transparent bg
- `ALneonicon.jpg` — alternate icon

### App Assets (MobileApp/assets/)
- `neon-official.gif` — official show badge animation
- `icon.png` — app icon
- `adaptive-icon.png` — Android adaptive icon
- `splash.png` — splash screen

### Theme Colors (MobileApp/lib/theme.ts)
- Light: bg=#F9F2E2, card=#FFFBF2, text=#183341, accent=#3D5A7E
- Dark: bg=#183341, card=#1E3D4D, text=#F9F2E2, accent=#D9C79A
- Shared: hairline=#C6A96C (gold), live=#E53935 (red)

### Website Reference (Website/app/globals.css)
- CSS custom properties define all brand tokens
- Key tokens: --bg, --card, --text, --accent, --hairline (gold), --live (red)
- Additional: --panel-2, --gold-ink, --show-title-color, --accent-soft, --tint series

### Screens That Use Cover Art
- Home (`app/(tabs)/index.tsx`) — show covers in grid, hero, thumbs, episode rows
- Show detail (`app/show/[token].tsx`) — show cover image at top
- Downloads (`app/(tabs)/downloads.tsx`) — episode artwork in cards

### Cover Generation
- Covers come from the server via `absoluteUrl(url)` from `lib/api.ts`
- The app doesn't generate covers locally

## Rules
- Don't change component layout or logic (another thread handles UI)
- Don't change theme.ts color values (they match the website)
- Focus on: splash screen, app icon, any background images/gradients, brand asset quality
