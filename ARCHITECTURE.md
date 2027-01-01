# Architecture

Vite builds a static React and TypeScript application. There is no backend and no first-party telemetry.

- src/main.tsx owns modes, search, modal and selected start view. The official frame loads in 360° mode or as a fallback and reloads on scene selection. Keyboard focus inside that frame belongs to Silver Oak.
- src/directory.ts stores names, categories, source URLs and the scene link builder. Categories aid lookup and imply no coordinates.
- src/geo.ts loads public/area.geojson and projects WGS84 coordinates to approximate local metres using an equirectangular approximation near Gota. X is east, positive Z is south.
- src/Area.tsx renders native SVG with pan and zoom. It needs no tile service or WebGL. The ground colour does not indicate land cover.
- src/World.tsx loads the orbit view on request. Three.js is shared with the title scene. OrbitControls, a capped pixel budget, static shadow map and redraw on changes limit GPU use. Renderer, observers, controls, geometry, materials and context are released on exit.
- src/model.ts extrudes outer rings into a merged mesh with edges. No holes exist in this snapshot. Future inner rings need extrusion support. Road widths and 8 m heights are symbolic. The geographic layer excludes invented landscaping. The separate illustrative campus uses procedural signs, instanced trees and distance-limited details.
- scripts/ processes geographic inputs. The browser also reads the supplied local coordinates directly from Silver-Oak-3D-Sources/gis/local-xz.json. Map and tour availability are independent.

## Routing and context

src/guidance.ts connects the player and destination to visible nodes along the central walking path. Edges are tested at 12.5 cm intervals against the same solids as the player. A half-metre grid searches for a connector from behind obstacles. Dijkstra selects the lowest distance and the renderer animates a single batch of teal trail markers. The 152 tour links have no routing role.

The supplied Microsoft layer is preserved in the 2D selector. The 3D map drops seven road conflicts and the walk scene further excludes outlines overlapping the model buffer. These regional meshes have no collision or campus ownership assignments. The gate-relative model uses custom Three.js instancing and substepped movement from the original application.

## Walkable experience

The campus model and regional footprint model are separate. The former uses a local scene coordinate system with the gate at the origin, increasing distance along negative Z and an estimated translation from the map pin in data/campus-layout.json. Do not convert its coordinates to GPS.

- src/stops.ts defines the public scene keys and game viewpoints. Thirteen stops include three different perspectives on the Block E courtyard. The 67 additional choices are separate room or facility studies. Every key must match src/directory.ts.
- src/campus.ts builds original procedural geometry. Repeated forms are batched by geometry and spatial band using InstancedMesh. A seeded sequence keeps the landscaping consistent. Text signs and paving are original canvas textures. Only the selected space is built. The footprint extrusion and guide labels live in src/model.ts and src/World.tsx.
- src/Walk.tsx owns camera, joystick, keyboard, adaptive resolution, shadow refresh, mesh detail visibility, simulated movement and teardown. The name of the nearest illustrative stop determines the official-view link. Position checks use axis-aligned boxes, a player radius and substeps to limit tunneling. The camera shortens its distance near obstacles. Jump height uses constant gravity. Collisions remain horizontal, so stairs and doorways are decorative.
- src/student.ts builds a jointed low-poly character with animated shoulders, knees and hips. No character assets are downloaded.
- src/walk.css styles the in-game controls and title scene. Changes to exterior geometry must also update the local schematic and spawn tests.

