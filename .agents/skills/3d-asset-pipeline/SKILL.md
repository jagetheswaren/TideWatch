# Asset Pipeline Skill

Purpose: Source, verify, download, optimise, and register 3D assets for TideWatch.

Procedures:
1. Research agent lists candidate assets (Poly Haven, ambientCG, Quaternius, Kenney, Sketchfab, Mixamo) with licences.
2. Verify licence permits intended use (CC0 preferred); record source/author/licence/attribution.
3. Download to `assets/<category>/`; never overwrite originals; keep raw + optimised copies.
4. Inspect in Blender; optimise geometry/textures; export GLB/GLTF.
5. Add manifest entry to `assets/manifests/assets.json` + `assets/manifests/licences.json`.
6. Load asset in game; visual QA passes.

Directory:
assets/{environments,characters,vehicles,equipment,vegetation,weather,animations,textures,materials,audio,particles,ui,manifests}

Commands:
- Node script `tools/asset-pipeline.js` downloads listed CC0 assets and writes manifests.
- Visual QA: load each GLB in the game scene.

Acceptance criteria:
- Every asset in assets/ has a manifest entry with licence.
- Every GLB loads without errors in the game.
