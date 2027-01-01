# Verification

Use Node 24, npm ci, npx playwright install chromium, npm run geo, npm run build and npm test. For the live tour check set LIVE=1 in the shell environment before npm test. PowerShell accepts $env:LIVE='1'.

The suite checks the published tour labels and UI, directory, camera changes, movement through the gate, WebGL fallback, touch controls, settings, route selection, jumping, reset, map layers and private access styling. Geometry tests exercise all 67 separate space spawns, 13 ground stops and every ordered stop pair. The centre line is sampled every 25 cm. Negative checks cover a gate pillar, the aircraft platform and Block E.

Run the live test with an internet connection. Other panorama tests use a stub frame. Phone checks use Chromium touch emulation. Physical mobile devices, long sessions and hardware GPU performance remain unverified. Route reachability applies only to model geometry. The tests do not establish survey accuracy.

## Latest local run

All nine Playwright cases passed across the main run and a targeted rerun of both tour tests. The rerun included LIVE=1. Header and map checks cover logo loading, map dismissal and the route line. The mobile test used a 390 × 844 touch viewport. The map test found 114 footprints and 15 road segments on the supplied layer, with five private segments.

A separate Chromium SwiftShader development run used a 1360 × 810 viewport, Auto quality, reduced motion and an initial 862 × 463 drawing buffer. The gate frame reported 100 draws, 276,824 triangles and 18 resident textures. The Three.js scene diagnostic returned zero findings. Holding W from the gate produced 28 rendered frames in 7.209 seconds, about 3.9 FPS. The final frame used 133 draws and 127,874 triangles. A, D and S separately moved left, right and backward. Software performance fell below both targets. Browser animation callbacks during idle periods are excluded from this FPS calculation.
