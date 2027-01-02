import * as T from "three";
import layout from "../data/campus-layout.json" with { type: "json" };
import { stops } from "./stops";
type Point = { x: number; z: number };
type Pass = (x: number, z: number) => boolean;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function route(from: Point, to: Point, pass: Pass) {
  function clear(a: Point, b: Point) {
    const steps = Math.ceil(distance(a, b) * 8);
    for (let i = 1; i <= steps; i++) {
      if (
        !pass(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)
      )
        return false;
    }
    return true;
  }
  if (clear(from, to))
    return { points: [from, to], length: distance(from, to) };
  // Join the mapped path network through visible nodes. Add a local grid only
  // if the player has moved behind an obstacle and cannot see the path.
  const names = Object.keys(layout.nodes) as (keyof typeof layout.nodes)[];
  const path = names.map((n) => ({
    x: layout.nodes[n][0],
    z: layout.nodes[n][1],
  }));
  const nodes = [from, ...path, to];
  const goal = nodes.length - 1;
  const edges: number[][] = nodes.map(() => []);
  const link = (i: number, j: number) => {
    edges[i].push(j);
    edges[j].push(i);
  };
  function connect(i: number, j: number) {
    if (distance(nodes[i], nodes[j]) < 42 && clear(nodes[i], nodes[j]))
      link(i, j);
  }
  for (const [a, b] of layout.edges)
    link(
      names.indexOf(a as (typeof names)[number]) + 1,
      names.indexOf(b as (typeof names)[number]) + 1,
    );
  for (let i = 1; i <= path.length; i++) {
    connect(0, i);
    connect(i, goal);
  }

  if (!edges[0].length) {
    const queue = [0],
      seen = new Set<string>();
    for (const i of queue) {
      const a = nodes[i];
      if (i !== 0) {
        for (let j = 1; j <= goal; j++) connect(i, j);
        if (edges[i].some((j) => j > 0 && j <= goal)) break;
      }
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const p = { x: a.x + dx * 0.5, z: a.z + dz * 0.5 };
        const key = Math.round(p.x * 2) + "," + Math.round(p.z * 2);
        if (seen.has(key) || !clear(a, p)) continue;
        seen.add(key);
        queue.push(nodes.length);
        nodes.push(p);
        edges.push([i]);
        edges[i].push(nodes.length - 1);
      }
    }
  }
  const cost = nodes.map(() => Infinity),
    prev: number[] = [],
    open = new Set([0]);
  cost[0] = 0;
  while (open.size) {
    let i = -1;
    for (const j of open) if (i === -1 || cost[j] < cost[i]) i = j;
    if (i === goal) break;
    open.delete(i);
    for (const j of edges[i]) {
      const next = cost[i] + distance(nodes[i], nodes[j]);
      if (next < cost[j]) {
        cost[j] = next;
        prev[j] = i;
        open.add(j);
      }
    }
  }
  const points: Point[] = [];
  if (isFinite(cost[goal]))
    for (let i = goal; i !== undefined; i = prev[i]) points.unshift(nodes[i]);
  return { points, length: cost[goal] };
}
export function guidance(pass: Pass, ground: (x: number, z: number) => number) {
  const markers = new T.InstancedMesh(
    new T.CircleGeometry(0.135, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x0baaa1 }),
    400,
  );
  markers.frustumCulled = false;
  markers.count = 0;
  let last = { x: Infinity, z: Infinity },
    previous = -1,
    segments: Point[] = [],
    mapPoints = "",
    total = 0;
  const matrix = new T.Matrix4();
  function update(pos: Point, destination: number, time: number) {
    if (destination < 0) {
      markers.count = 0;
      previous = -1;
      return "";
    }
    if (destination !== previous || distance(last, pos) > 0.35) {
      last = { x: pos.x, z: pos.z };
      previous = destination;
      const result = route(last, stops[destination], pass);
      total = result.length;
      segments = result.points;
      mapPoints = segments.map((p) => p.x + "," + p.z).join(" ");
    }
    markers.count = 0;
    let offset = time % 1;
    for (let i = 1; i < segments.length && total > 1.4; i++) {
      const a = segments[i - 1],
        b = segments[i],
        length = distance(a, b);
      while (offset < length && markers.count < 400) {
        const x = a.x + ((b.x - a.x) * offset) / length,
          z = a.z + ((b.z - a.z) * offset) / length;
        markers.setMatrixAt(
          markers.count++,
          matrix.makeTranslation(x, ground(x, z) + 0.07, z),
        );
        offset++;
      }
      offset -= length;
    }
    markers.instanceMatrix.needsUpdate = true;
    return !isFinite(total)
      ? "Return to the main path"
      : total < 1.4
        ? "Arrived"
        : Math.ceil(total) + " m";
  }
  return {
    markers,
    update,
    get mapPoints() {
      return mapPoints;
    },
  };
}
