# Contributing to TideWatch

Thank you for contributing to **TideWatch: God Simulation — Rescue Squad**!

## Development rules
- Preserve existing development ports: frontend **5173**, backend/Socket.IO **5000**.
- Keep **hardware optional**: the game must always run without an ESP32 attached (`SoftwareAdapter` fallback).
- Keep **AI non-blocking**: deterministic gameplay rules run locally; optional Gemini calls are fire-and-forget.
- Route all input devices (keyboard, webcam, mobile, hardware) through `InputManager`.
- Never commit `.env` files, API keys, secrets, or unlicensed 3D assets. Record any third-party CC0/licensed assets in `assets/manifests/licences.json`.

## Workflow
1. Branch from `main` (e.g., `feature/ocean-foam` or `fix/mobile-tilt`).
2. Run checks before opening a PR:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
3. Open a pull request describing what changed and how you verified it.
