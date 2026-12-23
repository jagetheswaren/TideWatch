/**
 * KeyboardProvider — reads the physical keyboard and dispatches canonical
 * GameActions into the world store. Always-available base input.
 */

import { useEffect } from 'react';
import { useWorldStore } from '../simulation/useWorldStore';
import { inputToAction } from './InputManager';
import type { GameSource } from '@tidewatch/shared-types';

const PLAYER_SPEED = 11; // units per second

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function KeyboardProvider({ enabled = true }: { enabled?: boolean }) {
  useEffect(() => {
    if (!enabled) return;

    const keyState = new Set<string>();
    let lastTime = performance.now();
    let rafId = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return;
      const action = inputToAction({
        source: 'keyboard' as GameSource,
        action: e.code,
        value: 1,
        timestamp: performance.now()
      });
      if (!action) return;

      const s = useWorldStore.getState();

      if (action === 'god_toggle') {
        s.setGodMode(!s.worldState.godMode);
        e.preventDefault();
        return;
      }
      if (action === 'pause') {
        s.setPaused(!s.paused);
        s.addMessage(s.paused ? 'Resumed.' : 'Paused.');
        e.preventDefault();
        return;
      }
      if (action === 'select_target') {
        s.selectNearestTarget();
        e.preventDefault();
        return;
      }
      if (action === 'rescue_alert') {
        s.triggerRescueAlert();
        e.preventDefault();
        return;
      }
      if (action === 'throw_float') {
        s.attemptThrowFloat();
        e.preventDefault();
        return;
      }

      keyState.add(action);
      if (action.startsWith('move_')) e.preventDefault();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const action = inputToAction({
        source: 'keyboard' as GameSource,
        action: e.code,
        value: 0,
        timestamp: performance.now()
      });
      if (action) keyState.delete(action);
    };

    const onBlur = () => keyState.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const frame = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const s = useWorldStore.getState();
      if (s.player && !s.paused) {
        let dx = 0;
        let dz = 0;
        if (keyState.has('move_left')) dx -= 1;
        if (keyState.has('move_right')) dx += 1;
        if (keyState.has('move_forward')) dz -= 1;
        if (keyState.has('move_backward')) dz += 1;

        if (dx !== 0 || dz !== 0) {
          const len = Math.hypot(dx, dz);
          s.movePlayer((dx / len) * PLAYER_SPEED * dt, 0, (dz / len) * PLAYER_SPEED * dt);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [enabled]);

  return null;
}
