# Multiplayer Skill

Purpose: Socket.IO real-time shared sessions between host (laptop game) and devices (mobile/hardware).

Procedures:
1. Backend `io.on('connection')`: session:create returns {sessionId, pairingToken}; session:join validates token.
2. `input:game` from any device broadcast to session; host applies via InputManager.
3. `god:command` echoed to session; state:sync broadcasts world/npcs/mission.
4. `hardware:status` reports ESP32 connected/disconnected.
5. In-memory sessions (replace with MongoDB persistence in later phase).

Commands:
- `npm run dev` backend (port 5000).
- `npm run dev:web` frontend (port 5173, proxies /socket.io to 5000).

Acceptance criteria:
- Two devices in same session see shared state; host is authoritative.
- Reconnect after disconnect handled.
