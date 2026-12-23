# Port and Environment Audit — TideWatch: God Simulation — Rescue Squad

## Audited environment
- Working directory: `C:\Users\jaget\Desktop\G-W`
- Node: v25.5.0, npm: 11.8.0, git: 2.56.1.windows.1, gh: 2.106.0 (authenticated as jagetheswaren)
- npm registry: reachable (PONG 1861 ms)
- DSH Web GUI (must not conflict): port **52758**

## Listening ports observed (host)
135, 139, 445, 1042, 4096, 5040, 5985, 7679, 7778, 9012, 9013, 9014, 9222, 13030, 13031, 13032, 13469, 13508, 22112, 24830, 27339, 42050, 47001, 49664–49668, 49670, 50100, 50630, 50923, 51100, 52338, 52758, 58004, 59623

## Ports assigned to this project (preserved)
| Service | Port | Basis | Conflict? |
|---|---|---|---|
| Vite dev server (frontend) | **5173** | Default Vite dev port; not in listening list | None |
| Socket.IO / Node backend | **5000** | Common dev API port; not in listening list | None |
| Socket.IO client endpoint | `ws://localhost:5000` | Derived from backend port | None |

## Rules enforced
- Ports are discovered from actual project configuration; none were invented without a free-port check.
- 52758 (DSH GUI) is excluded from project use.
- No existing proxy/deployment configuration exists to preserve (greenfield).
- If a conflict appears later, report it and obtain approval before changing configuration.

## `.env.example` template
See `apps/backend/.env.example` and `apps/web-game/.env.example` in this project. Real secrets stay out of git.
