# Silver Oak Campus 3D

[Explore the campus on GitHub Pages](https://saifmodan2006.github.io/SOU-Explorer/)

Independent student project for Silver Oak University, Gota, Ahmedabad. No university endorsement is implied.

![SOU Explorer campus preview](SOU-Explorer.jpg)

The [Codex skills directory](.agents/skills/) contains 159 Three.js, Blender and animation skills with their original licenses and source revisions.

## Run locally

Use Node 24 and npm from the project root.

    npm install
    npm run dev

The supplied area snapshots are ready to use. Open the URL printed by Vite. Use npm run build and npm run preview for production testing. No account, API key, database or GIS software is required.

## Explore

Explore Campus starts a third-person Three.js walkthrough at the Main Gate. The landing page is a live rendering of the same model. Use WASD or arrows to move, Shift to run, Space to jump, drag to look and C or V to cycle third-person, first-person and aerial tracking cameras. R resets to the gate outdoors or the current room spawn. Escape opens pause settings. Choose graphics quality, outdoor day/night lighting or a two-minute cycle and optional wind audio. On touchscreens use the joystick and drag on the scene. The shirt button changes the avatar's jacket. Collision checks cover building volumes and major props.

- **Locations** or M opens a searchable plan of 13 outdoor viewpoints and 67 separate studies. Choose Route to follow moving teal markers to an exterior stop. The route distance is in simulated metres. Select the destination banner to cancel. Outside returns to the last exterior stop. The mini-map follows the character in model coordinates.
- E opens location information. **Official view** opens a related university panorama. The aircraft display uses the Block E courtyard scene. Look around to locate the aircraft. The official viewer may ask about audio. Use the bottom selector or arrows to change the initial panorama. The chosen start cannot track subsequent movement inside the university's cross-origin frame.
- **3D Overview** supports orbit, pan and zoom. Select a label to walk at the corresponding location. Switch to Area map to view the geographic dataset in three dimensions.
- **2D Map** switches between the Overture snapshot and the supplied Microsoft outlines with OpenStreetMap roads. Tan segments in the Microsoft layer carry private access tags. Drag to pan, zoom with the buttons and select a footprint for provenance. Missing WebGL2 falls back to SVG.
- **Campus Directory** links to the original 78 published tour entries, relevant 3D studies, colleges and services. Main Drone View and Silver Oak link to the orbit view as their 3D equivalent.
- Close exits the explorer. On supporting browsers the expand control toggles fullscreen.

## Editable model

[Campus layout](data/campus-layout.json) defines estimated facade centres, width and depth, heights, floor counts, materials, collision footprints, quarter-turn rotations, entrance reference points, landmark centres and the walking path. The model uses local metres, with X east, Y up and Z south. The pin is the geographic origin and the gate offset is estimated. Edit [viewpoints](src/stops.ts) and [overview pins](src/World.tsx) together with layout changes. Keep the supplied Silver-Oak-3D-Sources folder alongside src. Run npm run build after edits.

[Gate](SOU-Walk.jpg) · [Route map](SOU-Map.jpg) · [Courtyard](SOU-Plaza.jpg) · [Aerial camera](SOU-Aerial.jpg) · [Mobile](SOU-Mobile.jpg) · [Night](SOU-Night.jpg)

## Accuracy

The 3D walkthrough is a visual interpretation of public views. The campus path is a simplified playable arrangement. Scale, block spacing, floor counts, landscaping, signage, furniture, exterior assignments and transitions are illustrative. Several related rooms share a model template. Room studies are isolated, with no claimed geographic placement or verified connection to a door. The 3D scene is not a survey, a routing tool or a full digital twin. The geographic map includes neighbouring buildings with incomplete coverage and no confirmed university assignments. Use the live official views for comparison.

See [architecture](ARCHITECTURE.md), [sources](DATA_SOURCES.md), [pipeline](DATA_PIPELINE.md), [licences](ASSET_LICENSES.md), [testing](TESTING.md), [deployment](DEPLOYMENT.md) and [contribution guide](CONTRIBUTING.md).
