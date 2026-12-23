# Three.js Development Skill

Purpose: Build and maintain the TideWatch 3D world (beach, ocean, sky, characters, camera).

Procedures:
1. Scene setup: `@react-three/fiber` Canvas, ambientLight + directionalLight, fog by visibility.
2. WorldScene: Sand plane, Ocean (animated plane with sine waves), Shore, Tower, RescueBoard, Player (group), Swimmer NPCs.
3. Camera: follows player in rescue mode; pulls back & high angle in God Mode.
4. Lighting/time: directionalLight position driven by timeOfDay; sky color interpolates day->sunset->night.
5. Replace procedural geometry with GLB/GLTF from `assets/` as they are approved.

Commands:
- `npm run dev` (web-game, port 5173)
- `npm run typecheck`
- `npm run build`

Acceptance criteria:
- Ocean animates; day/night lighting shifts; player moves with WASD; NPCs bob in water.
- GLB assets load from assets/ with manifest entries.
