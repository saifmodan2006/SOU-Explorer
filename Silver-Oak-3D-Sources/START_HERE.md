# Silver Oak University • 3D campus prompt

Paste the instructions below into your coding agent. Attach the extracted folder or ZIP if the agent can read files.

## Build request

Build a working, unofficial 3D campus explorer for Silver Oak University, Gota Gam, Ahmedabad, Gujarat, India. Use https://ljcampus.vishvam.me/ for the idea of exploring a university in 3D. Create original code, UI and geometry. Inspect the repository, use its conventions and implement the app. For an empty repository use Vite, React, TypeScript and Three.js with React Three Fiber and Drei.

### Research the campus

Use the attached data if available. Load sources.json, places.json and tour.json first. Use https://silveroakuni.ac.in/contact and https://maps.app.goo.gl/vDJayrr7HZJDYmnd7 for the campus location. Use latitude 23.0903046 and longitude 72.5346378 as an approximate map origin. Find the gate visually. The campus pin is a different reference.

Open https://virtualtour.silveroakuni.ac.in/ in a browser that runs JavaScript. Inspect these views by their #media number or use the corresponding #media-name URL in tour.csv. Open each in a fresh tab if the player ignores a change in the URL fragment. Use the panorama names if the order changes. Start with the aerial view, then follow the suggested visual sequence. Camera jumps can skip physical space.

| View | Inspect | Link |
|---|---|---|
| v01 | Drone overview, roof volumes and relative heights | https://virtualtour.silveroakuni.ac.in/#media=1 |
| v78 | Entrance arch, road edge, parking and paving | https://virtualtour.silveroakuni.ac.in/#media=78 |
| v68 | Entry lane, shade, trees and wall | https://virtualtour.silveroakuni.ac.in/#media=68 |
| v69 | Junction toward the square and food court | https://virtualtour.silveroakuni.ac.in/#media=69 |
| v02 | Central plaza, Block E, aircraft display and seating | https://virtualtour.silveroakuni.ac.in/#media=2 |
| v06 | D entrance, steps and connecting passage | https://virtualtour.silveroakuni.ac.in/#media=6 |
| v04 | C passage, Royal Enfield and Fronius signs | https://virtualtour.silveroakuni.ac.in/#media=4 |
| v03 | A entrance and palms | https://virtualtour.silveroakuni.ac.in/#media=3 |
| v05 | B entrance and food court opposite | https://virtualtour.silveroakuni.ac.in/#media=5 |
| v58 | Covered canteen, stalls and seating | https://virtualtour.silveroakuni.ac.in/#media=58 |

Inspect https://silveroakuni.ac.in/reels for the approach, Block E and amenities. Look at reference/tree-plaza.jpg and reference/tree-detail.jpg for the cream tree sculpture, raised planter, patterned benches and tall block with dark recessed windows. Use the warm beige, ivory and tan façades seen in the tour and these 2026 photos. The older red and charcoal brochure is historical. Page 12 of the prospectus in sources.json is a city approach map only.

### Model and test

1. Sketch an editable plan first. Use gis/local-xz.json for metre coordinates with +X east, +Y up, +Z south. The GeoJSON files contain the same data in [longitude, latitude] order. Use one representation. Keep candidate footprints as optional context until cross-checked. Never assign every nearby building to Silver Oak. Separate grouped roofs where the tour shows a lane. Leave room for the central court. Compare aerial and ground views before setting block labels.
2. Store hand-placed buildings, dimensions, yaw, landmark positions and walkable paths in an editable JSON file. Mark each entry as sourced, inferred or estimated and record its source. No survey heights are available. Start with 3.3 m per visible storey as a configurable estimate. Maintain a separate walking graph. Review the seven footprint conflicts listed in DATA.md. Keep private access tags. Never treat tour links as navigation distances.
3. Build the gate-to-plaza walk first. Add A, B, C, D, E and the canteen, then the tree sculpture, display aircraft, paving, lamps, steps, palms, benches, parked two-wheelers and roof panels. Model a convincing exterior before interiors. Use original geometry and materials. Add searchable information cards from places.json. Keep EA and EB as location labels until their geometry is clear. Leave the library floor unresolved. Keep the sports views separate until their site is established.
4. Add a start button, an orbit overview, walk mode with WASD and mouse look, touch movement and swipe look, collision detection, minimap, place search, clickable labels and a reset to the gate. Include an unobtrusive “Unofficial • Approximate campus model” note. Never present routes as real-world directions. Make the experience usable without live map APIs or hotlinking external media.
5. Instance repeated windows, plants and paving. Use lightweight shadows and responsive resolution. Check desktop and mobile layouts. Run the production build and tests, then launch the app. Verify a continuous walk from the gate to the plaza and on to each block, no wall crossings, correct labels, minimap orientation and reset. Fix failures. Deliver the running project, launch commands, credits, screenshots and a short list of geometry assumptions. Do not stop at a plan.
