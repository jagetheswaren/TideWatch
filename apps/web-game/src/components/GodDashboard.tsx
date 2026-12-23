/**
 * GodDashboard — environment controls for God Simulation mode.
 * Every control writes to the shared WorldState via validated store actions.
 */

import React from 'react';
import { useWorldStore } from '../simulation/useWorldStore';
import type { WeatherType } from '@tidewatch/shared-types';

const WEATHERS: WeatherType[] = ['clear', 'cloudy', 'rain', 'storm'];

export function GodDashboard() {
  const {
    worldState,
    setGodMode,
    setWeather,
    setWind,
    setOcean,
    setTimeOfDay,
    setDayNightSpeed,
    setVisibility,
    setTemperature,
    addMessage,
    applyGodCommand
  } = useWorldStore();

  const emitGod = (type: Parameters<typeof applyGodCommand>[0]['type'], value: number | string | boolean) => {
    const cmd = { type, value, timestamp: Date.now() };
    applyGodCommand(cmd);
    const socketApi = (window as any).__TIDEWATCH_SOCKET__;
    socketApi?.sendGodCommand?.(cmd);
  };

  return (
    <div className="panel god-panel">
      <h2>God Dashboard</h2>
      <div className="row">
        <span className="row-label">God Mode</span>
        <button className={worldState.godMode ? 'primary' : ''} onClick={() => setGodMode(!worldState.godMode)}>
          {worldState.godMode ? 'ON' : 'OFF'}
        </button>
        <span className="muted">{worldState.godMode ? 'world control' : 'rescuer'}</span>
      </div>

      <div className="row">
        <label htmlFor="tw-weather">Weather</label>
        <select
          id="tw-weather"
          value={worldState.weather.type}
          onChange={(e) => setWeather(e.target.value as WeatherType, Math.max(0.3, worldState.weather.intensity))}
        >
          {WEATHERS.map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>
      </div>

      <div className="row">
        <label htmlFor="tw-intensity">Intensity</label>
        <input
          id="tw-intensity"
          type="range" min="0" max="1" step="0.1"
          value={worldState.weather.intensity}
          onChange={(e) => setWeather(worldState.weather.type, parseFloat(e.target.value))}
        />
        <span className="val">{worldState.weather.intensity.toFixed(1)}</span>
      </div>

      <div className="row">
        <label htmlFor="tw-wind">Wind (m/s)</label>
        <input
          id="tw-wind"
          type="range" min="0" max="20" step="1"
          value={worldState.weather.windSpeed}
          onChange={(e) => setWind(parseFloat(e.target.value))}
        />
        <span className="val">{worldState.weather.windSpeed.toFixed(0)}</span>
      </div>

      <div className="row">
        <label htmlFor="tw-wave-h">Wave Height</label>
        <input
          id="tw-wave-h"
          type="range" min="0" max="8" step="0.2"
          value={worldState.ocean.waveHeight}
          onChange={(e) => setOcean(parseFloat(e.target.value), worldState.ocean.waveFrequency, worldState.ocean.currentStrength)}
        />
        <span className="val">{worldState.ocean.waveHeight.toFixed(1)}m</span>
      </div>

      <div className="row">
        <label htmlFor="tw-wave-f">Wave Freq</label>
        <input
          id="tw-wave-f"
          type="range" min="0" max="4" step="0.1"
          value={worldState.ocean.waveFrequency}
          onChange={(e) => setOcean(worldState.ocean.waveHeight, parseFloat(e.target.value), worldState.ocean.currentStrength)}
        />
        <span className="val">{worldState.ocean.waveFrequency.toFixed(1)}</span>
      </div>

      <div className="row">
        <label htmlFor="tw-current">Current</label>
        <input
          id="tw-current"
          type="range" min="0" max="1" step="0.1"
          value={worldState.ocean.currentStrength}
          onChange={(e) => setOcean(worldState.ocean.waveHeight, worldState.ocean.waveFrequency, parseFloat(e.target.value))}
        />
        <span className="val">{worldState.ocean.currentStrength.toFixed(1)}</span>
      </div>

      <div className="row">
        <label htmlFor="tw-time">Time of Day</label>
        <input
          id="tw-time"
          type="range" min="0" max="24" step="0.25"
          value={worldState.timeOfDay}
          onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
        />
        <span className="val">{worldState.timeOfDay.toFixed(1)}h</span>
      </div>

      <div className="row">
        <label htmlFor="tw-speed">Cycle Speed</label>
        <input
          id="tw-speed"
          type="range" min="0" max="5" step="0.1"
          value={worldState.time.dayNightCycleSpeed}
          onChange={(e) => setDayNightSpeed(parseFloat(e.target.value))}
        />
        <span className="val">{worldState.time.dayNightCycleSpeed.toFixed(1)}x</span>
      </div>

      <div className="row">
        <label htmlFor="tw-vis">Visibility</label>
        <input
          id="tw-vis"
          type="range" min="0.1" max="1" step="0.1"
          value={worldState.environment.visibility}
          onChange={(e) => setVisibility(parseFloat(e.target.value))}
        />
        <span className="val">{worldState.environment.visibility.toFixed(1)}</span>
      </div>

      <div className="row">
        <label htmlFor="tw-temp">Temp (°C)</label>
        <input
          id="tw-temp"
          type="range" min="-10" max="50" step="1"
          value={worldState.environment.temperature}
          onChange={(e) => setTemperature(parseFloat(e.target.value))}
        />
        <span className="val">{worldState.environment.temperature}°</span>
      </div>

      <div className="btn-group">
        <button className="danger" onClick={() => emitGod('trigger_storm', 1)}>Storm</button>
        <button className="danger" onClick={() => emitGod('trigger_ripple_current', 0.8)}>Rip Current</button>
        <button
          onClick={() => {
            setWeather('clear', 0);
            setOcean(0.6, 1, 0.3);
            setWind(0);
            setVisibility(1);
            addMessage('Calm conditions restored.');
          }}
        >
          Calm
        </button>
      </div>
    </div>
  );
}
