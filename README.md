<img src="public/logo.svg" alt="Before It Cools" width="140">

# Before It Cools

A small 3D delivery game in the browser. You ride a scooter through a city, between shops, houses and the countryside.

![The game](public/screenshot.jpg)

## Start the game

```bash
npm install
npm run dev
```

Then open the address shown in the terminal.

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrows | Ride (`Z` `Q` `S` `D` on a French keyboard) |
| Click, then mouse | Look around |
| Mouse wheel | Zoom |
| `C` | Camera back behind the rider |
| `R` | Restart |
| `M` | Open or close the big map. `Esc` also closes it |
| `O`, or the button at the top right | Open or close the settings. `Esc` also closes them |
| Hold `E` in a purple circle | Pick up or deliver the order |
| Click on the big map | Show the shortest path to this road, store or house, until you arrive. A new click replaces it, and a click on the same waypoint removes it |

## The main idea

The city is a **text drawing** in [src/map/layout.ts](src/map/layout.ts). Each character is one tile of 10 × 10 meters:

```
'mbbK#bbbbD#Fbbb#bbbG#Tppp#bbbm'     #  road    b  building    K D F G T  shops
'mbbb#bbbbb#bbbb#bbbb#popp#bbbm'     p  park    o  fountain    m    mountain
```

The 3D city, the minimap and the road graph are all built from this text. Change one letter and all three follow, so they can never disagree.

## What each file does

| File | Role |
| --- | --- |
| [index.html](index.html) | The page: the game canvas, the tips, the points, the current order, the minimap frame, the settings button and panel, the loading screen |
| [src/main.ts](src/main.ts) | **The game loop**: calls the update functions, about 60 times per second. **The deliveries**: `startDelivery`, and the points of the player (`playerPoints`) |
| [src/scene.ts](src/scene.ts) | The 3D stage: scene, renderer, sun, sky, fog |
| [src/player.ts](src/player.ts) | The rider: keyboard, collisions, movement |
| [src/rider.ts](src/rider.ts) | The 3D model of the rider and the scooter |
| [src/smoke.ts](src/smoke.ts) | The smoke of the exhaust pipe |
| [src/sound.ts](src/sound.ts) | **All the sounds**: the engine, the bumps, the deliveries, the clicks. The other files only call its functions |
| [src/shapes.ts](src/shapes.ts) | Helpers to build our own 3D models from boxes, balls and rods |
| [src/camera.ts](src/camera.ts) | The camera that follows the rider |
| **src/map/** | |
| [layout.ts](src/map/layout.ts) | **The city plan** (the text drawing) and the list of tiles |
| [shops.ts](src/map/shops.ts) | The shops: what they sell and how they look |
| [shop-buildings.ts](src/map/shop-buildings.ts) | The 6 kinds of shop buildings and the giant food on the roofs |
| [signs.ts](src/map/signs.ts) | The neon signs and the hanging signs |
| [villas.ts](src/map/villas.ts) | The villas: house, garden, fence and automatic gate |
| [graph.ts](src/map/graph.ts) | The road graph (nodes and edges), ready for pathfinding |
| [location.data.ts](src/map/location.data.ts) | **The data for the pathfinding**: nodes, edges, stores and house doors, each with a getter |
| [pathDataTypes.ts](src/map/pathDataTypes.ts) | The types of the pathfinding: what the algorithm receives and what it gives back |
| [dijkstra.ts](src/map/dijkstra.ts) | **Dijkstra's algorithm**, as in the course: the distance and the parent of each node |
| [priorityQueue.ts](src/map/priorityQueue.ts) | The priority queue of Dijkstra (a binary heap): the closest node comes out first |
| [models.ts](src/map/models.ts) | Loads the 3D files of `public/models` |
| [city.ts](src/map/city.ts) | Builds the 3D city from the tiles, once, at the start |
| [life.ts](src/map/life.ts) | What moves in the city: traffic, gates, signs, windmills, clouds |
| **src/deliveries/** | |
| [deliveryTypes.ts](src/deliveries/deliveryTypes.ts) | The types: `Delivery` (store, item, house) and `DeliveryState` (`not_picked` or `picked`) |
| [createDelivery.ts](src/deliveries/createDelivery.ts) | Makes a random delivery: an item from a store, to a house |
| [meetingPoint.ts](src/deliveries/meetingPoint.ts) | The person at the door, the purple circle and the floating E. `meetPersonAt` waits until the player has held `E` |
| [person.ts](src/deliveries/person.ts) | The 3D model of the person, with or without a package. `setOpacity` makes them fade out |
| [confetti.ts](src/deliveries/confetti.ts) | The celebration when an order is delivered |
| **src/hud/** | |
| [deliveryStatsHud.ts](src/hud/deliveryStatsHud.ts) | What to do now, at the top left: pick up, deliver, or wait for the next delivery |
| [pointsHud.ts](src/hud/pointsHud.ts) | The points, next to the settings button. The number goes up one by one |
| [minimap.ts](src/hud/minimap.ts) | The minimap and the big map (`M`): the city picture, the rider, the private routing (`startPrivateRouting`, `cancelPrivateRouting`) and the external routing (`startExternalRouting`, `cancelExternalRouting`) |
| [mapOverlay.ts](src/hud/mapOverlay.ts) | **What is drawn on the maps**: the roads, the stores and the houses, the yellow path and the waypoint. It also makes the full graph (roads + doors) and finds the closest node to a point |
| [settings.ts](src/hud/settings.ts) | The settings (`O`): choose what the maps show: all nodes and edges, the same without the road nodes, or no graph (`setMapDetails` in `minimap.ts`), the sound (`setSoundOn` in `sound.ts`), and the tips (`hideTips` in `tips.ts`) |
| [tips.ts](src/hud/tips.ts) | The "click to look around" line, and `hideTips` |

## Who uses what

An arrow means "is used by": `player → camera` means that `camera.ts` imports `player.ts`. To keep the picture readable, `scene.ts` is not drawn: almost every file uses it. `sound.ts` is not drawn either: it uses no other file, and it is used by `main.ts`, `player.ts`, `life.ts`, `meetingPoint.ts`, `minimap.ts`, `pointsHud.ts` and `settings.ts`.

```mermaid
flowchart BT
  layout["map/layout.ts<br/>city plan"] --> shops["map/shops.ts"] & roads["map/graph.ts<br/>nodes + edges"] & city["map/city.ts"] & player["player.ts"] & minimap["hud/minimap.ts"]
  shops --> city & minimap & signs & buildings
  shapes["shapes.ts"] --> rider["rider.ts"] & signs["map/signs.ts"] & buildings["map/shop-buildings.ts"] & villas["map/villas.ts"]
  signs --> buildings
  buildings & villas --> city
  rider --> player
  models["map/models.ts"] --> city & life["map/life.ts"]
  roads --> life
  layout & roads & shops & villas --> locations["map/location.data.ts<br/>data for the pathfinding"]
  locations --> overlay["hud/mapOverlay.ts<br/>graph, doors, path, waypoint"]
  overlay --> minimap & settings
  roads --> pathTypes["map/pathDataTypes.ts<br/>types only"] & overlay & minimap
  pathTypes --> overlay & minimap
  pathTypes & queue["map/priorityQueue.ts"] --> dijkstra["map/dijkstra.ts"]
  dijkstra --> minimap
  city --> player & life & camera["camera.ts"]
  player --> camera & life & minimap & main["main.ts"] & smoke["smoke.ts"]
  camera --> minimap & main
  smoke --> main
  life --> main
  minimap --> main & settings["hud/settings.ts"]
  settings --> main
  tips["hud/tips.ts"] --> main & settings
  deliveryTypes["deliveries/deliveryTypes.ts<br/>types only"] --> create["deliveries/createDelivery.ts<br/>random order"] & statsHud["hud/deliveryStatsHud.ts<br/>what to do now"] & main
  shops & locations --> create & deliveryTypes
  shapes --> person["deliveries/person.ts"]
  person & player & locations & layout --> meeting["deliveries/meetingPoint.ts<br/>person, circle, E"]
  create & meeting & confetti["deliveries/confetti.ts"] --> main
  statsHud & pointsHud["hud/pointsHud.ts<br/>points"] --> main
```

Imports only go in one direction. For example the camera knows the player, but the player does not know the camera.

**The deliveries and their HUD.** The files of `src/deliveries/` and the two HUD files do not know each other. Only `main.ts` knows them all, and `startDelivery` calls them in the right order. Here, an arrow means "calls":

```mermaid
flowchart LR
  start["startDelivery()<br/>in main.ts"]
  start -->|"1. new order"| create["createDelivery()"]
  start -->|"2. pick up, then deliver"| stats["deliveryStatsHud.ts<br/>showDelivery()"]
  start -->|"3. purple path to the door"| routing["minimap.ts<br/>startExternalRouting()"]
  start -->|"4. wait until E is held"| meeting["meetingPoint.ts<br/>meetPersonAt()"]
  start -->|"5. delivered"| confetti["confetti.ts<br/>throwConfetti()"]
  start -->|"6. new total"| points["pointsHud.ts<br/>showPoints()"]
  start -->|"7. again, after 15 to 20 seconds"| start
```

Steps 2 to 4 are done twice: for the store, then for the house. The HUD files never calculate anything: `main.ts` keeps `playerPoints` and gives the value to `showPoints`.

## How data passes

**Rule: if there is only one of it, import it. If the value changes at each call, pass it as a parameter.**

- There is one player, one camera, one scene and one city. Each one is created in its own file and exported. Other files import it: `import { player } from './player'`.
- `dt` (the time since the last frame) is different at each frame, so it is a parameter: `updatePlayer(dt)`.

At each frame, [main.ts](src/main.ts) does this, always in the same order:

```mermaid
sequenceDiagram
  participant main
  participant player
  participant smoke
  participant life
  participant meetingPoint
  participant confetti
  participant camera
  participant minimap
  participant mapOverlay
  participant renderer
  loop about 60 times per second
    main->>player: updatePlayer(dt)
    Note over player: reads the keys, moves, stops at walls
    main->>smoke: updateSmoke(dt)
    Note over smoke: reads player, adds puffs behind the scooter
    main->>life: updateLife(dt)
    Note over life: reads player, moves cars and gates
    main->>meetingPoint: updateMeetingPoint(dt)
    Note over meetingPoint: reads player and the key E, fills the border
    main->>confetti: updateConfetti(dt)
    main->>camera: updateCamera(dt)
    Note over camera: reads player, follows them
    main->>minimap: updateMinimap()
    Note over minimap: reads player and the camera angle
    minimap->>mapOverlay: drawMapOverlay(pen, rotation, routes, details)
    Note over mapOverlay: draws the graph, the doors, the path and the waypoint
    main->>renderer: render(scene, camera)
  end
```

A click on the big map starts a second loop, next to the game loop: the private routing in `minimap.ts`. At each frame, it finds the closest node to the rider and calls `dijkstra()`. The graph contains the roads and also the doors of the stores and the houses, so the path can go to a door. The yellow path is drawn from the table that Dijkstra returns. The loop stops when the rider arrives, when there is a new click (a click on the same waypoint only removes it), or when no road goes to the destination.

The external routing does the same with a purple path, but another file starts it: `startExternalRouting(playerPosition, destination)`. It returns a promise: `true` when the rider arrives, `false` when it is cancelled or replaced before, or when no road goes there. After the arrival, the waypoint stays until `cancelExternalRouting()` or a new request. The private and the external routing can be on the map together.

The deliveries are also next to the game loop. `startDelivery` in `main.ts` makes a random delivery, starts the external routing to the store, and waits for `meetPersonAt`. After the pick up, it does the same with the house. Then it adds 10 to 30 points, and throws the confetti, and calls itself again after 15 to 20 seconds.

Keys that do only one thing are handled by the file they belong to: `M` in `minimap.ts`, `O` in `settings.ts`, `E` in `meetingPoint.ts`, `C` in `camera.ts`, `R` in `player.ts` (and `camera.ts`, which goes back behind the rider).

## What the libraries do for us

| Library | What we do not have to write |
| --- | --- |
| [three](https://threejs.org) | Drawing in 3D, lights, shadows, sky, loading models |
| three `Octree` and `Capsule` | Collisions: walls, bridges and speed bumps |
| [camera-controls](https://github.com/yomotsu/camera-controls) | Mouse look, zoom, smooth moves, camera that stays out of walls |

## How to change things

- **Change the city:** edit the letters in `layout.ts`. All lines must have the same length. Keep one `@` (start) and one letter per shop.
- **Add a shop:** put a new letter in `layout.ts`, then add the shop in `shops.ts` with `findTile('X')`. Its `look` chooses the building, the colors and the signs.
- **Add a villa:** draw a rectangle of `v` in `layout.ts`, and put one `V` next to a road: this is the gate. The rectangle needs at least 2 rows and 3 columns.
- **Add a 3D model:** put the `.glb` file in `public/models`, add its name to `MODEL_NAMES` in `models.ts`, then use `place()` in `city.ts`.
- **Change a sound:** put an `.ogg` file in `public/sounds`, then use it in `sound.ts`. The volumes are there too.
- **Make the scooter faster:** change the constants at the top of `player.ts`.
- **Change the deliveries:** the points and the waiting time are in `startDelivery` in `main.ts`. The time to hold `E` and the size of the circle are at the top of `meetingPoint.ts`.
- **Find a path:** call `dijkstra({ nodes: getNodes(), edges: getEdges() }, { currentLocation: store.nodeId, destinationLocation: house.nodeId })`, then follow the parents in the table, from the destination back to the start. The cost of an edge is `initialCost`, in meters.

## Why cars never drive into each other

The road is cut in places, and there is never more than one car in a place. Before a car drives to the next place, it must reserve it. If the place is taken, the car waits. See `placeAt` and `chooseNextRoad` in [life.ts](src/map/life.ts).

## Credits

The rider, the scooter, the shops, the signs, the villas and the logo are made in this project. The other 3D models are free (CC0): [KayKit City Builder Bits](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) and [Medieval Hexagon Pack](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) by Kay Lousberg, and models from the [Starter Kits](https://github.com/KenneyNL) by Kenney.

The files in `public/sounds` also come from the Starter Kits by Kenney (CC0). The tire sound is by [Landeplage](https://github.com/Landeplage) (CC0). The engine is a motorcycle recording from the [USC sound library](https://archive.org/details/SSE_Library_VEHICLES) (CC0), cut and softened. The bell, the victory and the points are made by our code.
