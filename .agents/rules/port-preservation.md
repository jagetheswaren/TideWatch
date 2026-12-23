# Port Preservation — TideWatch

## Rule
Discover existing frontend/backend/WebSocket ports from actual project configuration. Preserve them. Never silently switch ports. Do not copy ports from unrelated projects (e.g. HackSync).

## Assigned ports
- Vite dev server (frontend): 5173 (`apps/web-game/vite.config.ts`, `.env VITE_PORT=5173`)
- Node/Socket.IO backend: 5000 (`apps/backend/src/index.ts`, `.env PORT=5000`)
- WebSocket client: `ws://localhost:5000` (proxied via Vite `/socket.io`)

## Excluded
- 52758 — DSH Web GUI, never used by this project.

## Procedure before changing a port
1. Read `vite.config.ts`, `apps/backend/src/index.ts`, `.env.example`.
2. Confirm the target port is free (`Get-NetTCPConnection -State Listen`).
3. Report the conflict and obtain approval before changing configuration.
4. Update both `.env.example` and code consistently.
