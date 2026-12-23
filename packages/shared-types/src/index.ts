/**
 * Shared types for TideWatch: God Simulation — Rescue Squad.
 * Imported by web game, mobile controller, and backend.
 */

export type GameSource = 'keyboard' | 'webcam' | 'mobile' | 'hardware';

export interface GameInput {
  source: GameSource;
  action: string;
  value: number;
  timestamp: number;
  playerId?: string;
}

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'storm';

export interface WeatherState {
  type: WeatherType;
  intensity: number; // 0..1
  windSpeed: number; // m/s
}

export interface OceanState {
  waveHeight: number; // meters
  waveFrequency: number; // Hz
  currentStrength: number; // 0..1
  rippleCurrentZones: RippleZone[];
}

export interface RippleZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  strength: number; // 0..1
  active: boolean;
}

export interface EnvironmentState {
  visibility: number; // 0..1
  temperature: number; // celsius
}

export interface TimeState {
  timeOfDay: number; // 0..24 hours
  dayNightCycleSpeed: number; // multiplier
}

export interface WorldState {
  timeOfDay: number;
  weather: WeatherState;
  ocean: OceanState;
  environment: EnvironmentState;
  time: TimeState;
  godMode: boolean;
  version: number;
}

export interface GodCommand {
  type:
    | 'set_weather'
    | 'set_wave_height'
    | 'set_wave_frequency'
    | 'set_wind_speed'
    | 'set_rain_intensity'
    | 'set_time_of_day'
    | 'set_day_night_speed'
    | 'set_visibility'
    | 'set_temperature'
    | 'toggle_god_mode'
    | 'trigger_ripple_current'
    | 'trigger_storm';
  value: number | string | boolean;
  timestamp: number;
}

export interface NPC {
  id: string;
  type: 'lifeguard' | 'swimmer' | 'visitor';
  x: number;
  y: number;
  z: number;
  health: number; // 0..1
  stamina: number; // 0..1
  state: 'idle' | 'swimming' | 'struggling' | 'rescued' | 'safe' | 'walking';
  needsRescue: boolean;
  rescued: boolean;
}

export interface Player {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  health: number;
  stamina: number;
  score: int;
  mode: 'rescue' | 'god' | 'free';
  connectedDevices: string[];
}

export type int = number;

export interface Mission {
  id: string;
  title: string;
  description: string;
  objective: string;
  status: 'active' | 'completed' | 'failed';
  swimmerIds: string[];
  timeLimit: number;
  timeRemaining: number;
  reward: number;
}

export interface GameSession {
  id: string;
  pairingToken: string;
  createdAt: number;
  players: Map<string, Player>;
  npcs: NPC[];
  worldState: WorldState;
  mission: Mission | null;
  hardwareConnected: boolean;
}

export interface MobileControllerState {
  connected: boolean;
  sessionId: string;
  joystick: { x: number; y: number };
  gyro: { alpha: number; beta: number; gamma: number };
  accel: { x: number; y: number; z: number };
  buttons: Record<string, boolean>;
}

export interface HardwareAdapter {
  connect(): Promise<boolean>;
  disconnect(): void;
  isConnected(): boolean;
  sendSOS(): void;
  setLed(zone: string, color: string, intensity: number): void;
  setBuzzer(active: boolean, frequency?: number): void;
  setVibration(active: boolean): void;
  onEvent?(handler: (event: string, data: unknown) => void): void;
}

export interface SocketEvents {
  'session:create': (data: { playerName?: string }) => void;
  'session:joined': (data: { sessionId: string; pairingToken: string }) => void;
  'input:game': (data: GameInput) => void;
  'god:command': (data: GodCommand) => void;
  'state:sync': (data: { worldState: WorldState; npcs: NPC[]; mission: Mission | null }) => void;
  'mission:update': (data: Mission) => void;
  'hardware:status': (data: { connected: boolean }) => void;
  'disconnect': () => void;
}
