# Performance Audit Skill

Purpose: Keep TideWatch at 60 FPS on capable desktops, 30 FPS fallback on low-end.

Procedures:
1. Profile with Chrome DevTools Performance panel; target <16.6ms frame budget.
2. Avoid React state updates inside the game loop (use refs/Zustand mutable store).
3. ManualChunks for three bundle (vite.config.ts); lazy-load nonessential assets.
4. Optimise GLB geometry/texture sizes; ocean plane 70x70 segments max.
5. Test on integrated graphics and ordinary Android; enable lower graphics quality if needed.

Commands:
- `npm run build` + `npm run preview` (port 5173).
- Chrome DevTools -> Performance -> record gameplay.

Acceptance criteria:
- Stable ~60 FPS desktop; no blocking AI calls in game loop; graceful degradation when optional devices absent.
