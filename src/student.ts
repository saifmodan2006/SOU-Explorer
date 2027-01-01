import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Figure built from lathed and capsule forms at adult proportions, 1.72 m tall.
// It faces -Z. Variant 0 is the visitor, others vary hair, skin and clothes.
export function student(variant = 0) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const pick = (list: string[]) => list[variant % list.length];
  const cloth = (color: string) =>
    new T.MeshStandardMaterial({ color, roughness: 0.9 });
  const coat = cloth("#8f2530"),
    skin = new T.MeshStandardMaterial({
      color: pick(["#a8714e", "#8f5b3d", "#b98058", "#9c6747"]),
      roughness: 0.58,
    }),
    hair = new T.MeshStandardMaterial({ color: "#15110f", roughness: 0.5 }),
    jeans = cloth(pick(["#2c3a52", "#22262d", "#4a5d78", "#3b3a3c"])),
    bag = cloth(pick(["#20262f", "#39424a", "#5b2b2f"])),
    shoe = new T.MeshStandardMaterial({
      color: pick(["#dcdad4", "#26272a", "#e8e6e0"]),
      roughness: 0.6,
    });
  const long = variant % 3 === 2;
  function add(
    parent: T.Object3D,
    material: T.Material,
    ...parts: T.BufferGeometry[]
  ) {
    const mesh = new T.Mesh(
      parts.length > 1
        ? mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))
        : parts[0],
      material,
    );
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const ball = (
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
  ) => new T.SphereGeometry(1, 18, 14).scale(rx, ry, rz).translate(x, y, z);
  const lathe = (points: number[][], depth: number) =>
    new T.LatheGeometry(
      points.map(([r, y]) => new T.Vector2(r, y)),
      22,
    ).scale(1, 1, depth);
  const rod = (top: number, bottom: number, length: number) =>
    new T.CapsuleGeometry(1, 1, 5, 12)
      .translate(0, 0, 0)
      .scale(1, length / 3, 1)
      .applyMatrix4(new T.Matrix4())
      .translate(0, -length / 2, 0)
      .scale((top + bottom) / 2, 1, (top + bottom) / 2);
  // Torso, hips and neck
  add(
    body,
    coat,
    lathe(
      [
        [0.001, 0.9],
        [0.165, 0.9],
        [0.168, 0.98],
        [0.155, 1.1],
        [0.172, 1.25],
        [0.19, 1.36],
        [0.165, 1.43],
        [0.09, 1.475],
        [0.06, 1.49],
      ],
      0.64,
    ),
  );
  add(
    body,
    jeans,
    lathe(
      [
        [0.001, 0.82],
        [0.13, 0.83],
        [0.163, 0.9],
        [0.16, 0.97],
      ],
      0.68,
    ),
  );
  add(
    body,
    skin,
    new T.CylinderGeometry(0.052, 0.06, 0.12, 12).translate(0, 1.5, 0.005),
    ball(0, 1.625, -0.005, 0.077, 0.108, 0.092),
    ball(0, 1.572, -0.03, 0.052, 0.045, 0.055),
    ball(0, 1.617, -0.098, 0.013, 0.021, 0.017),
    ball(-0.078, 1.62, 0.008, 0.012, 0.026, 0.018),
    ball(0.078, 1.62, 0.008, 0.012, 0.026, 0.018),
  );
  add(
    body,
    hair,
    ball(0, 1.665, 0.018, 0.087, 0.088, 0.098),
    ball(0, 1.71, -0.048, 0.07, 0.03, 0.048),
    ...(long ? [ball(0, 1.52, 0.08, 0.075, 0.17, 0.035)] : []),
    ball(-0.032, 1.655, -0.091, 0.017, 0.004, 0.006),
    ball(0.032, 1.655, -0.091, 0.017, 0.004, 0.006),
  );
  add(
    body,
    new T.MeshStandardMaterial({ color: "#1a1412", roughness: 0.2 }),
    ball(-0.031, 1.635, -0.09, 0.01, 0.007, 0.006),
    ball(0.031, 1.635, -0.09, 0.01, 0.007, 0.006),
  );
  // Backpack with straps
  if (variant % 4 !== 3)
    add(
      body,
      bag,
      ball(0, 1.24, 0.185, 0.135, 0.205, 0.082),
      ball(0, 1.15, 0.245, 0.095, 0.085, 0.04),
      ...[-1, 1].map((s) =>
        new T.TorusGeometry(0.15, 0.017, 6, 16, Math.PI * 1.2)
          .scale(0.75, 1.15, 1)
          .rotateY(Math.PI / 2)
          .translate(s * 0.108, 1.28, 0.02),
      ),
    );
  const arms: T.Group[] = [],
    elbows: T.Group[] = [],
    legs: T.Group[] = [],
    knees: T.Group[] = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.198, 1.385, 0);
    arm.rotation.z = s * 0.09;
    body.add(arm);
    arms.push(arm);
    add(
      arm,
      coat,
      ball(0, -0.01, 0, 0.056, 0.06, 0.058),
      rod(0.05, 0.044, 0.3),
    );
    const elbow = new T.Group();
    elbow.position.y = -0.28;
    arm.add(elbow);
    elbows.push(elbow);
    add(elbow, variant % 2 ? skin : coat, rod(0.041, 0.034, 0.25));
    add(elbow, skin, ball(0, -0.285, -0.008, 0.026, 0.055, 0.037));
    const leg = new T.Group();
    leg.position.set(s * 0.083, 0.88, 0);
    root.add(leg);
    legs.push(leg);
    add(leg, jeans, rod(0.083, 0.07, 0.46));
    const knee = new T.Group();
    knee.position.y = -0.43;
    leg.add(knee);
    knees.push(knee);
    add(knee, jeans, rod(0.064, 0.052, 0.41));
    add(knee, shoe, ball(0, -0.408, -0.05, 0.046, 0.04, 0.125));
  }
  let phase = variant;
  function animate(dt: number, speed: number) {
    phase += dt * speed * 3.1;
    const stride = Math.min(1, speed * 0.42);
    body.position.y = Math.abs(Math.cos(phase)) * 0.022 * stride;
    body.rotation.y = Math.sin(phase) * 0.05 * stride;
    for (let i = 0; i < 2; i++) {
      const swing = Math.sin(phase + i * Math.PI);
      legs[i].rotation.x = 0.46 * swing * stride;
      knees[i].rotation.x =
        -(0.08 + Math.max(0, Math.cos(phase + i * Math.PI)) * 0.85) * stride;
      arms[i].rotation.x = -0.4 * swing * stride;
      elbows[i].rotation.x = 0.14 + 0.25 * stride;
    }
  }
  return { root, animate, coat };
}
