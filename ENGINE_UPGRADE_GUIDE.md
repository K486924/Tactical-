# Tactical Ops — Engine Upgrade Notes

This document records the practical use of the four engine/tool references selected for the Three.js version of Tactical Ops.

## Current implementation

### Terrain3D concepts — implemented as native Three.js terrain
- Added the **Operation Redline — Highland FOB** map.
- The map uses a subdivided heightfield mesh with rolling ridges, a shallow central ravine and elevation changes.
- Spawn points, training dummies, supply crates and ground queries use the terrain height.
- The map has three approaches, split FOB structures, containers, trench segments and an overwatch position.
- Terrain3D itself is a Godot GDExtension and is not loaded into this browser game.

### Recast Navigation concepts — lightweight A* fallback implemented
- A tiled 4 m walkability grid is generated from the current map's solid collision boxes.
- Bots use A* when their target is blocked by geometry, rather than always walking straight into the obstacle.
- Diagonal corner cutting is prevented and steep height transitions are discouraged.
- This is a small native JavaScript navigation layer inspired by Recast/Detour; it is **not** the Recast Navigation WASM runtime.
- Dynamic shields are still handled by the existing collision solver, not baked into the navigation grid.

## Not yet integrated

### Jolt Physics.js
Repository: https://github.com/jrouwe/JoltPhysics.js

Jolt's WASM runtime is a viable browser option, but replacing the current collision solver in one pass would risk movement, hit detection, shields, grenades and host-authoritative multiplayer. A future integration should start behind an optional physics adapter, with the existing solver as a fallback. It must be tested on Android for memory and frame-time impact before becoming the default.

### EffekseerForWeb
Repository: https://github.com/effekseer/EffekseerForWeb

EffekseerForWeb requires its JavaScript runtime, backend-specific WASM files and effect assets such as `.efkefc`. These must be hosted with the PWA and loaded with a managed lifecycle. It must also be integrated into the existing Three.js WebGL render sequence without corrupting renderer state. The current procedural muzzle, impact, smoke and explosion effects remain active until that runtime is properly packaged and tested.

## Compatibility rules

- Keep the current Three.js renderer and single-page game architecture.
- Do not replace PeerJS, weapon damage, raycasting, shields, loadouts or match logic as part of a physics/effects experiment.
- Do not enable WASM multithreading by default; browser isolation headers and mobile support need verification.
- Keep all optional engine integrations fail-soft so the game remains playable if a runtime fails to load.

## Verification performed for the terrain/navigation update

- Latest `index.html` fetched again from the main branch after the commit.
- JavaScript syntax compilation passed.
- A synthetic A* test confirmed a bot route detours around a blocking wall.
- No Android browser, touch-control, multiplayer or full visual runtime test has been performed in this update.
