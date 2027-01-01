# Static deployment

Use Node 24. Run npm install and npm run build. The build uses relative paths and can be served over HTTPS from a subdirectory. GitHub Pages serves the root of the gh-pages branch. To release updates, publish the contents of dist/ with an empty .nojekyll file to that branch after building main. Test with npm run preview before publishing. No secrets or database are needed. Only deploy dist/.

Serve .geojson as application/geo+json. Cache fingerprinted assets with immutable one-year headers. Revalidate index.html, area.geojson, buildings.geojson, roads.geojson, CDLA-Permissive-2.0.txt and NOTICE.txt. Allow https://virtualtour.silveroakuni.ac.in in CSP frame-src. Keep local styles, scripts, same-origin data and fonts accessible. The UI sets dynamic styles. Do not cache or proxy third-party panoramas.

The 360° mode contacts Silver Oak's viewer. The landing page may also contact it as a fallback on devices without WebGL2. It can use its own third-party services and cookies. Review consent, branding, institutional approval and frame policy before public release. Verify the scene selector from the deployment origin. Retain sources, credit links, data download and notices. Roll back by restoring the previous dist directory.
