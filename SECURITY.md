# Security Policy

## Reporting a Vulnerability
Please report security issues privately by opening a GitHub Security Advisory on this repository or contacting the maintainer via GitHub (`@jagetheswaren`). Do not post API keys, tokens, or exploitable details in public issues.

## Security Guidelines for Deployments
- Never commit `.env` files or API keys (`GEMINI_API_KEY`, `MONGODB_URI`, etc.).
- `VITE_GEMINI_API_KEY` is exposed in client bundles if set — prefer proxying Gemini requests through a secured backend in production.
- Pair phones only on trusted local networks / HTTPS origins. Motion sensors (`DeviceOrientationEvent`) require HTTPS when deployed outside `localhost`.
- Validate all incoming Socket.IO `input:game` and `god:command` payloads before applying them to world state.
