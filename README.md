# Silver Oak Campus 3D

[Explore the campus on GitHub Pages](https://saifmodan2006.github.io/SOU-Explorer/)

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge)](https://buymeacoffee.com/devbysaif) [![Buy Me a Chai](https://img.shields.io/badge/Buy%20Me%20a%20Chai-8B4513?style=for-the-badge)](https://www.buymeachai.in/saifmodan000)

Independent student project for Silver Oak University, Gota, Ahmedabad. No university endorsement is implied.

![SOU Explorer campus preview](SOU-Explorer.jpg)

The [Codex skills directory](.agents/skills/) contains 159 Three.js, Blender and animation skills with their original licenses and source revisions.

## Run locally

Use Node 24 and npm from the project root.

    npm install
    npm run dev

The supplied area snapshots are ready to use. Open the URL printed by Vite. Use npm run build and npm run preview for production testing. No account, API key, database or GIS software is required.

## Explore

Explore Campus starts a third-person Three.js walkthrough at the Main Gate. The landing page is a slow flight over the same model, with a search box that opens any block or room. Use WASD or arrows to move, Shift to run, Space to jump, drag to look and C or V, or the switch at the top right, to change between third-person, first-person and aerial cameras. Scroll to set the third-person distance. Turning left at the junction leads up the slope to Block E and the aircraft. R resets to the gate outdoors or the current room spawn. Escape opens pause settings. Choose graphics quality, outdoor day/night lighting or a two-minute cycle and optional wind audio. On touchscreens use the joystick and drag on the scene. The shirt button changes the avatar's jacket. Collision checks cover building volumes and major props.

- **Block floors** or E at a block lists what is on each floor, with buttons that step into the modelled rooms there. Links such as `#walk=Block%20D` or `#walk=Library` open the walkthrough at that place, so a location can be shared.
- **Locations** or M opens a searchable plan of 18 outdoor viewpoints and 67 separate studies, grouped by block. Select a block on the plan to list its rooms. Choose Route to follow moving teal markers to an exterior stop. The route distance is in simulated metres. Select the destination banner to cancel. Outside, or the exit door behind you in a room, returns to the last exterior stop. The mini-map follows the character in model coordinates.
- **Official view** opens a related university panorama. The aircraft display uses the Block E courtyard scene. Look around to locate the aircraft. The official viewer may ask about audio. Use the bottom selector or arrows to change the initial panorama. The chosen start cannot track subsequent movement inside the university's cross-origin frame.
- **3D Overview** supports orbit, pan and zoom. Select a label to walk at the corresponding location. Switch to Area map to view the geographic dataset in three dimensions.
- **2D Map** switches between the Overture snapshot and the supplied Microsoft outlines with OpenStreetMap roads. Tan segments in the Microsoft layer carry private access tags. Drag to pan, zoom with the buttons and select a footprint for provenance. Missing WebGL2 falls back to SVG.
- **Campus Directory** links to the original 78 published tour entries, relevant 3D studies, colleges and services. Main Drone View and Silver Oak link to the orbit view as their 3D equivalent.
- Close exits the explorer. On supporting browsers the expand control toggles fullscreen.

## Editable model

[Campus layout](data/campus-layout.json) defines facade centres, width and depth, heights, floor counts, rotations, landmark centres, walkable areas and the route graph. Units are metres from the map pin, with X east, Y up and Z south. [University data](data/university.json) holds the facts, block floor guides and room descriptions, each tied to a source. Edit [viewpoints](src/stops.ts) and [overview pins](src/World.tsx) together with layout changes. Keep the supplied Silver-Oak-3D-Sources folder alongside src. Run npm run build after edits.

[Gate](SOU-Walk.jpg) · [Route map](SOU-Map.jpg) · [Courtyard](SOU-Plaza.jpg) · [Aerial camera](SOU-Aerial.jpg) · [Mobile](SOU-Mobile.jpg) · [Night](SOU-Night.jpg)

## Accuracy

**From published sources:** building outlines and the service road (Microsoft footprints, OpenStreetMap), department and floor lists (directory boards in the official tour, the NAAC report and university pages) and the look of each place (official tour).

**Estimated:** which footprint is which block, heights (including the 1.5 m climb to the plaza), facade spacing, planting, furniture and room sizes. Block identities were inferred from sightlines and links in the official tour. Several related rooms share a model template, and rooms open separately from the grounds without modelled corridors or stairs. Neighbouring buildings are plain massing.

The model is not a survey or an indoor navigation tool. Sources disagree on a few points, listed in [sources](DATA_SOURCES.md). Confirm a room with the university before an appointment.

See [architecture](ARCHITECTURE.md), [sources](DATA_SOURCES.md), [pipeline](DATA_PIPELINE.md), [licences](ASSET_LICENSES.md), [testing](TESTING.md), [deployment](DEPLOYMENT.md) and [contribution guide](CONTRIBUTING.md).
