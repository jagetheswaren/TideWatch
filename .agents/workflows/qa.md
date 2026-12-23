# QA workflow

Goal: Verify the full integrated experience.

Steps:
1. Run `npm run typecheck` and `npm run lint` — must pass.
2. Run `npm test` — unit + integration tests pass.
3. Build: `npm run build` — production build succeeds.
4. Start dev servers; open http://localhost:5173.
5. Test cases:
   - Start game without ESP32 -> runs normally.
   - Start game without mobile -> keyboard works.
   - Deny camera permission -> game remains playable.
   - Webcam loses tracking -> input returns to neutral.
   - Mobile disconnects -> game continues.
   - Gemini unavailable -> local gameplay continues.
   - Invalid God Mode command -> world state rejects it.
   - Game reloads -> saved progress restored.
   - Multiplayer connection drops -> reconnection handled.
6. Verify preserved ports: 5173 frontend, 5000 backend.
7. Performance: 60 FPS target desktop, 30 FPS fallback low-end.

Output: Verified integrated build.
