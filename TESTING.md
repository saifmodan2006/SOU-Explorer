# Verification

Use Node 24, npm ci, npx playwright install chromium, npm run geo, npm run build and npm test. For the live tour check set LIVE=1 in the shell environment before npm test. PowerShell accepts $env:LIVE='1'.

Eight tests passed in 41.4 seconds on the built preview in Windows Chromium. The live check compared all 78 published scene labels against the directory and checked the official menu. The other tests isolate the third-party frame. They cover uniqueness, room and stop keys, scene links, keyboard switching, search, category filters, zoom, reset, pan geometry, touch movement through Chromium touch emulation, running through the gate, switching camera, changing location, opening a related panorama and forced WebGL fallback.

The geometry test builds every room and checks free starting space and at least one available direction. It checks the outdoor centre line every 0.25 model units, plus negative checks inside the gate pillar, aircraft platform and Block E. It does not prove every surface is collision-free. A separate browser pass selected all 77 entries in Locations, checking rendered scene state. Representative screenshots of the 3D scenes were inspected during development.

A 20-animation-frame sample after orbit camera reset took 579 ms with approximately 12.8 MiB reported JS heap in software WebGL. This measures browser callbacks and excludes GPU memory. It is not a sustained gameplay benchmark. Main JavaScript is approximately 247 kB. Shared campus and Three.js code adds about 608 kB and walk controls about 13 kB before compression. Official tour traffic is additional.

The remote viewer logged missing font variants and an XR permissions warning. It still rendered. Full physical phone, Safari, Firefox, assistive technology and long-session memory tests remain outstanding. Recheck focus, fullscreen, reduced motion, scene links and the embedding policy on the intended deployment origin. Visual similarity is based on observations. The tests do not establish surveyed accuracy.
