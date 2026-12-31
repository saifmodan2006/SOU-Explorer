# Architecture

Vite builds a static React and TypeScript application. There is no backend and no first-party telemetry.

- src/main.tsx owns modes, search, modal and selected start view. The official frame loads in 360° mode or as a fallback and reloads on scene selection. Keyboard focus inside that frame belongs to Silver Oak.
- src/directory.ts stores names, categories, source URLs and the scene link builder. Categories aid lookup and imply no coordinates.
- src/geo.ts loads public/area.geojson and projects WGS84 coordinates to approximate local metres using an equirectangular approximation near Gota. X is east, positive Z is south.
- src/Area.tsx renders native SVG with pan and zoom. It needs no tile service or WebGL. The ground colour does not indicate land cover.
- src/World.tsx loads the orbit view on request. Three.js is shared with the title scene. OrbitControls, a capped pixel budget, static shadow map and redraw on changes limit GPU use. Renderer, observers, controls, geometry, materials and context are released on exit.
- src/model.ts extrudes outer rings into a merged mesh with edges. No holes exist in this snapshot. Future inner rings need extrusion support. Road widths and 8 m heights are symbolic. The geographic layer excludes invented landscaping. The separate illustrative campus uses procedural signs, instanced trees and distance-limited details.
- scripts/ processes geographic inputs. The browser reads one generated file. Map and tour availability are independent.

## Walkable experience

The campus model and regional footprint model are separate. The former uses a local scene coordinate system with the gate at the origin, increasing distance along negative Z and no georeferencing. Do not convert its coordinates to GPS.

- src/stops.ts defines the public scene keys and game viewpoints. Ten stops include two different perspectives on the Block E courtyard. The 67 additional choices are separate room or facility studies. Every key must match src/directory.ts.
- src/campus.ts builds original procedural geometry. Repeated forms are batched by geometry and spatial band using InstancedMesh. A seeded sequence keeps the landscaping consistent. Text signs and paving are original canvas textures. Only the selected space is built. The footprint extrusion and guide labels live in src/model.ts and src/World.tsx.
- src/Walk.tsx owns camera, joystick, keyboard, adaptive resolution, shadow refresh, mesh detail visibility, simulated movement and teardown. The name of the nearest illustrative stop determines the official-view link. Position checks use axis-aligned boxes, a player radius and substeps to limit tunneling. The camera shortens its distance near obstacles. This is horizontal movement on a level plane with no stairs or physical doorway transitions.
- src/student.ts builds a jointed low-poly character with animated shoulders, knees and hips. No character assets are downloaded.
- src/walk.css styles the in-game controls and title scene. Changes to exterior geometry must also update the local schematic and spawn tests.

