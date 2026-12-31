import fs from "node:fs";
import assert from "node:assert/strict";
const read = (f) => JSON.parse(fs.readFileSync("data/" + f + ".json"));
function sanitize(data) {
  const ways = data.elements
    .filter(
      (e) =>
        e.type === "way" &&
        e.tags?.highway &&
        !["private", "no"].includes(e.tags.access),
    )
    .map(({ id, nodes, tags: { highway, name, access } }) => ({
      id,
      type: "way",
      nodes,
      tags: { highway, name, access },
    }));
  const required = new Set(ways.flatMap((w) => w.nodes));
  const points = data.elements
    .filter((e) => e.type === "node" && required.has(e.id))
    .map(({ id, lat, lon }) => ({ id, type: "node", lat, lon }));
  return { elements: [...points, ...ways] };
}
if (process.argv.includes("--refresh")) {
  const r = await fetch(
    "https://api.openstreetmap.org/api/0.6/map.json?bbox=72.5326,23.0883,72.5366,23.0923",
    { headers: { "User-Agent": "SOUExplorer/1.0" } },
  );
  assert(r.ok);
  fs.writeFileSync("data/roads.json", JSON.stringify(sanitize(await r.json())));
}
if (process.argv.includes("--sanitize"))
  fs.writeFileSync("data/roads.json", JSON.stringify(sanitize(read("roads"))));
const { elements } = read("roads");
const nodes = new Map(
  elements.filter((e) => e.type === "node").map((e) => [e.id, [e.lon, e.lat]]),
);
const features = [],
  seen = new Set();
function add(id, geometry, props) {
  const polygon = geometry.type === "Polygon";
  assert(polygon || geometry.type === "LineString");
  for (const path of polygon ? geometry.coordinates : [geometry.coordinates]) {
    assert(path.length >= (polygon ? 4 : 2));
    if (polygon) {
      assert.deepEqual(path.at(-1), path[0]);
      assert(new Set(path.map(String)).size >= 3);
      const twiceArea = path
        .slice(1)
        .reduce((sum, [x, y], i) => sum + path[i][0] * y - x * path[i][1], 0);
      assert(Math.abs(twiceArea) > 1e-12);
    }
    for (const [lon, lat] of path)
      assert(lon > 72 && lon < 73 && lat > 23 && lat < 24);
  }
  const key = JSON.stringify(geometry);
  if (seen.has(key) || seen.has(id)) return;
  seen.add(key);
  seen.add(id);
  features.push({ type: "Feature", id, geometry, properties: props });
}
for (const w of elements.filter(
  (e) =>
    e.type === "way" &&
    e.tags?.highway &&
    !["private", "no"].includes(e.tags.access),
))
  add(
    "osm-" + w.id,
    { type: "LineString", coordinates: w.nodes.map((n) => nodes.get(n)) },
    { access: w.tags.access, road: w.tags.highway, name: w.tags.name },
  );
for (const { id, geometry, height, name, dataset } of read("buildings"))
  add(id, geometry, { height, name, dataset });
assert(features.length);
fs.writeFileSync(
  "public/area.geojson",
  JSON.stringify({ type: "FeatureCollection", features }),
);
console.log(features.length, "features");
