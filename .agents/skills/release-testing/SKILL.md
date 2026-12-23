# Release Testing Skill

Purpose: Sign off the release candidate.

Procedures:
1. `npm run typecheck`, `npm run lint`, `npm test` — all pass.
2. `npm run build` — production build succeeds; `npm run preview` loads.
3. Open http://localhost:5173; verify: keyboard movement, God Mode toggle, ocean/sky respond, HUD shows score/time/mission.
4. Open http://localhost:5000/controller; pair via token; send mobile input; host receives.
5. Verify ports preserved: frontend 5173, backend 5000, WebSocket ws://localhost:5000.
6. Verify no secrets committed (.env not in git; GEMINI_API_KEY absent).
7. Tag release (e.g. v0.1.0) and create release notes.

Output: Production-ready release candidate.
