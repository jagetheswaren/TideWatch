# Asset Catalog — TideWatch: God Simulation — Rescue Squad

## Directory layout
```
assets/
├── environments/   # beach, sand, dunes, cliffs
├── ocean/          # water surface, foam, wave effects
├── sky/            # skybox, clouds, sun
├── characters/     # lifeguard, swimmers, visitors
├── vehicles/       # rescue board, rescue boat
├── equipment/      # lifebuoy, rescue tube, first-aid kit
├── vegetation/     # palm trees, grass, plants
├── weather/        # clouds, rain, wind, lightning
├── animations/     # Mixamo GLB clips
├── textures/       # PBR materials (ambientCG, Poly Haven)
├── materials/
├── audio/          # ocean, wind, footsteps, alerts
├── particles/
├── ui/             # icons, maps, HUD, menus
└── manifests/
    ├── assets.json        # source, licence, author, format, dimensions
    └── licences.json      # per-asset licence + attribution
```

## Procurement policy
- Preferred: CC0 (Poly Haven, ambientCG) — commercial use, no attribution required.
- Other packs: verify licence per asset; record in `assets/manifests/licences.json`.
- No unlicensed or fabricated references.

## Pipeline
Run `node tools/asset-pipeline.js` to download approved CC0 samples and regenerate manifests. Approved assets are loaded by the game; missing textures fall back to procedural colours.

## Placeholder assets
Until models are downloaded, the game uses procedurally generated geometry (sand plane, animated ocean plane, simple player/swimmer meshes) so the game is fully playable without external assets.
