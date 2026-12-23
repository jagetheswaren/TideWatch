/**
 * MobilePairModal — displays a real client-side QR code and 6-char pairing
 * token for the TideWatch Mobile Control Tower when a Socket.IO backend is live.
 * Honestly explains standalone mode when deployed statically without a backend.
 */

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useWorldStore } from '../simulation/useWorldStore';
import { CONFIGURED_SOCKET_URL } from '../controls/SocketProvider';

export function MobilePairModal({ onClose }: { onClose: () => void }) {
  const { socketStatus, pairingToken, sessionId, hardwareConnected } = useWorldStore();
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  const controllerUrl =
    CONFIGURED_SOCKET_URL && pairingToken
      ? `${CONFIGURED_SOCKET_URL.replace(/\/$/, '')}/controller?token=${encodeURIComponent(pairingToken)}`
      : '';

  useEffect(() => {
    let active = true;
    if (!controllerUrl) {
      setQrUrl(null);
      return;
    }
    QRCode.toDataURL(controllerUrl, { width: 180, margin: 1 })
      .then((url) => { if (active) setQrUrl(url); })
      .catch(() => { if (active) setQrUrl(null); });
    return () => { active = false; };
  }, [controllerUrl]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, border: 'none', padding: 0 }}>Mobile Control Tower</h2>
          <button className="small" onClick={onClose}>Close</button>
        </div>

        <div className="pair-body">
          {socketStatus === 'connected' && pairingToken ? (
            <>
              <p className="muted" style={{ margin: '8px 0' }}>
                Scan this QR code with your phone (same Wi-Fi/hotspot) or open the URL below:
              </p>
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt={`QR code for TideWatch session ${pairingToken}`}
                  style={{ borderRadius: 10, background: '#fff', padding: 6, margin: '8px auto', display: 'block' }}
                />
              )}
              <div className="token-box">{pairingToken}</div>
              <div className="muted" style={{ fontSize: 11, wordBreak: 'break-all', marginTop: 6 }}>
                Session: {sessionId}<br />
                URL: <a href={controllerUrl} target="_blank" rel="noreferrer">{controllerUrl}</a>
              </div>
            </>
          ) : (
            <>
              <p className="muted" style={{ margin: '10px 0', lineHeight: 1.5 }}>
                Status: <strong>{socketStatus}</strong>.
                {socketStatus === 'standalone'
                  ? ' No Socket.IO backend is configured on this static host.'
                  : ' Unable to reach the Socket.IO server right now.'}
              </p>
              <p className="muted" style={{ fontSize: 12, lineHeight: 1.5 }}>
                To pair a phone locally:
                <br />1. Run <code>npm run dev</code> (starts frontend :5173 + backend :5000).
                <br />2. Open <code>http://localhost:5173</code> on desktop.
                <br />3. Open <code>http://&lt;YOUR-LAN-IP&gt;:5000/controller</code> on your phone and enter the 6-char token.
              </p>
            </>
          )}
          <div className="muted" style={{ marginTop: 10, fontSize: 11, borderTop: '1px solid rgba(96,165,250,0.2)', paddingTop: 8 }}>
            Optional ESP32 beacon: <strong>{hardwareConnected ? 'Connected' : 'Software fallback active'}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
