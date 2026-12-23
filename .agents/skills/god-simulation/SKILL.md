# God Simulation Skill

Purpose: Implement God Mode — structured world state that drives ocean, weather, time, lighting, and NPC reactions.

Procedures:
1. WorldState (packages/shared-types): timeOfDay, weather, ocean, environment, time, godMode, version.
2. Zustand store `useWorldStore` with setters that bump `version` on every change (single authoritative state).
3. GodDispatcher validates GodCommand before applying (no out-of-range values).
4. GodDashboard UI: sliders for weather, wind, wave height/frequency/current, time-of-day, visibility, temperature; buttons for Storm / Rip Current / Calm.
5. WorldScene reacts: sky color, fog range, wave height, light direction/intensity all derive from WorldState.
6. NPC AI: struggling swimmers drift with current; swimmers randomly start struggling based on wave intensity.

Commands:
- `npm run typecheck`
- Open http://localhost:5173, press G, move sliders, verify ocean/sky/NPCs respond.

Acceptance criteria:
- God Mode toggle works; every slider updates WorldState and the 3D scene within one frame.
- Invalid commands rejected by WorldState validation.
