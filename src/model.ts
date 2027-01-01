import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { localPoint, project, type Feature, type Point } from "./geo";
export function areaModel(features: Feature[], local = false) {
  const convert = local ? localPoint : project;
  const group = new T.Group(),
    buildings: T.BufferGeometry[] = [];
  for (const { geometry: g, properties: p } of features) {
    if (g.type === "Polygon") {
      const pts = (g.coordinates[0] as Point[]).map((v) => {
        const [x, y] = convert(v);
        return new T.Vector2(x, -y);
      });
      buildings.push(
        new T.ExtrudeGeometry(new T.Shape(pts), {
          depth: p.height || 8,
          bevelEnabled: false,
        }).rotateX(-Math.PI / 2),
      );
    } else {
      const pts = (g.coordinates as Point[]).map(convert);
      pts.slice(1).forEach(([x, z], i) => {
        const [a, b] = pts[i],
          road = new T.Mesh(
            new T.BoxGeometry(
              p.road === "tertiary" ? 11 : 5,
              0.1,
              Math.hypot(x - a, z - b) + 0.5,
            ),
            new T.MeshLambertMaterial({
              color: p.access === "private" ? 0xc3a692 : 0xffffff,
            }),
          );
        road.userData.kind = "road";
        road.position.set((a + x) / 2, 0, (b + z) / 2);
        road.rotation.y = Math.atan2(x - a, z - b);
        group.add(road);
      });
    }
  }
  if (buildings.length) {
    const mesh = new T.Mesh(
      mergeGeometries(buildings),
      new T.MeshLambertMaterial({ color: "#e6c6a4" }),
    );
    mesh.userData.kind = "building";
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    const edges = new T.LineSegments(
      new T.EdgesGeometry(mesh.geometry),
      new T.LineBasicMaterial({
        color: 0x9e795e,
        transparent: true,
        opacity: 0.46,
      }),
    );
    group.add(edges);
    buildings.forEach((b) => b.dispose());
  }
  const base = new T.Mesh(
    new T.BoxGeometry(1300, 1, 1300),
    new T.MeshLambertMaterial({ color: "#d6daca" }),
  );
  base.position.y = -0.55;
  base.receiveShadow = true;
  group.add(base);
  return group;
}
