# Project Architecture — TideWatch: God Simulation — Rescue Squad

## Rule
Every module must own a single responsibility and communicate through declared interfaces in `packages/shared-types`. No module may directly reach into another module's private state.

## Stack (locked)
- Rendering: Three.js + React Three Fiber v9 (stable, NOT v10 alpha)
- Physics: Rapier + @react-three/rapier
- Frontend: React 18 + TypeScript, Vite
- State: Zustand
- Backend: Node.js + Express + Socket.IO
- Camera AI: MediaPipe (optional, graceful fallback)
- Generative AI: Gemini (optional, non-blocking)
- Hardware: ESP32 via HardwareAdapter (optional)

## Layering
1. Presentation Layer — React UI (HUD, God Dashboard, menus)
2. Game Engine — simulation, entities, physics, world state (independent of React)
3. Input Layer — unified GameInput stream (keyboard/webcam/mobile/hardware)
4. AI Layer — local deterministic rules first, Gemini second
5. Network Layer — Socket.IO sessions + multiplayer
6. Optional Hardware Layer — HardwareAdapter with software fallback

## Ports (preserved)
- Frontend (Vite): 5173
- Backend (Socket.IO): 5000
- WebSocket: ws://localhost:5000
- DSH GUI port 52758 is never used by this project.

## Acceptance criteria
- Game runs and is playable with keyboard only (no server, no camera, no hardware).
- God Mode changes the single authoritative WorldState.
- Every input source produces the same GameInput shape.
- Typecheck passes: `npm run typecheck`.
