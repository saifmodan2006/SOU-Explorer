// Ground height in metres. The plaza is level zero. The entrance lane dips to the
// junction, and the road on the left climbs from there to Block E and the aircraft.
// The direction of the climb follows the official tour. Its height is estimated.
export const drop = 1.5;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
// Lane axes: q runs from the gate past the junction, r is the offset to its right.
export const lane = (x: number, z: number) => [
  (x - 2) * 0.4532 - (z - 104) * 0.8913,
  (x - 2) * 0.8913 + (z - 104) * 0.4532,
];
export const fromLane = (q: number, r: number) => [
  2 + q * 0.4532 + r * 0.8913,
  104 - q * 0.8913 + r * 0.4532,
];
// Slope axes: p runs downhill from the plaza to the junction, m is the offset to its left.
export const incline = (x: number, z: number) => [
  (x - 12) * 0.829 + (z - 31.5) * 0.559,
  (x - 12) * 0.559 - (z - 31.5) * 0.829,
];
export const fromIncline = (p: number, m: number) => [
  12 + p * 0.829 + m * 0.559,
  31.5 + p * 0.559 - m * 0.829,
];
// Retaining walls: one beside the slope at this m, one beside the road at this r.
export const edge = { m: 6.5, r: -5.2, top: 6, foot: 18 };
// Terraced seating steps in front of Block D's south side.
export const terrace = {
  x0: -27.5,
  x1: -5,
  z0: 4.4,
  z1: 8.4,
  count: 5,
  rise: 0.16,
};

// The lower ground, continuing under the plaza edge.
export function grade(x: number, z: number) {
  const [q, r] = lane(x, z),
    low =
      -drop *
      ease((q - 18) / 40) *
      (1 - ease((q - 70) / 56)) *
      (1 - ease((r - 6.6) / 3.4));
  if (low === 0) return 0;
  const [p, m] = incline(x, z);
  if (m > edge.m && r >= edge.r) return low;
  const t = clamp((p - edge.top) / (edge.foot - edge.top));
  return low * (0.6 * t + 0.4 * ease(t));
}
export function ground(x: number, z: number) {
  const s = terrace;
  if (x > s.x0 && x < s.x1 && z > s.z0 - 0.5 && z < s.z1)
    return (
      s.rise *
      Math.min(s.count, Math.floor(((s.z1 - z) * s.count) / (s.z1 - s.z0)) + 1)
    );
  const [, r] = lane(x, z),
    [, m] = incline(x, z);
  return m > edge.m && r < edge.r ? 0 : grade(x, z) || 0;
}
