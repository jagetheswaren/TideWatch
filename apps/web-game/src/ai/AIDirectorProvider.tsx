/**
 * AIDirectorProvider — ticks the local AI director each frame so adaptive
 * difficulty and safety feedback run continuously without blocking the loop.
 */

import { useEffect, useRef } from 'react';
import { useWorldStore } from '../simulation/useWorldStore';
import { aiDirector } from './director';

export function AIDirectorProvider({ enabled = true }: { enabled?: boolean }) {
  const lastMission = useRef<{ status: string | null } | null>({ status: null });

  useEffect(() => {
    if (!enabled) return;
    let raf: number;
    const loop = () => {
      const store = useWorldStore.getState();
      aiDirector.update(1 / 60, store.player?.health ?? 1, store.npcs, store.mission);

      // Detect mission completion -> generate safety tip (non-blocking)
      const mission = store.mission;
      if ((mission?.status === 'completed' || mission?.status === 'failed')
        && lastMission.current?.status !== mission.status) {
        aiDirector.onMissionEnd(mission, store.npcs).catch(() => { /* non-blocking */ });
        lastMission.current = { status: mission.status };
      } else if (!mission || mission.status === 'active') {
        lastMission.current = { status: mission?.status ?? null };
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  return null;
}
