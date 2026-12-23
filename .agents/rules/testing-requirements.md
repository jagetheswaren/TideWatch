# Testing Requirements — TideWatch

## Rule
A feature is complete only when: code compiles, the feature runs, actual interaction works, tests pass, failure states handled, and integration verified. No fake backend integrations; no simulated connection success.

## Test suites
- Unit: Vitest (`apps/web-game`) for InputManager, world store, AI director rules.
- Integration: Socket.IO session create/join + input broadcast.
- Browser: Playwright — load game, move with keyboard, toggle God Mode, verify ocean/sky respond.
- Webcam: deny camera permission -> game still playable.
- Mobile: open /controller, pair via token, send input, host receives it.
- Hardware: ESP32 disconnected -> game runs; connected -> SOS triggers rescue alert.

## Commands
- `npm run typecheck` — TS strict
- `npm run lint` — ESLint
- `npm test` — Vitest
- `npm run build` — Vite production build + backend tsc

## Acceptance criteria per phase
See `docs/RESEARCH_REPORT.md` "Phase-by-phase acceptance criteria" (Phases 0–14).
