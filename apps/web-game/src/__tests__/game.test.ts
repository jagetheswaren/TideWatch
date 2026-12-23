import { beforeEach, describe, expect, it } from 'vitest';
import { inputToAction, actionToDelta } from '../controls/InputManager';
import { computeAdaptiveSuggestion } from '../ai/director';
import {
  createDefaultMission,
  createDefaultSwimmers,
  initialPlayer,
  initialWorldState,
  useWorldStore
} from '../simulation/useWorldStore';
import { SoftwareAdapter, ESP32Adapter, createAdapter } from '../../../../packages/hardware-adapter/src/index';

describe('InputManager', () => {
  it('maps keyboard, webcam, mobile, and hardware inputs to canonical actions', () => {
    const now = Date.now();
    expect(inputToAction({ source: 'keyboard', action: 'KeyW', value: 1, timestamp: now })).toBe('move_forward');
    expect(inputToAction({ source: 'keyboard', action: 'KeyG', value: 1, timestamp: now })).toBe('god_toggle');
    expect(inputToAction({ source: 'webcam', action: 'both_hands_raised', value: 1, timestamp: now })).toBe('rescue_alert');
    expect(inputToAction({ source: 'mobile', action: 'joystick_forward', value: 1, timestamp: now })).toBe('move_forward');
    expect(inputToAction({ source: 'mobile', action: 'action_button', value: 1, timestamp: now })).toBe('throw_float');
    expect(inputToAction({ source: 'mobile', action: 'touch_select', value: 1, timestamp: now })).toBe('select_target');
    expect(inputToAction({ source: 'hardware', action: 'sos_button', value: 1, timestamp: now })).toBe('rescue_alert');
    expect(inputToAction({ source: 'keyboard', action: 'UNKNOWN_KEY', value: 1, timestamp: now })).toBeNull();
  });

  it('converts canonical actions into movement deltas', () => {
    expect(actionToDelta('move_left', 1)).toEqual({ dx: -1, dy: 0, dz: 0 });
    expect(actionToDelta('move_right', 1)).toEqual({ dx: 1, dy: 0, dz: 0 });
    expect(actionToDelta('move_forward', 1)).toEqual({ dx: 0, dy: 0, dz: -1 });
    expect(actionToDelta('rescue_alert', 1)).toEqual({ dx: 0, dy: 0, dz: 0 });
  });
});

describe('WorldStore simulation & God commands', () => {
  beforeEach(() => {
    useWorldStore.setState({
      worldState: {
        ...initialWorldState,
        weather: { ...initialWorldState.weather },
        ocean: { ...initialWorldState.ocean, rippleCurrentZones: [] },
        environment: { ...initialWorldState.environment },
        time: { ...initialWorldState.time }
      },
      player: { ...initialPlayer },
      npcs: createDefaultSwimmers(),
      mission: createDefaultMission(),
      paused: false,
      selectedTargetId: null,
      messages: [],
      inputs: []
    });
  });

  it('validates and clamps God Mode commands', () => {
    const store = useWorldStore.getState();
    expect(store.applyGodCommand({ type: 'set_wave_height', value: 99, timestamp: Date.now() })).toBe(true);
    expect(useWorldStore.getState().worldState.ocean.waveHeight).toBe(8);

    expect(store.applyGodCommand({ type: 'set_weather', value: 'tornado', timestamp: Date.now() })).toBe(false);
    expect(store.applyGodCommand({ type: 'set_wind_speed', value: Number.NaN, timestamp: Date.now() })).toBe(false);

    expect(store.applyGodCommand({ type: 'trigger_storm', value: 1, timestamp: Date.now() })).toBe(true);
    expect(useWorldStore.getState().worldState.weather.type).toBe('storm');
  });

  it('completes rescue mission when float hits swimmer in range', () => {
    const store = useWorldStore.getState();
    // Move player within 16m throw radius of swimmer at (12, -24)
    store.setPlayer({ ...initialPlayer, x: 12, z: -12 });
    const hit = store.attemptThrowFloat();
    expect(hit).toBe(true);
    expect(useWorldStore.getState().npcs[0]?.rescued).toBe(true);
    expect(useWorldStore.getState().mission?.status).toBe('completed');
    expect(useWorldStore.getState().player?.score).toBe(100);
  });

  it('advances mission timer and fails when time expires', () => {
    const store = useWorldStore.getState();
    store.updateMission({ timeRemaining: 0.05 });
    store.tick(0.1);
    expect(useWorldStore.getState().mission?.status).toBe('failed');
  });

  it('wraps time of day within 0..24', () => {
    const store = useWorldStore.getState();
    store.setTimeOfDay(25.5);
    expect(useWorldStore.getState().worldState.timeOfDay).toBeCloseTo(1.5, 5);
  });
});

describe('AIDirector adaptive rules', () => {
  it('reduces wave intensity when multiple swimmers struggle and health is low', () => {
    const swimmers = [
      { id: 's1', type: 'swimmer' as const, x: 0, y: 0, z: -20, health: 0.4, stamina: 0.2, state: 'struggling' as const, needsRescue: true, rescued: false },
      { id: 's2', type: 'swimmer' as const, x: 5, y: 0, z: -25, health: 0.3, stamina: 0.1, state: 'struggling' as const, needsRescue: true, rescued: false }
    ];
    const suggestion = computeAdaptiveSuggestion(0.3, swimmers, 2.0, 6);
    expect(suggestion?.waveHeight).toBeLessThan(2.0);
    expect(suggestion?.windSpeed).toBeLessThan(6);
  });
});

describe('HardwareAdapter optional fallback', () => {
  it('defaults to SoftwareAdapter and safely reports no physical device', async () => {
    const adapter = createAdapter(false);
    expect(adapter).toBeInstanceOf(SoftwareAdapter);
    await expect(adapter.connect()).resolves.toBe(false);
    expect(adapter.isConnected()).toBe(true);
    adapter.setLed('beacon', 'red', 1);
    adapter.setBuzzer(true, 1000);
    adapter.sendSOS();
    adapter.disconnect();
    expect(adapter.isConnected()).toBe(false);
  });

  it('fails gracefully in ESP32Adapter when no hardware/serialport is available', async () => {
    const esp = new ESP32Adapter();
    await expect(esp.connect()).resolves.toBe(false);
    expect(esp.isConnected()).toBe(false);
  });
});
