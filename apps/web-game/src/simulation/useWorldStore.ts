import { create } from 'zustand';
import type { WorldState, WeatherType, NPC, Player, Mission, GameInput, GodCommand } from '@tidewatch/shared-types';

export type SocketStatus = 'standalone' | 'connecting' | 'connected' | 'disconnected';
export type WebcamStatus = 'off' | 'requesting' | 'active' | 'unavailable';

const VALID_WEATHERS: WeatherType[] = ['clear', 'cloudy', 'rain', 'storm'];
const RESCUE_RADIUS = 7.5;
const FLOAT_THROW_RADIUS = 16;

const initialWeather = { type: 'clear' as WeatherType, intensity: 0, windSpeed: 0 };
const initialOcean = {
  waveHeight: 0.6,
  waveFrequency: 1.0,
  currentStrength: 0.3,
  rippleCurrentZones: [] as { id: string; x: number; z: number; radius: number; strength: number; active: boolean }[]
};
const initialTime = { timeOfDay: 12, dayNightCycleSpeed: 0.3 };

export const initialWorldState: WorldState = {
  timeOfDay: 12,
  weather: initialWeather,
  ocean: initialOcean,
  environment: { visibility: 1, temperature: 28 },
  time: initialTime,
  godMode: false,
  version: 0
};

export const initialPlayer: Player = {
  id: 'player-1',
  name: 'Rescuer',
  x: 0,
  y: 1,
  z: 2,
  health: 1,
  stamina: 1,
  score: 0,
  mode: 'rescue',
  connectedDevices: []
};

export function createDefaultMission(): Mission {
  return {
    id: 'mission-1',
    title: 'Rescue the struggling swimmer',
    description: 'A swimmer is caught in a rip current. Reach them or throw a float (Space) before time runs out.',
    objective: 'Rescue 1 swimmer',
    status: 'active',
    swimmerIds: ['swimmer-1'],
    timeLimit: 180,
    timeRemaining: 180,
    reward: 100
  };
}

export function createDefaultSwimmers(): NPC[] {
  return [
    {
      id: 'swimmer-1',
      type: 'swimmer',
      x: 12,
      y: 0,
      z: -24,
      health: 0.7,
      stamina: 0.4,
      state: 'struggling',
      needsRescue: true,
      rescued: false
    }
  ];
}

interface WorldStore {
  worldState: WorldState;
  npcs: NPC[];
  player: Player | null;
  mission: Mission | null;
  inputs: GameInput[];
  messages: string[];
  paused: boolean;
  selectedTargetId: string | null;
  socketStatus: SocketStatus;
  sessionId: string | null;
  pairingToken: string | null;
  hardwareConnected: boolean;
  webcamEnabled: boolean;
  webcamStatus: WebcamStatus;
  lastFloatThrow: { x: number; z: number; time: number } | null;

  setWorldState: (partial: Partial<WorldState>) => void;
  setGodMode: (on: boolean) => void;
  setPaused: (on: boolean) => void;
  setWeather: (type: WeatherType, intensity: number) => void;
  setWind: (speed: number) => void;
  setOcean: (waveHeight: number, waveFrequency: number, currentStrength: number) => void;
  setRippleZone: (id: string, x: number, z: number, radius: number, strength: number, active: boolean) => void;
  setTimeOfDay: (hour: number) => void;
  setDayNightSpeed: (speed: number) => void;
  setVisibility: (v: number) => void;
  setTemperature: (t: number) => void;
  addNPC: (npc: NPC) => void;
  updateNPC: (id: string, partial: Partial<NPC>) => void;
  removeNPC: (id: string) => void;
  setPlayer: (p: Player) => void;
  movePlayer: (dx: number, dy: number, dz: number) => void;
  setMission: (m: Mission | null) => void;
  updateMission: (partial: Partial<Mission>) => void;
  addInput: (input: GameInput) => void;
  clearInputs: () => void;
  addMessage: (msg: string) => void;
  clearMessages: () => void;
  setSocketInfo: (status: SocketStatus, sessionId?: string | null, pairingToken?: string | null) => void;
  setHardwareConnected: (connected: boolean) => void;
  setWebcamEnabled: (enabled: boolean) => void;
  setWebcamStatus: (status: WebcamStatus) => void;
  selectNearestTarget: () => string | null;
  triggerRescueAlert: () => void;
  attemptThrowFloat: () => boolean;
  resetMission: () => void;
  applyGodCommand: (cmd: GodCommand) => boolean;
  tick: (dt: number) => void;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export const useWorldStore = create<WorldStore>((set, get) => ({
  worldState: { ...initialWorldState, weather: { ...initialWeather }, ocean: { ...initialOcean, rippleCurrentZones: [] }, time: { ...initialTime }, environment: { ...initialWorldState.environment } },
  npcs: [],
  player: { ...initialPlayer },
  mission: createDefaultMission(),
  inputs: [],
  messages: [],
  paused: false,
  selectedTargetId: null,
  socketStatus: 'standalone',
  sessionId: null,
  pairingToken: null,
  hardwareConnected: false,
  webcamEnabled: false,
  webcamStatus: 'off',
  lastFloatThrow: null,

  setWorldState: (partial) => set((s) => ({
    worldState: { ...s.worldState, ...partial, version: s.worldState.version + 1 }
  })),

  setGodMode: (on) => set((s) => ({
    worldState: { ...s.worldState, godMode: Boolean(on), version: s.worldState.version + 1 },
    player: s.player ? { ...s.player, mode: on ? 'god' : 'rescue' } : null
  })),

  setPaused: (on) => set({ paused: Boolean(on) }),

  setWeather: (type, intensity) => {
    if (!VALID_WEATHERS.includes(type) || !isFiniteNumber(intensity)) return;
    set((s) => ({
      worldState: {
        ...s.worldState,
        weather: { ...s.worldState.weather, type, intensity: clamp(intensity, 0, 1) },
        version: s.worldState.version + 1
      }
    }));
  },

  setWind: (speed) => {
    if (!isFiniteNumber(speed)) return;
    set((s) => ({
      worldState: {
        ...s.worldState,
        weather: { ...s.worldState.weather, windSpeed: clamp(speed, 0, 20) },
        version: s.worldState.version + 1
      }
    }));
  },

  setOcean: (waveHeight, waveFrequency, currentStrength) => {
    if (!isFiniteNumber(waveHeight) || !isFiniteNumber(waveFrequency) || !isFiniteNumber(currentStrength)) return;
    set((s) => ({
      worldState: {
        ...s.worldState,
        ocean: {
          ...s.worldState.ocean,
          waveHeight: clamp(waveHeight, 0, 8),
          waveFrequency: clamp(waveFrequency, 0, 4),
          currentStrength: clamp(currentStrength, 0, 1)
        },
        version: s.worldState.version + 1
      }
    }));
  },

  setRippleZone: (id, x, z, radius, strength, active) => set((s) => {
    const zones = s.worldState.ocean.rippleCurrentZones;
    const existing = zones.findIndex((zItem) => zItem.id === id);
    const entry = { id, x, z, radius, strength: clamp(strength, 0, 1), active };
    const next = existing >= 0 ? zones.map((zItem, i) => (i === existing ? entry : zItem)) : [...zones, entry];
    return {
      worldState: {
        ...s.worldState,
        ocean: { ...s.worldState.ocean, rippleCurrentZones: next },
        version: s.worldState.version + 1
      }
    };
  }),

  setTimeOfDay: (hour) => {
    if (!isFiniteNumber(hour)) return;
    const wrapped = ((hour % 24) + 24) % 24;
    set((s) => ({
      worldState: {
        ...s.worldState,
        timeOfDay: wrapped,
        time: { ...s.worldState.time, timeOfDay: wrapped },
        version: s.worldState.version + 1
      }
    }));
  },

  setDayNightSpeed: (speed) => {
    if (!isFiniteNumber(speed)) return;
    set((s) => ({
      worldState: {
        ...s.worldState,
        time: { ...s.worldState.time, dayNightCycleSpeed: clamp(speed, 0, 5) },
        version: s.worldState.version + 1
      }
    }));
  },

  setVisibility: (v) => {
    if (!isFiniteNumber(v)) return;
    set((s) => ({
      worldState: {
        ...s.worldState,
        environment: { ...s.worldState.environment, visibility: clamp(v, 0, 1) },
        version: s.worldState.version + 1
      }
    }));
  },

  setTemperature: (t) => {
    if (!isFiniteNumber(t)) return;
    set((s) => ({
      worldState: {
        ...s.worldState,
        environment: { ...s.worldState.environment, temperature: clamp(t, -10, 50) },
        version: s.worldState.version + 1
      }
    }));
  },

  addNPC: (npc) => set((s) => ({
    npcs: s.npcs.some((n) => n.id === npc.id) ? s.npcs : [...s.npcs, npc]
  })),
  updateNPC: (id, partial) => set((s) => ({
    npcs: s.npcs.map((n) => (n.id === id ? { ...n, ...partial } : n))
  })),
  removeNPC: (id) => set((s) => ({ npcs: s.npcs.filter((n) => n.id !== id) })),

  setPlayer: (p) => set({ player: p }),
  movePlayer: (dx, dy, dz) => set((s) => {
    if (!s.player || s.paused) return s;
    const p = { ...s.player };
    p.x = clamp(p.x + dx, -80, 80);
    p.y = Math.max(0.2, p.y + dy);
    p.z = clamp(p.z + dz, -80, 40);
    return { player: p };
  }),

  setMission: (m) => set({ mission: m }),
  updateMission: (partial) => set((s) => ({ mission: s.mission ? { ...s.mission, ...partial } : null })),

  addInput: (input) => set((s) => ({
    inputs: [...s.inputs, input].slice(-50)
  })),
  clearInputs: () => set({ inputs: [] }),

  addMessage: (msg) => set((s) => ({
    messages: [...s.messages, `[${new Date().toLocaleTimeString()}] ${msg}`].slice(-40)
  })),
  clearMessages: () => set({ messages: [] }),

  setSocketInfo: (socketStatus, sessionId = null, pairingToken = null) => set({
    socketStatus,
    sessionId,
    pairingToken
  }),
  setHardwareConnected: (hardwareConnected) => set({ hardwareConnected }),
  setWebcamEnabled: (webcamEnabled) => set({ webcamEnabled }),
  setWebcamStatus: (webcamStatus) => set({ webcamStatus }),

  selectNearestTarget: () => {
    const s = get();
    if (!s.player || s.npcs.length === 0) return null;
    const candidates = s.npcs.filter((n) => !n.rescued);
    if (candidates.length === 0) return null;
    let best = candidates[0]!;
    let bestDist = Infinity;
    for (const npc of candidates) {
      const d = Math.hypot(npc.x - s.player.x, npc.z - s.player.z);
      if (d < bestDist) { bestDist = d; best = npc; }
    }
    set({ selectedTargetId: best.id });
    s.addMessage(`Target locked: ${best.id} (${bestDist.toFixed(1)}m away).`);
    return best.id;
  },

  triggerRescueAlert: () => {
    const s = get();
    s.addMessage('RESCUE ALERT activated! Beacon signaled.');
    const struggling = s.npcs.find((n) => n.state === 'struggling' && !n.rescued);
    if (struggling && s.player) {
      const dist = Math.hypot(struggling.x - s.player.x, struggling.z - s.player.z);
      set({ selectedTargetId: struggling.id });
      s.addMessage(`Priority swimmer ${struggling.id} is ${dist.toFixed(1)}m offshore.`);
    }
  },

  attemptThrowFloat: () => {
    const s = get();
    if (!s.player) return false;
    const target = s.npcs.find((n) => !n.rescued && n.id === s.selectedTargetId)
      ?? s.npcs.find((n) => !n.rescued && n.needsRescue)
      ?? s.npcs.find((n) => !n.rescued);
    if (!target) {
      s.addMessage('Float thrown — all swimmers are already safe.');
      return false;
    }
    const dist = Math.hypot(target.x - s.player.x, target.z - s.player.z);
    set({ lastFloatThrow: { x: target.x, z: target.z, time: Date.now() } });
    if (dist <= FLOAT_THROW_RADIUS) {
      s.updateNPC(target.id, { state: 'rescued', needsRescue: false, rescued: true, health: 1, stamina: 1 });
      const nextScore = s.player.score + (s.mission?.reward ?? 100);
      set({ player: { ...s.player, score: nextScore } });
      s.addMessage(`Direct hit! Float rescued ${target.id} from ${dist.toFixed(1)}m (+${s.mission?.reward ?? 100} pts).`);
      if (s.mission?.status === 'active' && s.mission.swimmerIds.every((id) => get().npcs.find((n) => n.id === id)?.rescued)) {
        s.updateMission({ status: 'completed' });
      }
      return true;
    }
    s.addMessage(`Float fell short — get within ${FLOAT_THROW_RADIUS}m (currently ${dist.toFixed(1)}m).`);
    return false;
  },

  resetMission: () => {
    set({
      player: { ...initialPlayer },
      npcs: createDefaultSwimmers(),
      mission: createDefaultMission(),
      paused: false,
      selectedTargetId: null,
      lastFloatThrow: null
    });
    get().addMessage('New mission started! Swim toward the struggling swimmer or press Space within 16m.');
  },

  applyGodCommand: (cmd) => {
    const s = get();
    if (!cmd || typeof cmd.type !== 'string') return false;
    switch (cmd.type) {
      case 'set_weather':
        if (typeof cmd.value !== 'string' || !VALID_WEATHERS.includes(cmd.value as WeatherType)) return false;
        s.setWeather(cmd.value as WeatherType, s.worldState.weather.intensity);
        break;
      case 'set_wave_height':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setOcean(cmd.value, s.worldState.ocean.waveFrequency, s.worldState.ocean.currentStrength);
        break;
      case 'set_wave_frequency':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setOcean(s.worldState.ocean.waveHeight, cmd.value, s.worldState.ocean.currentStrength);
        break;
      case 'set_wind_speed':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setWind(cmd.value);
        break;
      case 'set_rain_intensity':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setWeather('rain', cmd.value);
        break;
      case 'set_time_of_day':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setTimeOfDay(cmd.value);
        break;
      case 'set_day_night_speed':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setDayNightSpeed(cmd.value);
        break;
      case 'set_visibility':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setVisibility(cmd.value);
        break;
      case 'set_temperature':
        if (!isFiniteNumber(cmd.value)) return false;
        s.setTemperature(cmd.value);
        break;
      case 'toggle_god_mode':
        if (typeof cmd.value !== 'boolean') return false;
        s.setGodMode(cmd.value);
        break;
      case 'trigger_ripple_current': {
        if (!isFiniteNumber(cmd.value)) return false;
        const strength = clamp(cmd.value, 0, 1);
        s.setRippleZone('zone-1', 12, -24, 14, strength, true);
        s.setOcean(s.worldState.ocean.waveHeight, s.worldState.ocean.waveFrequency, Math.max(s.worldState.ocean.currentStrength, strength));
        break;
      }
      case 'trigger_storm': {
        if (!isFiniteNumber(cmd.value)) return false;
        const intensity = clamp(cmd.value, 0, 1);
        s.setWeather('storm', intensity);
        s.setOcean(4, 2, 0.8);
        s.setWind(14);
        s.setVisibility(0.5);
        break;
      }
      default:
        return false;
    }
    s.addMessage(`God command: ${cmd.type} = ${String(cmd.value)}`);
    return true;
  },

  tick: (rawDt) => {
    const dt = clamp(rawDt, 0, 0.1);
    const s = get();
    if (s.paused) return;

    const { worldState, player } = s;

    // Advance time of day smoothly (wraps 0..24)
    if (worldState.time.dayNightCycleSpeed > 0) {
      const nextHour = (worldState.timeOfDay + dt * worldState.time.dayNightCycleSpeed * 0.15) % 24;
      s.setTimeOfDay(nextHour);
    }

    // Mission timer
    if (s.mission?.status === 'active') {
      const remaining = Math.max(0, s.mission.timeRemaining - dt);
      s.updateMission({ timeRemaining: remaining });
      if (remaining <= 0) {
        s.updateMission({ status: 'failed' });
        s.addMessage('Mission failed: time ran out. Click Restart to try again.');
      }
    }

    // NPC AI: drift & direct-contact rescue
    for (const npc of s.npcs) {
      if (npc.rescued) continue;

      // Direct contact rescue
      if (player) {
        const dist = Math.hypot(npc.x - player.x, npc.z - player.z);
        if (dist <= RESCUE_RADIUS && npc.needsRescue) {
          s.updateNPC(npc.id, { state: 'rescued', needsRescue: false, rescued: true, health: 1, stamina: 1 });
          const nextScore = player.score + (s.mission?.reward ?? 100);
          set({ player: { ...player, score: nextScore } });
          s.addMessage(`Rescued ${npc.id} (+${s.mission?.reward ?? 100} pts)!`);
          continue;
        }
      }

      if (npc.state === 'struggling') {
        const inRip = worldState.ocean.rippleCurrentZones.some(
          (z) => z.active && Math.hypot(npc.x - z.x, npc.z - z.z) <= z.radius
        );
        const driftScale = worldState.ocean.currentStrength * (inRip ? 1.8 : 0.7) * dt;
        const nextX = clamp(npc.x + Math.sin(Date.now() / 1500) * driftScale, -55, 55);
        const nextZ = clamp(npc.z - driftScale * 0.6, -55, -14);
        s.updateNPC(npc.id, { x: nextX, z: nextZ });
      } else if (npc.state === 'swimming' && Math.random() < 0.01 * dt) {
        s.updateNPC(npc.id, { state: 'struggling', needsRescue: true });
        s.addMessage(`Alert: swimmer ${npc.id} is struggling!`);
      }
    }

    // Check mission completion
    const current = get();
    if (current.mission?.status === 'active' && current.mission.swimmerIds.length > 0) {
      const allRescued = current.mission.swimmerIds.every(
        (id) => current.npcs.find((n) => n.id === id)?.rescued
      );
      if (allRescued) {
        current.updateMission({ status: 'completed' });
      }
    }
  }
}));
