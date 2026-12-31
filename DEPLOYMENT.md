# Static deployment

Use Node 24. Run npm ci, npm run geo and npm run build. Serve dist/ at the origin root over HTTPS. Test with npm run preview before publishing. No secrets or database are needed. Only deploy dist/.

Serve .geojson as application/geo+json. Cache fingerprinted assets with immutable one-year headers. Revalidate index.html, area.geojson and NOTICE.txt. Allow https://virtualtour.silveroakuni.ac.in in CSP frame-src. Keep local styles, scripts, same-origin data and fonts accessible. The UI sets dynamic styles. Do not cache or proxy third-party panoramas.

The 360° mode contacts Silver Oak's viewer. The landing page may also contact it as a fallback on devices without WebGL2. It can use its own third-party services and cookies. Review consent, branding, institutional approval and frame policy before public release. Verify the scene selector from the deployment origin. Retain sources, credit links, data download and notices. Roll back by restoring the previous dist directory.
