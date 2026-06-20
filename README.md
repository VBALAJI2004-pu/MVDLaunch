# MVD 2026 — Moto Vibe Day Reveal Experience

Premium cinematic reveal page for **MVD 2026**, built for BUC India.

## Tech Stack

- React + Vite
- Tailwind CSS v4
- Framer Motion
- HTML5 Audio + Web Audio synthesis fallbacks

## Getting Started

```bash
npm install
npm run dev
```

## Experience Flow

1. **Landing** — MVD 2026 + REVEAL button (cinematic boom on click)
2. **Premium Countdown** — 10 → 1 with chrome typography, sparks, smoke, impacts
3. **Door Reveal** — BUC | INDIA doors start **closed**, open **outward** with golden center light
4. **Logo Reveal** — Official MVD 2026 logo from center light
5. **Caption** — "Moto Vibe Day 2026" with shine sweep + pulse

## Components

- `LandingReveal.jsx`
- `PremiumCountdown.jsx`
- `CountdownSparks.jsx`
- `SmokeLayer.jsx`
- `DoorReveal.jsx`
- `MvdLogoReveal.jsx`

## Audio

Drop premium `.mp3` files in `/public/assets/audio/` (see README there).  
Built-in synthesized fallbacks play automatically if files are missing.  
Audio unlocks on REVEAL click for mobile compatibility.

## Assets

- `/public/assets/mvd-logo.png` — Official MVD 2026 logo (used as-is)
