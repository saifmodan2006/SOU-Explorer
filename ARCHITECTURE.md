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

src/guidance.ts connects the player and destination to visible nodes of the route graph in data/campus-layout.json. Edges are tested at 12.5 cm intervals against the same solids as the player. Dijkstra selects the lowest distance and the renderer animates a single batch of teal trail markers. The 152 tour links have no routing role.

The supplied Microsoft layer is preserved in the 2D selector. The 3D map drops seven road conflicts and the walk scene further excludes outlines overlapping the model buffer. These regional meshes have no collision or campus ownership assignments. The campus model uses custom Three.js instancing and substepped movement from the original application.

## Walkable experience

The campus model uses metres from the map pin, the same origin as the regional footprints. Positions follow those footprints, but block identities and heights are estimates.

- src/stops.ts defines the public scene keys and game viewpoints. Eighteen stops include three different perspectives on the Block E courtyard. The 67 additional choices are separate room or facility studies. Every key must match src/directory.ts.
- src/campus.ts holds the geometry kit, room interiors and collision. Repeated forms are batched with InstancedMesh. Outdoor collision uses walkable polygons and rotated rectangles in a 6 m grid. Only the selected space is built.
- src/terrain.ts gives the ground height everywhere: the dip at the junction, the slope to the plaza and the steps by Block D. Geometry, planting, people, the camera and the route trail all read it.
- src/interiors.ts defines the finish, lighting, windows, posters and occupancy for each kind of room.
- src/CampusPlan.tsx draws the labelled plan used by the mini-map, the locations map and the 2D map.
- src/grounds.ts builds the outdoor campus: blocks, gate, lane, plaza, aircraft, sculpture, food court and neighbours.
- src/materials.ts loads the photo textures, maps them at world scale and divides them by their mean colour so each instance keeps its own tint. Its night uniform lights the windows.
- src/nature.ts builds trees, palms and potted plants from alpha-masked leaves that sway in the vertex shader.
- src/sky.ts sets the HDR sky, sun direction, tone mapping and the software-renderer check. CPU-rendered PCs get no shadows or antialiasing and fewer pixels.
- data/university.json and src/directory.ts supply facts, floor guides and room descriptions. Each entry names its source.
- src/Walk.tsx owns camera, joystick, keyboard, adaptive resolution, shadow refresh, mesh detail visibility, simulated movement and teardown. The name of the nearest illustrative stop determines the official-view link. Position checks use a player radius and substeps to limit tunneling. The camera shortens its distance near obstacles. Jump height uses constant gravity. Collisions remain horizontal. Ground height comes from src/terrain.ts. The exit door in a room leads outside. Other stairs and doorways are decorative.
- src/student.ts builds twelve people from one jointed body. Walkers are animated. Seated and standing people are baked into one mesh each. No character assets are downloaded.
- src/walk.css styles the in-game controls and src/landing.css the landing page. Changes to exterior geometry must also update the local schematic and spawn tests.

