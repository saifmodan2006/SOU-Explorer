# Verification

Use Node 24, npm ci, npx playwright install chromium, npm run geo, npm run build and npm test. For the live tour check set LIVE=1 in the shell environment before npm test. Set GPU=1 to use the graphics driver, which is much faster than the default software renderer. PowerShell accepts $env:LIVE='1'.

The suite checks the published tour labels and UI, directory, camera changes, movement through the gate, WebGL fallback, touch controls, settings, route selection, jumping, reset, map layers and private access styling. Geometry tests exercise all 67 separate space spawns, 13 ground stops and every ordered stop pair. Every edge of the route graph is sampled every 25 cm. Negative checks cover the aircraft plinth, the sculpture planter, Blocks D and E and a point outside the grounds.

Run the live test with an internet connection. Other panorama tests use a stub frame. Phone checks use Chromium touch emulation. Physical mobile devices, and long sessions remain unverified. Route reachability applies only to model geometry. The tests do not establish survey accuracy.

## Latest local run

On 2027-01-01 all nine offline Playwright cases passed in software rendering, and the LIVE=1 tour check passed separately. Hardware rendering was measured on integrated Intel UHD graphics at 1280 × 720, Auto quality. Walking from Block E and along the entrance path held 60 frames per second. Software rendering is usable but slow.
