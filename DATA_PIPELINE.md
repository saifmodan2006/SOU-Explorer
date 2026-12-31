# Map pipeline

Run from the repository root with Node 24.

1. npm run geo regenerates public/area.geojson from data/roads.json and data/buildings.json offline. Both use WGS84 longitude then latitude. Expect 171 polygons and eight roads.
2. For an OSM refresh run node scripts/geo.mjs --refresh. It fetches the bounding box, retains highway ways and referenced coordinates, drops contributor metadata and excludes private/no access ways.
3. For the pinned Overture partition run node scripts/extract.mjs then npm run geo. This requires the release on S3. Local snapshots remain usable when it expires.
4. For a new release update the prefix in scripts/index.mjs. It lists Parquet parts and uses HTTP byte ranges on GeoParquet footers. Run node scripts/index.mjs to completion and inspect matches.tmp. Check for fewer than 1,000 parts as the listing reads one page. Preserve the old manifest until verifying all matches. Run node scripts/extract.mjs matches.tmp and replace data/partitions.json with the reviewed manifest. The extractor prunes row groups by statistics, decodes Zstandard-compressed columns and filters individual bounding boxes. Bounds are 72.5326–72.5366 E and 23.0883–23.0923 N.
5. Run npm run geo, npm run build and the browser suite. Review changes in a GIS viewer, update the register and attribution, then revise snapshot expectations in tests.

Validation rejects unsupported types, unclosed rings, zero area, missing coordinates and out-of-region positions. Exact duplicate geometries and IDs are removed. It does not repair self-intersections or conflate overlapping features. Use QGIS Check Validity when replacing source data. Distribute the generated GeoJSON under ODbL.
