/**
 * InputManager — unified input normalization.
 * All providers (keyboard, webcam, mobile, hardware) emit GameInput objects that
 * are translated into canonical game actions via the action map.
 */

import type { GameInput } from '@tidewatch/shared-types';

export type GameAction =
  | 'move_left' | 'move_right' | 'move_forward' | 'move_backward'
  | 'select_target' | 'rescue_alert' | 'throw_float' | 'pause'
  | 'god_toggle' | 'god_weather' | 'god_wave' | 'god_wind';

export interface ActionMap {
  keyboard: Record<string, GameAction>;
  webcam: Record<string, GameAction>;
  mobile: Record<string, GameAction>;
  hardware: Record<string, GameAction>;
}

export const DEFAULT_ACTION_MAP: ActionMap = {
  keyboard: {
    ArrowLeft: 'move_left',
    ArrowRight: 'move_right',
    ArrowUp: 'move_forward',
    ArrowDown: 'move_backward',
    KeyA: 'move_left',
    KeyD: 'move_right',
    KeyW: 'move_forward',
    KeyS: 'move_backward',
    Space: 'throw_float',
    KeyE: 'select_target',
    KeyF: 'rescue_alert',
    KeyG: 'god_toggle',
    Escape: 'pause'
  },
  webcam: {
    lean_left: 'move_left',
    lean_right: 'move_right',
    paddle: 'move_forward',
    both_hands_raised: 'rescue_alert',
    point: 'select_target',
    throw_gesture: 'throw_float',
    stand_neutral: 'move_forward'
  },
  mobile: {
    tilt_left: 'move_left',
    tilt_right: 'move_right',
    joystick_forward: 'move_forward',
    sos_button: 'rescue_alert',
    action_button: 'throw_float',
    touch_select: 'select_target'
  },
  hardware: {
    sos_button: 'rescue_alert',
    led_ack: 'select_target'
  }
};

export function inputToAction(input: GameInput, actionMap: ActionMap = DEFAULT_ACTION_MAP): GameAction | null {
  const sourceMap = actionMap[input.source];
  if (!sourceMap) return null;
  return sourceMap[input.action] ?? null;
}

export function actionToDelta(action: GameAction, value: number): { dx: number; dy: number; dz: number } {
  const speed = Math.abs(value) > 0 ? 1 : 0;
  const sign = value >= 0 ? 1 : -1;
  switch (action) {
    case 'move_left': return { dx: -speed * sign, dy: 0, dz: 0 };
    case 'move_right': return { dx: speed * sign, dy: 0, dz: 0 };
    case 'move_forward': return { dx: 0, dy: 0, dz: -speed * sign };
    case 'move_backward': return { dx: 0, dy: 0, dz: speed * sign };
    default: return { dx: 0, dy: 0, dz: 0 };
  }
}
