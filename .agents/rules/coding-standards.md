# Coding Standards — TideWatch

## TypeScript
- Strict mode on. No `any` without a `// eslint-disable` justification.
- Shared types live only in `packages/shared-types/src/index.ts`.
- Import shared types from `@tidewatch/shared-types`; do not duplicate interfaces.

## React / R3F
- Keep the simulation loop independent of React render cycles.
- Use `useFrame` for per-frame animation; avoid state updates inside the game loop (use refs/mutable store instead).
- Components must be pure; side effects in `useEffect`.

## Input
- All providers emit `GameInput { source, action, value, timestamp }`.
- Canonical actions live in `controls/InputManager.ts` (`DEFAULT_ACTION_MAP`).
- Never write separate movement logic per device.

## Hardware
- `HardwareAdapter` interface is mandatory; `SoftwareAdapter` is the default.
- `ESP32Adapter` is opt-in and must never be a hard dependency.

## Error handling
- Camera/mic permission denial -> fallback, log warning, keep game playable.
- Socket disconnect -> reconnect logic + "keyboard still works" message.
- Gemini failure -> local deterministic tip, never block the loop.

## Commits
- One feature per branch. Pull requests require typecheck + lint + tests.
