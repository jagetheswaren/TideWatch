/**
 * HUD — compact heads-up display with score, mode, time, weather, mission and event log.
 */

import React from 'react';
import { useWorldStore } from '../simulation/useWorldStore';

export function HUD() {
  const { player, mission, worldState, messages, resetMission } = useWorldStore();

  const modeBadge = player?.mode === 'god' ? 'badge-god' : 'badge-rescue';
  const hours = Math.floor(worldState.timeOfDay);
  const mins = Math.floor((worldState.timeOfDay % 1) * 60).toString().padStart(2, '0');
  const timeStr = `${hours.toString().padStart(2, '0')}:${mins}`;
  const weather = `${worldState.weather.type} (${worldState.weather.intensity.toFixed(1)})`;
  const waves = `H:${worldState.ocean.waveHeight.toFixed(1)}m F:${worldState.ocean.waveFrequency.toFixed(1)}`;

  return (
    <div className="hud">
      <div className="title">
        TIDEWATCH <span className="subtitle">· Rescue Squad</span>
        <span className={`badge ${modeBadge}`}>
          {player?.mode === 'god' ? 'GOD MODE' : 'RESCUE'}
        </span>
      </div>
      <div className="line stats">
        <span>Score <strong>{player?.score ?? 0}</strong></span>
        <span>Time <strong>{timeStr}</strong></span>
        <span>Weather <strong>{weather}</strong></span>
        <span>Ocean <strong>{waves}</strong></span>
      </div>
      {mission && (
        <div className="line mission-row">
          <span>
            Mission: <strong>{mission.title}</strong> ·{' '}
            <span className={`mission-status status-${mission.status}`}>{mission.status}</span> ·{' '}
            <strong>{Math.max(0, Math.ceil(mission.timeRemaining))}s</strong>
          </span>
          {(mission.status === 'completed' || mission.status === 'failed') && (
            <button className="primary small" onClick={resetMission}>
              Restart
            </button>
          )}
        </div>
      )}
      {messages.length > 0 && (
        <div className="event-log">
          {messages.slice(-4).map((m, i) => (
            <div key={i} className="event-line">{m}</div>
          ))}
        </div>
      )}
    </div>
  );
}
