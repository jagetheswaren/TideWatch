# TideWatch: God Simulation — Rescue Squad

[![CI](https://github.com/jagetheswaren/TideWatch/actions/workflows/ci.yml/badge.svg)](https://github.com/jagetheswaren/TideWatch/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/jagetheswaren/TideWatch/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/jagetheswaren/TideWatch/actions/workflows/deploy-pages.yml)

**Live Demo (Standalone 3D Web Game):** https://jagetheswaren.github.io/TideWatch/

> *Your body is the controller. Your phone is the control tower. AI is the director. Hardware is optional.*

TideWatch is a browser-native 3D beach rescue game and God Simulation sandbox designed as an educational beach-safety awareness experience (**not** lifeguard certification). Switch seamlessly between **Rescue Mode** (save struggling swimmers from rip currents) and **God Mode** (control weather, ocean waves, wind, time-of-day, visibility, and environmental events).

---

## Features

- **3D Beach & Ocean World** — Animated procedural ocean waves, shore foam, sloped beach (no z-fighting), lifeguard tower, palm trees, umbrellas, rain/storm particles, dynamic sky/lighting (dawn, day, sunset, night), and active rip-current zone markers.
- **Rescue Gameplay** — Move with `WASD`/Arrows (or touch pad on mobile), lock targets (`E`), sound rescue alert (`F`), swim up to swimmers or throw a rescue float (`Space` within 16m), and complete timed missions with restart support.
- **God Simulation Dashboard (`G`)** — Control weather (`clear`, `cloudy`, `rain`, `storm`), wave height/frequency, current strength, wind speed, time of day, cycle speed, visibility, temperature, and trigger Storm / Rip Current events against a single authoritative `WorldState`.
- **Unified Input System** — Keyboard, optional webcam motion detection, mobile web Control Tower (QR pairing + touch + gyroscope tilt), and optional ESP32 beacon all map through `InputManager` into canonical `GameInput` events.
- **Adaptive AI Director** — Deterministic local difficulty balancing runs continuously without blocking the frame loop; optional Gemini API provides post-mission educational safety tips with reviewed local fallbacks.
- **Optional ESP32 Hardware** — `HardwareAdapter` defaults to `SoftwareAdapter`. The full game runs without any external hardware attached.

---

## Architecture

```mermaid
flowchart TB
  subgraph Inputs["Unified Input Layer"]
    KB["Keyboard (WASD / Arrows / Keys)"]
    WC["Webcam Motion (Optional)"]
    MB["Mobile Control Tower (QR + Gyro)"]
    HW["ESP32 Beacon (Optional)"]
  end

  subgraph Web["Web Game (apps/web-game · :5173)"]
    IM["InputManager (Canonical Actions)"]
    ZS["Zustand WorldStore (Authoritative State)"]
    R3F["Three.js / React Three Fiber Scene"]
    AI["AI Director (Local Rules + Optional Gemini)"]
    UI["HUD / Controls / God Dashboard / QR Modal"]
  end

  subgraph Server["Backend (apps/backend · :5000)"]
    EX["Express (/health, /controller)"]
    SIO["Socket.IO (Pairing Tokens & Relay)"]
  end

  KB --> IM
  WC --> IM
  MB --> SIO
  HW --> SIO
  SIO <--> IM
  IM --> ZS
  ZS --> R3F
  ZS --> UI
  AI <--> ZS
  EX --- SIO
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| 3D Rendering | Three.js `0.170`, React Three Fiber `v8`, Drei |
| Frontend | React `18`, TypeScript `5.6`, Vite `5.4`, Zustand `4.5` |
| QR Pairing | `qrcode` (client-side Data URL generation) |
| Backend / Real-Time | Node.js `>=20`, Express `4`, Socket.IO `4.7` |
| Mobile Controller | Responsive zero-install web page (`/controller`) with `DeviceOrientationEvent` |
| AI | Local deterministic director + optional Gemini API |
| Hardware (Optional) | ESP32 Arduino sketch (`hardware/esp32/TideWatchBeacon.ino`) + `HardwareAdapter` |
| Quality & CI | Vitest, ESLint (flat config), TypeScript, GitHub Actions, GitHub Pages |

---

## Hosting Note: GitHub Pages vs Backend

- **GitHub Pages** hosts the static `apps/web-game/dist` frontend in **standalone mode** (3D world, Rescue Mode, God Mode, keyboard, touch controls, optional webcam, local AI director all work immediately).
- **Socket.IO Multiplayer & Mobile Phone Pairing** require running the Node.js backend (`apps/backend`) locally or on a separate Node host (e.g., Render, Railway, Fly.io). Set the repository variable `VITE_SOCKET_URL` to connect the GitHub Pages frontend to a deployed backend.

---

## Quick Start (Local Development)

### Ports (preserved)
| Service | URL |
| --- | --- |
| Web game (Vite) | `http://localhost:5173` |
| Backend / Socket.IO | `http://localhost:5000` |
| Health check | `http://localhost:5000/health` |
| Mobile controller | `http://localhost:5000/controller` |

### Install & Run
```bash
git clone https://github.com/jagetheswaren/TideWatch.git
cd TideWatch
npm install

# Run frontend (:5173) + backend (:5000) together
npm run dev

# Or run separately
npm run dev:web
npm run dev:server
```

### Verify & Build
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

### Pair a Phone Locally
1. Start both servers with `npm run dev`.
2. Open `http://localhost:5173` on your laptop and click **Phone QR**.
3. Open `http://<YOUR-LAN-IP>:5000/controller` on your phone (same Wi-Fi/hotspot) and enter the 6-character token shown (or scan the QR code).

---

## Controls

| Action | Keyboard | Mobile Controller | Webcam (Optional) | Hardware (Optional) |
| --- | --- | --- | --- | --- |
| Move Left / Right | `A` / `D` or `←` / `→` | Tilt / `◀` `▶` | Lean left / right | — |
| Move Forward / Back | `W` / `S` or `↑` / `↓` | `▲ Swim` / tilt | Paddle motion | — |
| Lock Target | `E` | `Lock Target` | Point | LED Ack |
| Rescue Alert (SOS) | `F` | `SOS` button | Both hands raised | Physical SOS button |
| Throw Float | `Space` | `Throw Float` | Throw gesture | — |
| Toggle God Mode | `G` | — | — | — |
| Pause / Resume | `Esc` | — | — | — |

---

## Environment Variables

Copy `.env.example` (never commit real `.env` files):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Backend HTTP + Socket.IO port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |
| `VITE_SOCKET_URL` | `http://localhost:5000` (local only) | Socket.IO backend URL for production builds |
| `VITE_BASE_PATH` | `/` (`/TideWatch/` on Pages) | Vite base path |
| `VITE_WEBCAM_ENABLED` | `false` | Optional default webcam toggle |
| `VITE_GEMINI_API_KEY` | empty | Optional Gemini key for safety tips (prefer backend proxy) |
| `HARDWARE_ENABLED` | `false` | Opt-in ESP32 serial adapter |

---

## Project Structure

```text
TideWatch/
├── .github/
│   ├── workflows/           # ci.yml & deploy-pages.yml
│   ├── ISSUE_TEMPLATE/      # bug & feature templates
│   └── PULL_REQUEST_TEMPLATE.md
├── .agents/                 # Antigravity studio rules, skills, workflows & MCP config
├── apps/
│   ├── web-game/            # Vite + React 18 + Three.js + R3F game (+ Vitest tests)
│   └── backend/             # Express + Socket.IO server + /controller mobile page
├── packages/
│   ├── shared-types/        # Shared GameInput / WorldState / GodCommand types
│   └── hardware-adapter/    # Optional HardwareAdapter (SoftwareAdapter + ESP32Adapter)
├── hardware/
│   └── esp32/               # Arduino firmware (TideWatchBeacon.ino)
├── assets/manifests/        # Asset & CC0 licence tracking
├── tools/                   # Asset pipeline & dev launch scripts
├── docs/                    # Architecture, research, port audit & asset catalog
├── CONTRIBUTING.md
├── SECURITY.md
├── CHANGELOG.md
└── LICENSE
```

---

## Optional Hardware (ESP32)

Flash `hardware/esp32/TideWatchBeacon.ino` to an ESP32 Dev Module:
- `GPIO 2`: Status LED
- `GPIO 4`: Beacon LED / strip
- `GPIO 5`: Active buzzer
- `GPIO 18`: SOS button (pull-up to GND)

No hardware connected? TideWatch automatically runs in `SoftwareAdapter` mode with full gameplay intact.

---

## License

MIT License — see [LICENSE](LICENSE).
