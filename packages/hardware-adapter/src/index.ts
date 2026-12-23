/**
 * HardwareAdapter — optional physical device abstraction for TideWatch.
 *
 * Design rule: hardware is NEVER required. The game engine talks to this
 * interface; a SoftwareAdapter is the default. An ESP32Adapter can be
 * swapped in when a physical beacon is present. Disconnection must never
 * crash or interrupt the game.
 */

export type HardwareZone = 'sos' | 'beacon' | 'status';
export type LedColor = 'red' | 'green' | 'blue' | 'amber' | 'white';

export interface HardwareAdapter {
  /** Connect to the physical device. Resolves false if none present. */
  connect(): Promise<boolean>;
  disconnect(): void;
  isConnected(): boolean;
  /** Physical SOS button pressed -> game triggers rescue alert */
  sendSOS(): void;
  /** Set an LED zone color/intensity (0..1) */
  setLed(zone: HardwareZone, color: LedColor, intensity: number): void;
  /** Buzzer on/off, optional tone frequency */
  setBuzzer(active: boolean, frequency?: number): void;
  /** Haptic vibration on phone/device */
  setVibration(active: boolean): void;
  /** Subscribe to hardware events (button press, etc.) */
  onEvent?(handler: (event: string, data: unknown) => void): void;
}

/** Default fallback — zero hardware required. */
export class SoftwareAdapter implements HardwareAdapter {
  private connected = false;
  protected handler?: (event: string, data: unknown) => void;

  async connect(): Promise<boolean> {
    this.connected = true;
    return false; // false indicates no physical ESP32 is attached
  }

  disconnect() {
    this.connected = false;
  }

  isConnected() {
    return this.connected;
  }

  sendSOS() { /* no-op in software mode */ }
  setLed(_zone: HardwareZone, _color: LedColor, _intensity: number) { /* no-op */ }
  setBuzzer(_active: boolean, _frequency?: number) { /* no-op */ }
  setVibration(_active: boolean) { /* no-op */ }
  onEvent(handler: (event: string, data: unknown) => void) {
    this.handler = handler;
  }
}

/** Optional ESP32 serial beacon adapter (matching hardware/esp32/TideWatchBeacon.ino). */
export class ESP32Adapter implements HardwareAdapter {
  private connected = false;
  private handler?: (event: string, data: unknown) => void;
  private serial: { on: (e: string, cb: (d: Uint8Array) => void) => void; write: (cmd: string) => void; close?: () => void } | null = null;

  async connect(): Promise<boolean> {
    try {
      // Dynamic import keeps ESM and browser bundles clean when serialport is not installed
      const modName = 'serialport';
      const mod = await import(/* @vite-ignore */ modName);
      const SerialPort = mod.SerialPort ?? mod.default;
      const portPath = typeof process !== 'undefined' ? process.env.ESP32_PORT || 'COM1' : 'COM1';
      this.serial = new SerialPort({ path: portPath, baudRate: 115200 });
      this.serial!.on('data', (data: Uint8Array) => {
        const line = new TextDecoder().decode(data).trim();
        if (line.startsWith('SOS:')) this.handler?.('sos_button', { pressed: true });
        if (line.startsWith('BTN:')) this.handler?.('button', { id: line });
      });
      this.connected = true;
      return true;
    } catch (err) {
      console.warn('[HardwareAdapter] ESP32 not available, falling back to software mode:', (err as Error).message);
      this.connected = false;
      return false;
    }
  }

  disconnect() {
    try {
      this.serial?.close?.();
    } catch {
      // Ignore close errors during teardown
    }
    this.serial = null;
    this.connected = false;
  }

  isConnected() {
    return this.connected;
  }

  sendSOS() {
    this.send('SOS');
  }

  setLed(zone: HardwareZone, color: LedColor, intensity: number) {
    const level = Math.round(Math.min(1, Math.max(0, intensity)) * 255);
    this.send(`LED:${zone}:${color}:${level}`);
  }

  setBuzzer(active: boolean, frequency?: number) {
    this.send(`BUZZ:${active ? 1 : 0}:${frequency ?? 1000}`);
  }

  setVibration(active: boolean) {
    this.send(`VIB:${active ? 1 : 0}`);
  }

  onEvent(handler: (event: string, data: unknown) => void) {
    this.handler = handler;
  }

  private send(cmd: string) {
    if (this.serial && this.connected) {
      this.serial.write(cmd + '\n');
    }
  }
}

export function createAdapter(preferEsp32 = false): HardwareAdapter {
  return preferEsp32 ? new ESP32Adapter() : new SoftwareAdapter();
}
