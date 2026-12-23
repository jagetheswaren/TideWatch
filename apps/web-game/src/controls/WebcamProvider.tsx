/**
 * WebcamProvider — optional camera-based motion input provider.
 *
 * Design goals:
 *  - Webcam is OPTIONAL. Denied/missing camera => keyboard/mobile still work.
 *  - Lightweight frame-differencing detector maps motion to canonical GameInputs.
 *  - Properly stops all MediaStream tracks and cancels animation frames on unmount.
 */

import { useEffect, useRef } from 'react';
import { useWorldStore } from '../simulation/useWorldStore';
import { inputToAction, actionToDelta } from './InputManager';
import type { GameSource } from '@tidewatch/shared-types';

const GESTURE_COOLDOWN_MS = 650;

export function WebcamProvider({ enabled = false }: { enabled?: boolean }) {
  const animRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const prevGrayRef = useRef<Float32Array | null>(null);
  const lastGestureTimeRef = useRef<number>(0);

  useEffect(() => {
    const store = useWorldStore.getState();
    if (!enabled) {
      store.setWebcamStatus('off');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      store.setWebcamStatus('unavailable');
      store.addMessage('Camera API unavailable in this browser — keyboard/mobile remain active.');
      return;
    }

    let cancelled = false;
    const video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.muted = true;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;

    const processFrame = () => {
      if (cancelled) return;
      if (video.readyState >= 2) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, 320, 240);
          const frame = ctx.getImageData(0, 0, 320, 240).data;

          const w = 40;
          const h = 30;
          const sx = 320 / w;
          const sy = 240 / h;
          const gray = new Float32Array(w * h);
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = ((y * sy) | 0) * 320 * 4 + ((x * sx) | 0) * 4;
              gray[y * w + x] = 0.299 * frame[idx] + 0.587 * frame[idx + 1] + 0.114 * frame[idx + 2];
            }
          }

          const prev = prevGrayRef.current;
          if (prev) {
            let motion = 0;
            let leftMotion = 0;
            let rightMotion = 0;
            for (let i = 0; i < w * h; i++) {
              const d = Math.abs(gray[i] - prev[i]);
              motion += d;
              if ((i % w) < w / 2) leftMotion += d;
              else rightMotion += d;
            }
            motion /= w * h;
            leftMotion /= (w / 2) * h;
            rightMotion /= (w / 2) * h;

            const now = Date.now();
            if (motion > 12 && now - lastGestureTimeRef.current > GESTURE_COOLDOWN_MS) {
              const gestureAction =
                Math.abs(leftMotion - rightMotion) > 4
                  ? leftMotion > rightMotion
                    ? 'lean_left'
                    : 'lean_right'
                  : 'paddle';

              const input = {
                source: 'webcam' as GameSource,
                action: gestureAction,
                value: motion,
                timestamp: now
              };
              const s = useWorldStore.getState();
              s.addInput(input);
              const mapped = inputToAction(input);
              if (mapped) {
                const { dx, dy, dz } = actionToDelta(mapped, 1);
                s.movePlayer(dx * 1.6, dy, dz * 1.6);
              }
              lastGestureTimeRef.current = now;
            }
          }
          prevGrayRef.current = gray;
        }
      }
      animRef.current = requestAnimationFrame(processFrame);
    };

    (async () => {
      try {
        useWorldStore.getState().setWebcamStatus('requesting');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 320, height: 240 }
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play().catch(() => {});
        useWorldStore.getState().setWebcamStatus('active');
        useWorldStore.getState().addMessage('Webcam active — lean left/right or paddle to move.');
        animRef.current = requestAnimationFrame(processFrame);
      } catch {
        if (!cancelled) {
          useWorldStore.getState().setWebcamStatus('unavailable');
          useWorldStore.getState().addMessage('Camera unavailable or denied — keyboard/mobile remain active.');
        }
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      prevGrayRef.current = null;
      useWorldStore.getState().setWebcamStatus('off');
    };
  }, [enabled]);

  return null;
}
