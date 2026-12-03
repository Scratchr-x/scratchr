# Verification record

Local implementation verification, 2026-10-13. No real-wallet testnet or mainnet deployment was performed.

## Automated checks

- TypeScript typecheck passes.
- Next.js production build passes; home, not-found and icon routes prerender successfully.
- Four model tests pass: integer ETH calculations/rounding, input rejection, finite sample economics and 4,000 seeded card layouts (one triple on winners, none on losses).
- Local EVM integration passes: owner-only creation, invalid supply/funding rejection, testnet player authorization, one pending draw, authenticated oracle callback, exact prize quotas, NFT ownership transfer, reveal requirement, double/duplicate claim protection, atomic batch claims, per-series underfunding rejection/top-up, archive/cancel restrictions, fee reserve locks, archive excess recovery and two-step owner transfer.
- Explorer standard JSON input recompiles to the identical deployment bytecode.

## Browser flows

Using a real Chromium browser against the local Next.js app:

- Demo purchase opens a real canvas scratch card.
- Continuous pointer strokes erase foil pixels, progress reaches 100%, all eight values reveal and a winning triple is highlighted.
- A winning card can be claimed once in demo mode.
- Admin studio creates a small finite demo series; both cards reveal, batch claim succeeds, and sold-out inventory moves to the archive.
- Light/dark themes and reduced-motion mode render. The reduced-motion diagnostic warning from Motion is expected, not an application error.
- No horizontal overflow at 320, 390, 768, 1024 and 1440 pixels in tested screens. Mobile purchase CTA fits the first 390×844 viewport.
- Final browser console has zero application errors.

Screenshots: previews/desktop.png, previews/mobile-dark.png and previews/scratch-result.png.

## Boundaries

The EVM integration uses MockRouter and temporary local test accounts, not a real drand proof. Browser transactions are demo state, not a signed live wallet. The external oracle/relayer deployment, authenticated live fulfillment, live wallet network switching, public RPC limits, closed-test invites and real ETH claims still need the operator tutorial's testnet run. No independent smart-contract or cryptographic security audit is implied by these checks.

## Lighthouse

Production preview, mobile throttling, one final local run: Performance 79, Accessibility 100, Best Practices 96, SEO 100. LCP 2.9 s, CLS 0.001, Total Blocking Time 280 ms. An earlier production run scored Performance 88; local CPU/throttling results vary. The strict 2.5 s LCP target was not met in these runs. Small decorative card-preview text also receives a legibility advisory. Do not treat this as a measured real-device 60 fps, field INP or production Core Web Vitals certification. Profile the deployed app before the public launch.

## Scratch interaction refinement

Browser checks after the foil update: dark defaults even when the OS prefers light; an explicit light selection is remembered. Pointer scratching produces falling pearl flakes, reduced motion suppresses them, card amounts have user-select:none and subtle 1px borders. An erased 79% canvas remains incomplete; 80% completes. Auto scratch remains visible and disabled after manual or automatic completion. TypeScript check passes. No contract changes in this refinement.

## Deck selector and win odds

Styled Radix Select dropdown verified on desktop and 390px mobile: deck selection updates both header and buy-button colors, ArrowDown/Enter selects options, Escape closes and restores trigger focus, and the portal stays inside the mobile viewport. Demo purchase updates current odds (observed 42.75% to 42.607%). Model tests cover remaining inventory, zero remaining winners, sold-out/archived decks and unknown remaining-count data. TypeScript, all six model tests and the production build pass. No contract changes.

## 2026-10-23 — NFT media changes

Per-token metadata templates, composed SVG previews, standalone HTML scratch players, demo preview links and deep links were implemented after the earlier verification records. Contract and renderer test cases were added but not run. No build, compile, typecheck, browser check or other validation was run, per the user preference. Earlier passing results do not validate this implementation.
