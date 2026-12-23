# Hardware Optional — TideWatch

## Rule
ESP32 / physical hardware must NEVER be required to start, save, play, or complete the game. Two modes only:

Mode A — Software-only (default): keyboard, webcam, mobile, AI all work without hardware.
Mode B — Extended hardware: ESP32 beacon (SOS button, LED, buzzer) responds to game events.

## Implementation requirements
- `HardwareAdapter` interface defines the contract (`packages/hardware-adapter`).
- `SoftwareAdapter` is the default and always available.
- `ESP32Adapter` is opt-in via `HARDWARE_ENABLED=true` + `ESP32_PORT`.
- Hardware disconnection must never crash or interrupt the game.
- No fake/simulated connection success: `connect()` returns the real boolean result.

## Firmware
`hardware/esp32/TideWatchBeacon.ino` — Serial protocol 115200, SOS button, LED, buzzer.
