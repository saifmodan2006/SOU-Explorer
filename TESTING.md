# Verification

Use Node 24, npm ci, npx playwright install chromium, npm run geo, npm run build and npm test. For the live tour check set LIVE=1 in the shell environment before npm test. Set GPU=1 to use the graphics driver, which is much faster than the default software renderer. PowerShell accepts $env:LIVE='1'.

The suite checks the published tour labels and UI, directory, camera changes, movement through the gate, WebGL fallback, touch controls, settings, route selection, jumping, reset, map layers and private access styling. Geometry tests exercise all 67 separate space spawns, 18 ground stops and every ordered stop pair. The slope is checked for a steady climb from the junction to the plaza. Every edge of the route graph is sampled every 25 cm. Negative checks cover the aircraft plinth, the sculpture planter, Blocks D and E and a point outside the grounds.

Run the live test with an internet connection. Other panorama tests use a stub frame. Phone checks use Chromium touch emulation. Physical mobile devices, and long sessions remain unverified. Route reachability applies only to model geometry. The tests do not establish survey accuracy.

## Latest local run

On 2027-01-02 all 12 offline Playwright cases passed, with the browser cases on hardware rendering. The LIVE=1 tour check was not run. On integrated Intel UHD graphics at 1280 × 720, Auto quality, Block E, the slope and the Moot Court held 60 frames per second. Auto quality lowered the resolution slightly at Block E.
