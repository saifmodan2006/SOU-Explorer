export type Point = [number, number];
export type Feature = {
  id: string;
  geometry: { type: string; coordinates: Point[] | Point[][] };
  properties: {
    name?: string;
    dataset?: string;
    road?: string;
    height?: number;
  };
};
export function project([x, y]: Point): Point {
  return [(x - 72.5346) * 102450, (23.0903 - y) * 110730];
}
export async function loadArea(): Promise<Feature[]> {
  const r = await fetch("/area.geojson");
  if (!r.ok) throw Error("Map unavailable");
  return (await r.json()).features;
}
