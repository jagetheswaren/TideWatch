/**
 * App — root of the TideWatch web game.
 * Full-screen 3D canvas + non-overlapping HUD, collapsible Controls panel,
 * God Dashboard (toggle with G), QR mobile pairing modal, and optional webcam.
 */

import React, { useState } from 'react';
import { WorldScene } from './components/WorldScene';
import { GodDashboard } from './components/GodDashboard';
import { HUD } from './components/HUD';
import { MobilePairModal } from './components/MobilePairModal';
import { KeyboardProvider } from './controls/KeyboardProvider';
import { SocketProvider } from './controls/SocketProvider';
import { WebcamProvider } from './controls/WebcamProvider';
import { AIDirectorProvider } from './ai/AIDirectorProvider';
import { createDefaultSwimmers, useWorldStore } from './simulation/useWorldStore';
import './index.css';

export default function App() {
  const worldState = useWorldStore((s) => s.worldState);
  const paused = useWorldStore((s) => s.paused);
  const socketStatus = useWorldStore((s) => s.socketStatus);
  const pairingToken = useWorldStore((s) => s.pairingToken);
  const webcamEnabled = useWorldStore((s) => s.webcamEnabled);
  const webcamStatus = useWorldStore((s) => s.webcamStatus);
  const setGodMode = useWorldStore((s) => s.setGodMode);
  const setPaused = useWorldStore((s) => s.setPaused);
  const setWebcamEnabled = useWorldStore((s) => s.setWebcamEnabled);
  const attemptThrowFloat = useWorldStore((s) => s.attemptThrowFloat);
  const triggerRescueAlert = useWorldStore((s) => s.triggerRescueAlert);
  const movePlayer = useWorldStore((s) => s.movePlayer);
  const resetMission = useWorldStore((s) => s.resetMission);

  const [showPairModal, setShowPairModal] = useState(false);

  // Initialize default swimmer once
  React.useEffect(() => {
    const s = useWorldStore.getState();
    if (s.npcs.length === 0) {
      createDefaultSwimmers().forEach((sw) => s.addNPC(sw));
      s.addMessage('Mission started: swim to the swimmer or press Space within 16m.');
    }
  }, []);

  return (
    <div className="app">
      <KeyboardProvider enabled={true} />
      <SocketProvider enabled={true} />
      <WebcamProvider enabled={webcamEnabled} />
      <AIDirectorProvider enabled={true} />

      <WorldScene />
      <HUD />
      {worldState.godMode && <GodDashboard />}

      {paused && (
        <div className="pause-banner">
          <div className="panel" style={{ textAlign: 'center', minWidth: 240 }}>
            <h2>Paused</h2>
            <p className="muted" style={{ margin: '8px 0 12px' }}>Press Esc or click Resume to continue.</p>
            <button className="primary" onClick={() => setPaused(false)}>Resume</button>
            <button onClick={resetMission}>Restart Mission</button>
          </div>
        </div>
      )}

      {/* Controls panel docked bottom-left so it never overlaps the top-left HUD */}
      <div className="panel controls-panel">
        <h2>Controls</h2>
        <div className="key-grid">
          <span><strong>WASD</strong> / Arrows</span><span>Move</span>
          <span><strong>G</strong></span><span>God Mode</span>
          <span><strong>E</strong></span><span>Lock target</span>
          <span><strong>F</strong></span><span>Rescue alert</span>
          <span><strong>Space</strong></span><span>Throw float</span>
          <span><strong>Esc</strong></span><span>Pause</span>
        </div>

        <div className="btn-group">
          <button
            className={worldState.godMode ? 'primary' : ''}
            onClick={() => setGodMode(!worldState.godMode)}
          >
            {worldState.godMode ? 'Rescue Mode' : 'God Mode'}
          </button>
          <button onClick={attemptThrowFloat}>Throw Float</button>
          <button className="danger" onClick={triggerRescueAlert}>SOS</button>
        </div>

        <div className="btn-group">
          <button
            className={webcamEnabled ? 'primary' : ''}
            onClick={() => setWebcamEnabled(!webcamEnabled)}
          >
            Cam: {webcamStatus}
          </button>
          <button onClick={() => setShowPairModal(true)}>
            Phone {pairingToken ? `(${pairingToken})` : 'QR'}
          </button>
        </div>

        {/* Touch steering buttons for phones/tablets */}
        <div className="touch-pad" aria-label="Touch movement controls">
          <button onClick={() => movePlayer(-2.5, 0, 0)} aria-label="Move left">◀</button>
          <button onClick={() => movePlayer(0, 0, -2.5)} aria-label="Move toward ocean">▲</button>
          <button onClick={() => movePlayer(0, 0, 2.5)} aria-label="Move toward beach">▼</button>
          <button onClick={() => movePlayer(2.5, 0, 0)} aria-label="Move right">▶</button>
        </div>

        <div className="status-line">
          Backend: <strong>{socketStatus}</strong>
          {pairingToken && <> · Token <strong>{pairingToken}</strong></>}
        </div>
      </div>

      <div className="help">
        Body is the controller · Phone is the control tower · AI is the director · ESP32 optional
      </div>

      {showPairModal && <MobilePairModal onClose={() => setShowPairModal(false)} />}
    </div>
  );
}
