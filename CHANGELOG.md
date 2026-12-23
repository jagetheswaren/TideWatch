# Changelog

All notable changes to TideWatch: God Simulation — Rescue Squad are documented here.

## [0.1.0] - 2026-12-23
### Added
- Browser-native 3D beach rescue game & God Mode simulator (`React 18`, `Three.js`, `React Three Fiber v8`, `Zustand`, `Vite`).
- Non-overlapping HUD, bottom-left Controls panel with touch pad, Pause overlay, and God Dashboard.
- Real-time procedural ocean waves, sloped beach shore, foam line, lifeguard tower, palm trees, umbrellas, rain particles, day/night/sunset sky cycle, and active rip-current zone rings.
- Working rescue mission loop: reach struggling swimmer or throw a rescue float (`Space`) within 16m, adaptive local AI director, optional non-blocking Gemini safety tips.
- Optional webcam motion detector (`WebcamProvider`) with clean track cleanup on unmount.
- Socket.IO backend (`apps/backend`) with ESM support, pairing tokens, input validation, and mobile web Control Tower (`/controller`) featuring touch controls and `deviceorientation` tilt steering.
- Client-side QR pairing modal (`qrcode`) with honest standalone status on static hosting.
- Optional ESP32 hardware adapter (`packages/hardware-adapter`) with `SoftwareAdapter` fallback and Arduino firmware (`hardware/esp32/TideWatchBeacon.ino`).
- Unit tests (`vitest`), flat ESLint config (`eslint`), GitHub Actions CI (`ci.yml`), and GitHub Pages deployment workflow (`deploy-pages.yml`).
- Repository standards: `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, issue & PR templates.

### Fixed
- Wrapped R3F hooks (`useFrame` / `useThree`) inside `<Canvas>` with a WebGL error boundary.
- Connected `useWorldStore.tick()` to the frame loop so time-of-day, mission timer, and swimmer drift advance.
- Fixed ocean wave displacement axis (`Z` -> world `Y`) and z-fighting between sand and ocean planes.
- Fixed ESM `__dirname` crash and `public/` path resolution in `apps/backend`.
- Fixed blank initial screen (`class="screen active"`), action-name mismatches, and `deviceorientation` tilt handling in `controller.html`.
- Fixed conditional Socket.IO auto-connect so GitHub Pages runs cleanly in standalone mode without console spam.
