export type Point = [number, number];
export type Feature = {
  id: string;
  geometry: { type: string; coordinates: Point[] | Point[][] };
  properties: {
    name?: string;
    access?: string;
    dataset?: string;
    road?: string;
    height?: number;
  };
};
export function project([x, y]: Point): Point {
  return [(x - 72.5346378) * 102450, (23.0903046 - y) * 110730];
}
export async function loadArea(): Promise<Feature[]> {
  const r = await fetch("./area.geojson");
  if (!r.ok) throw Error("Map unavailable");
  return (await r.json()).features;
}

import local from "../Silver-Oak-3D-Sources/gis/local-xz.json" with { type: "json" };
export const conflicts = new Set([
  "ms-000",
  "ms-043",
  "ms-057",
  "ms-059",
  "ms-068",
  "ms-099",
  "ms-110",
]);
export const survey: Feature[] = local.features.map((f) => ({
  id: f.id,
  geometry: f.ringXZ
    ? { type: "Polygon", coordinates: [f.ringXZ as Point[]] }
    : { type: "LineString", coordinates: f.lineXZ as Point[] },
  properties: {
    dataset: f.ringXZ
      ? "Microsoft ML · " +
        f.id +
        (conflicts.has(f.id) ? " · Road overlap" : "")
      : "OpenStreetMap",
    height: f.heightM ?? undefined,
    access: f.access,
  },
}));
export function localPoint(v: Point) {
  return v;
}
