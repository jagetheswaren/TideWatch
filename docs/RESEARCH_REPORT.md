# Research Report — TideWatch: God Simulation — Rescue Squad

## Engine decision
**Browser-native stack selected** (React + TypeScript + Vite + Three.js / React Three Fiber).

Rationale: webcam pose detection, mobile-browser motion sensors, QR pairing, web multiplayer, and optional hardware all run natively in the browser. A conventional engine (e.g. Godot) would not satisfy the webcam/mobile/web requirements without significant bridging.

## Recommended stack (final)

| Layer | Technology | Responsibility |
|---|---|---|
| 3D rendering | Three.js | 3D world, ocean, lighting, camera |
| React 3D integration | React Three Fiber (v9 stable) + Drei | Reusable 3D components |
| Physics | Rapier + @react-three/rapier | Character/object physics, collisions |
| Frontend | React 19 + TypeScript | Game UI, God dashboard, HUD |
| Build tool | Vite | Dev server and production builds |
| State | Zustand | Game and simulation state |
| Backend | Node.js + Express | Application services |
| Real-time | Socket.IO | Multiplayer, device connections, rooms |
| Database | MongoDB | Profiles and saved progress |
| Camera AI | MediaPipe Pose Landmarker (web) | Webcam pose detection |
| Generative AI | Gemini API | Educational feedback, mission descriptions (optional) |
| Modelling | Blender | Custom 3D models and modifications |
| Animations | Mixamo | Character animation rigs |
| Hardware | ESP32 | Optional physical interaction (adapter pattern) |
| Mobile | Responsive PWA (no install) | QR-paired controller |

## Open-source foundations to reference (not clone blindly)

| Repository | Purpose | Verdict |
|---|---|---|
| pmndrs/react-three-fiber | React 3D rendering | Adopt as core |
| pmndrs/drei | 3D helpers (cameras, controls, loaders) | Adopt |
| pmndrs/react-three-rapier | Physics integration | Adopt |
| instructa/viber3d | Browser 3D game starter (R3F, Vite, Zustand) | Reference architecture |
| threejs-game-template | Full-stack game architecture (physics, multiplayer, leaderboards) | Reference |

Each must be re-checked for licence, maintenance, compatibility, tests, and security before code is copied. See `docs/OPEN_SOURCE_INVENTORY.md` (to be produced by the Research Agent).

## Key architectural decisions
1. Simulation engine independent of React: React renders UI; the game engine owns simulation, entities, physics, world state.
2. God Simulation modifies a structured `WorldState`, not random objects directly.
3. One unified input interface for keyboard, webcam, mobile, hardware.
4. Hardware is optional via `HardwareAdapter` with a software fallback.
5. AI: local deterministic rules first, Gemini second, never blocking the game loop.
6. Ports: frontend 5173, backend 5000, WebSocket `ws://localhost:5000`.

## Next steps
1. Scaffold monorepo (`apps/web-game`, `apps/mobile-controller`, `apps/backend`, `packages/*`).
2. Create `docs/SYSTEM_ARCHITECTURE.md` and `docs/ASSET_CATALOG.md`.
3. Implement Phase 1–4 milestones per the development order.
