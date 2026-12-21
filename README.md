# Before It Cools — UI & Mechanics Architecture

This project is organized by **responsibility** (`map`, `player`, `camera`, `ui`, and `game`), with shared plain data contracts in `src/types.ts` and a single orchestrator (`src/game/session.ts`) in the middle.

---

## Folder Layout

```text
src/
├── types.ts              # Plain data contracts & ports (no classes, no logic)
├── main.ts               # Composition root: DOM lookup, dependency injection & rAF loop
├── style.css             # Fullscreen canvas & retro HUD overlay styling
├── game/
│   └── session.ts        # Central orchestrator: ticks simulation & triggers rendering
├── map/
│   ├── data.ts           # Plain 3D city definition (roads, sidewalks, buildings, props)
│   └── renderer.ts       # Builds & exposes GPU meshes for the city map
├── player/
│   ├── controls.ts       # Keyboard (AZERTY/QWERTY-safe) + Pointer Lock mouse input
│   ├── physics.ts        # Scooter movement, steering, collisions, curbs & speed bumps
│   └── renderer.ts       # Builds & draws the 3D Vespa scooter, courier & exhaust puffs
├── camera/
│   └── camera.ts         # 360° GTA-style orbit camera, auto-follow & wall spring-arm
└── ui/
    ├── hud.ts            # DOM HUD overlay adapter (controls hint & pointer-lock state)
    ├── scene.ts          # WebGL scene renderer (shaders, matrices, draws map & player)
    ├── gl.ts             # Minimal WebGL, mat4 math & MeshBuilder helpers
    └── textures.ts       # Procedural pixel-art TextureAtlas generator
```

---

## What Each File Does

### Contracts & Entry Point
- **`src/types.ts`**: Defines all plain interfaces (`MapData`, `PlayerState`, `CameraState`, `MovementInput`) and ports (`InputPort`, `HudView`, `SceneRenderer`). Every module depends on these shapes instead of concrete implementations.
- **`src/main.ts`**: Grabs `#game-canvas` and `#controls-hint` from the DOM, creates the initial `player` and `camera` state, instantiates `input`, `hud`, and `renderer`, injects them into `createGameSession(...)`, and runs the `requestAnimationFrame` loop.

### Central Orchestrator
- **`src/game/session.ts`**: Exposes `createGameSession({ map, player, camera, input, hud, renderer })`. It does not load assets or touch the DOM directly; it simply coordinates each frame's `update(dt)` and `render(dt)` calls and `destroy()` cleanup.

### Map Group (`src/map/`)
- **`src/map/data.ts`**: Holds the plain `mapData` object (playable bounds, road coordinates, raised sidewalks, buildings, speed bumps, greenery, lamps, spawn point) and `sampleGroundHeight(x, z, map)`.
- **`src/map/renderer.ts`**: Converts `MapData` into static and emissive WebGL meshes (`createMapView`)—asphalt, crosswalks, sandstone sidewalks, textured buildings with sloped/flat roofs, awnings, trees, and street lamps.

### Player Group (`src/player/`)
- **`src/player/controls.ts`**: Implements `InputPort` (`createPlayerControls`). Listens to `keydown`/`keyup` using physical `KeyboardEvent.code` (`KeyW`, `KeyA`, `KeyS`, `KeyD`, Arrow keys, `KeyC`, `KeyR`) so **both QWERTY and AZERTY** keyboards work out of the box, plus Pointer Lock mouse movement for 360° camera look.
- **`src/player/physics.ts`**: Pure simulation functions (`createInitialPlayer`, `resetPlayer`, `stepPlayer`) handling scooter acceleration, braking, reverse, steering, circle-vs-AABB building collisions with wall sliding, smooth sidewalk curb elevation, speed bump bounce, and visual lean/pitch.
- **`src/player/renderer.ts`**: Builds and draws (`createPlayerView`) the cream Vespa scooter, steerable front fork, spinning wheels, courier rider, delivery box, ground shadow, and speed-scaled exhaust puff particles.

### Camera Group (`src/camera/`)
- **`src/camera/camera.ts`**: Pure camera mechanics (`createInitialCamera`, `recenterCamera`, `resetCamera`, `stepCamera`, `computeCameraEye`). Supports free 360° mouse orbit, smooth auto-follow behind the scooter when driving without moving the mouse, and a 3D raycast spring-arm against buildings so the camera never clips inside walls.

### UI & Rendering Group (`src/ui/`)
- **`src/ui/hud.ts`**: Implements `HudView` (`createHudView`). Updates the `#controls-hint` overlay (`data-locked` attribute and `.cam-status` text) whenever pointer lock changes. Can be swapped for a richer HUD or canvas overlay without modifying `session.ts`.
- **`src/ui/scene.ts`**: Implements `SceneRenderer` (`createGameScene`). Compiles the WebGL shaders, sets up the retro 360p pixel-art viewport, computes the perspective/lookAt matrices via `computeCameraEye`, and draws the map (`map/renderer.ts`) followed by the player (`player/renderer.ts`).
- **`src/ui/gl.ts`**: Low-level WebGL buffer/shader helpers, 4x4 matrix math (`mat4Perspective`, `mat4LookAt`, etc.), and `MeshBuilder`.
- **`src/ui/textures.ts`**: Generates the procedural 64x64 pixel-art `TextureAtlas` (asphalt, brick walls, roof tiles, awnings, windows, foliage, cardboard box).

---

## Frame-by-Frame Flow

1. **Boot (`src/main.ts`)**
   - Looks up `#game-canvas` and `#controls-hint`.
   - Creates `player`, `camera`, `input`, `hud`, and `renderer`, then injects them into `createGameSession(...)`.
   - Starts the `requestAnimationFrame` loop.

2. **Simulation Tick (`session.update(dt)`)**
   - `input.consumeInput()` returns a snapshot of held keys (`forward`, `backward`, `left`, `right`), accumulated mouse deltas, and one-shot triggers (`recenterRequested`, `resetRequested`).
   - If `R` was pressed, `resetPlayer` and `resetCamera` restore spawn state and `renderer.resetEffects()` clears exhaust particles.
   - Otherwise:
     - If `C` was pressed, `recenterCamera` snaps the camera behind the scooter.
     - `stepPlayer(player, move, map, dt)` advances scooter position, heading, collisions, curb height, and lean/pitch.
     - `stepCamera(camera, player, move, map, dt)` updates 360° orbit yaw/pitch, auto-follow, and spring-arm distance.
   - `hud.render(player, camera)` syncs the `#controls-hint` UI overlay.

3. **Render Pass (`session.render(dt)`)**
   - `renderer.render(player, camera, dt)` asks `computeCameraEye(camera, player)` for the world-space eye and target positions.
   - Clears the WebGL frame, draws `mapView` (static & emissive city meshes), then draws `playerView` (scooter, courier & exhaust puffs).

---

## Controls

| Input | Action |
| --- | --- |
| `W` / `A` / `S` / `D` or Arrow keys (AZERTY `Z` / `Q` / `S` / `D` supported) | Ride, brake, reverse, and steer |
| Click canvas | Enable Pointer Lock (hides cursor for 360° mouse look) |
| `Esc` | Unlock cursor |
| `C` | Recenter camera behind scooter |
| `R` | Reset scooter and camera to spawn |
