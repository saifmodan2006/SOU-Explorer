# SOU Explorer

Independent student project for Silver Oak University, Gota, Ahmedabad. No university endorsement is implied.

![SOU Explorer campus preview](SOU-Explorer.jpg)

## Run locally

Use Node 24 and npm from the project root.

    npm ci
    npm run geo
    npm run dev

Open the URL printed by Vite. Use npm run build and npm run preview for production testing. No account, API key, database or GIS software is required.

## Explore

Explore Campus starts a third-person Three.js walkthrough at the Main Gate. The landing page is a live rendering of the same model. Use WASD or arrows to move, Shift to run, drag to look, V for first person and R to reset. On touchscreens use the joystick and drag on the scene. The shirt button changes the avatar's jacket. Collision checks cover building volumes and major props.

- **Locations** or M opens a searchable picker of ten outdoor viewpoints and 67 separate studies. Outside returns to the last exterior stop. The mini-map follows the character in model coordinates.
- **Official view** or E opens a related university panorama. The aircraft display uses the Block E courtyard scene. Look around to locate the aircraft. The official viewer may ask about audio. Use the bottom selector or arrows to change the initial panorama. The chosen start cannot track subsequent movement inside the university's cross-origin frame.
- **3D Overview** supports orbit, pan and zoom. Select a label to walk at the corresponding location. Switch to Area map to view the geographic dataset in three dimensions.
- **2D Map** uses OpenStreetMap and Overture. Drag to pan, zoom with the buttons and select a footprint for provenance. Missing WebGL2 falls back to SVG.
- **Campus Directory** links to the original 78 published tour entries, relevant 3D studies, colleges and services. Main Drone View and Silver Oak link to the orbit view as their 3D equivalent.
- Close exits the explorer. On supporting browsers the expand control toggles fullscreen.

## Accuracy

The 3D walkthrough is a visual interpretation of public views. The campus path is a simplified playable arrangement. Scale, block spacing, floor counts, landscaping, signage, furniture, exterior assignments and transitions are illustrative. Several related rooms share a model template. Room studies are isolated, with no claimed geographic placement or verified connection to a door. The 3D scene is not a survey, a routing tool or a full digital twin. The geographic map includes neighbouring buildings with incomplete coverage and no confirmed university assignments. Use the live official views for comparison.

See [architecture](ARCHITECTURE.md), [sources](DATA_SOURCES.md), [pipeline](DATA_PIPELINE.md), [licences](ASSET_LICENSES.md), [testing](TESTING.md), [deployment](DEPLOYMENT.md) and [contribution guide](CONTRIBUTING.md).
