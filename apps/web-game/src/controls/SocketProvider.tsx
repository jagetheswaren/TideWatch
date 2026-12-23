/**
 * SocketProvider — connects the web game host to the Socket.IO backend and
 * bridges remote inputs (mobile, hardware) into the shared GameInput stream.
 *
 * When deployed statically (e.g., GitHub Pages) without VITE_SOCKET_URL set,
 * the game stays honestly in standalone mode instead of spamming failed connections.
 */

import { useEffect, useRef, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useWorldStore } from '../simulation/useWorldStore';
import { inputToAction, actionToDelta } from './InputManager';
import type { GameInput, GodCommand } from '@tidewatch/shared-types';

const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const CONFIGURED_SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || (IS_LOCALHOST ? 'http://localhost:5000' : '');

const REMOTE_MOVE_STEP = 1.1;

interface SocketProviderProps {
  enabled?: boolean;
}

export function SocketProvider({ enabled = true }: SocketProviderProps) {
  const socketRef = useRef<Socket | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const applyRemoteInput = useCallback((input: GameInput) => {
    const action = inputToAction(input);
    if (!action) return;
    const s = useWorldStore.getState();
    s.addInput(input);

    switch (action) {
      case 'god_toggle':
        s.setGodMode(!s.worldState.godMode);
        return;
      case 'select_target':
        s.selectNearestTarget();
        return;
      case 'rescue_alert':
        s.triggerRescueAlert();
        return;
      case 'throw_float':
        s.attemptThrowFloat();
        return;
      case 'pause':
        s.setPaused(!s.paused);
        return;
      default: {
        const { dx, dy, dz } = actionToDelta(action, input.value);
        if (dx !== 0 || dy !== 0 || dz !== 0) {
          s.movePlayer(dx * REMOTE_MOVE_STEP, dy, dz * REMOTE_MOVE_STEP);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled || !CONFIGURED_SOCKET_URL) {
      useWorldStore.getState().setSocketInfo('standalone', null, null);
      return;
    }

    const store = useWorldStore.getState();
    store.setSocketInfo('connecting', null, null);

    const socket = io(CONFIGURED_SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      timeout: 5000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('session:create', { playerName: 'Rescuer' }, (resp: any) => {
        if (resp?.sessionId) {
          sessionIdRef.current = resp.sessionId;
          useWorldStore.getState().setSocketInfo('connected', resp.sessionId, resp.pairingToken ?? null);
          useWorldStore.getState().addMessage(`Session ${resp.sessionId} ready. Pairing token: ${resp.pairingToken}`);
        }
      });
    });

    socket.on('connect_error', () => {
      useWorldStore.getState().setSocketInfo('disconnected', null, null);
    });

    socket.on('input:game', (input: GameInput) => {
      applyRemoteInput(input);
    });

    socket.on('god:command', (cmd: GodCommand) => {
      useWorldStore.getState().applyGodCommand(cmd);
    });

    socket.on('state:sync', (data: any) => {
      if (!sessionIdRef.current) return;
      const s = useWorldStore.getState();
      if (data.worldState) s.setWorldState(data.worldState);
      if (Array.isArray(data.npcs)) {
        data.npcs.forEach((npc: any) => {
          const exists = s.npcs.find((n) => n.id === npc.id);
          if (exists) s.updateNPC(exists.id, npc);
          else s.addNPC(npc);
        });
      }
      if (data.mission) s.setMission(data.mission);
    });

    socket.on('hardware:status', (data: any) => {
      const connected = Boolean(data?.connected);
      useWorldStore.getState().setHardwareConnected(connected);
      useWorldStore.getState().addMessage(
        connected ? 'ESP32 hardware connected.' : 'ESP32 hardware disconnected (software fallback active).'
      );
    });

    socket.on('disconnect', () => {
      sessionIdRef.current = null;
      useWorldStore.getState().setSocketInfo('disconnected', null, null);
      useWorldStore.getState().addMessage('Backend disconnected — keyboard controls remain active.');
    });

    const api = {
      sendInput: (input: GameInput) => {
        if (socket.connected && sessionIdRef.current) socket.emit('input:game', input);
      },
      getSessionId: () => sessionIdRef.current,
      getSocket: () => socket,
      getServerUrl: () => CONFIGURED_SOCKET_URL,
      sendGodCommand: (cmd: GodCommand) => {
        if (socket.connected && sessionIdRef.current) socket.emit('god:command', cmd);
      },
      reportHardware: (connected: boolean) => {
        if (socket.connected && sessionIdRef.current) socket.emit('hardware:status', { connected });
      }
    };
    (window as any).__TIDEWATCH_SOCKET__ = api;

    return () => {
      socket.disconnect();
      socketRef.current = null;
      sessionIdRef.current = null;
      delete (window as any).__TIDEWATCH_SOCKET__;
    };
  }, [enabled, applyRemoteInput]);

  return null;
}
