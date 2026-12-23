# Asset Licensing — TideWatch

## Rule
Never commit an asset without recording: source URL, author, licence, attribution requirement, and commercial-use permission. Unlicensed or fabricated asset references are prohibited.

## Approved sources
| Source | Typical licence | Notes |
|---|---|---|
| Poly Haven | CC0 | Commercial use allowed, no attribution required |
| ambientCG | CC0 | PBR textures |
| Quaternius | varies per pack | Check pack licence |
| Kenney | varies per pack | Check pack licence |
| Sketchfab | per-model | Check individual model |
| Mixamo | per terms | Check animation terms |

## Asset registry
`assets/manifests/assets.json` and `assets/manifests/licences.json` must be kept in sync with `assets/`.

## Processing pipeline
1. Research agent finds candidate asset + licence.
2. Architect agent approves licence compatibility.
3. Download to `assets/<category>/` (never overwrite originals).
4. Inspect in Blender; optimise geometry/textures; export GLB/GLTF.
5. Add manifest entry (source, licence, author, format, dimensions, optimised status).
6. Load in game; visual QA passes.

## Disallowed
- Assets with unknown/missing licence.
- "Fair use" claims for commercial game assets.
- Ripped game models.
