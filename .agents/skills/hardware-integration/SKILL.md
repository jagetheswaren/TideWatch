# Hardware Integration Skill

Purpose: Optional ESP32 physical beacon behind the HardwareAdapter interface.

Procedures:
1. Implement HardwareAdapter interface + SoftwareAdapter (default) + ESP32Adapter (optional).
2. Factory createAdapter(preferEsp32) picks ESP32 when HARDWARE_ENABLED=true, else software fallback.
3. ESP32Adapter talks serial (serialport) to TideWatchBeacon.ino (115200): SOS button, LED color/intensity, buzzer, vibration ack.
4. Hardware disconnection never crashes; game continues in software-only mode.
5. No simulated connection success: connect() returns real boolean.

Firmware: hardware/esp32/TideWatchBeacon.ino (GPIO 2 status, 4 beacon, 5 buzzer, 18 SOS button).

Commands:
- `HARDWARE_ENABLED=true ESP32_PORT=COM3 npm run dev` to test ESP32 path.
- Without ESP32: SoftwareAdapter, game fully playable.

Acceptance criteria:
- Game starts and plays with no hardware attached.
- With ESP32: physical SOS button triggers rescue alert; LEDs respond to game events.
