# System Architecture — TideWatch: God Simulation — Rescue Squad

## Overview
Browser-native 3D game where the player switches between Rescue Mode (play as lifeguard) and God Mode (control ocean, weather, time, environment). Webcam, mobile, keyboard and optional ESP32 all feed one unified input stream. Hardware is optional.

## Layered architecture
```
Presentation Layer      React UI: HUD, God Dashboard, Controls, Help
Game Engine             Zustand store (WorldState), entities, physics, world loop
Input Layer             Unified GameInput (keyboard/webcam/mobile/hardware)
AI Layer                Local deterministic rules (AIDirector), optional Gemini (non-blocking)
Network Layer           Socket.IO sessions, pairing token, state sync
Optional Hardware Layer HardwareAdapter: SoftwareAdapter (default) / ESP32Adapter
```

## Data flow
1. Input provider (keyboard by default) emits `GameInput`.
2. `InputManager.inputToAction()` maps to a canonical `GameAction`.
3. Game loop applies `actionToDelta()` to the player in the Zustand store.
4. God Dashboard emits `GodCommand`; dispatcher validates and mutates `WorldState`.
5. WorldScene reads `WorldState` each frame (ocean waves, sky color, fog, light).
6. Socket.IO broadcasts inputs/state to mobile & hardware clients; host is authoritative.

## WorldState (single authoritative source)
- `timeOfDay` (0-24) drives sky color + light direction.
- `weather { type, intensity, windSpeed }` drives lighting intensity + wind.
- `ocean { waveHeight, waveFrequency, currentStrength, rippleCurrentZones }` drives wave animation + NPC drift.
- `environment { visibility, temperature }` drives fog range.
- `godMode` toggles Rescue vs God camera/controls.
- `version` increments on every change (optimistic sync).

## Ports (preserved)
- Frontend Vite: 5173
- Backend Socket.IO: 5000
- WebSocket: ws://localhost:5000 (proxied /socket.io)
- DSH GUI 52758 excluded

## Optional systems (never required)
- MediaPipe Pose (webcam) — graceful motion fallback
- Gemini API — educational tips only, local fallback
- ESP32 — SOS/LED/buzzer via HardwareAdapter
- MongoDB — persistence (in-memory sessions today)
