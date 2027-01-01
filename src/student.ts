import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function student(simple = false) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const coat = new T.MeshStandardMaterial({ color: "#bd2a30" });
  function piece(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    r = 0.05,
  ) {
    const mesh = new T.Mesh(
      simple
        ? new T.BoxGeometry(w, h, d)
        : new RoundedBoxGeometry(w, h, d, 1, r),
      c === "coat" ? coat : new T.MeshStandardMaterial({ color: c }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const skin = "#ac6746",
    hair = "#241f22",
    jeans = "#263349",
    bag = "#253447";
  piece(body, 0, 1.173, 0, 0.52, 0.648, 0.33, "coat", 0.115);
  piece(body, 0, 0.91, 0, 0.51, 0.09, 0.34, "#971e24");
  piece(body, 0, 1.488, 0, 0.22, 0.15, 0.2, skin);
  piece(body, 0, 1.701, 0, 0.397, 0.419, 0.38, skin, 0.133);
  piece(body, 0, 1.839, 0.03, 0.436, 0.221, 0.421, hair, 0.093);
  piece(body, 0, 1.756, 0.131, 0.41, 0.194, 0.19, hair, 0.07);
  piece(body, -0.04, 1.902, -0.089, 0.43, 0.146, 0.27, hair, 0.085).rotation.z =
    0.16;
  piece(body, 0, 1.467, 0.11, 0.51, 0.18, 0.34, "coat", 0.084);
  piece(body, 0, 1.211, 0.239, 0.45, 0.547, 0.234, bag, 0.094);
  piece(body, 0, 1.087, 0.349, 0.37, 0.207, 0.102, "#465873", 0.04);
  piece(body, 0, 1.297, 0.362, 0.134, 0.071, 0.014, "#dbab69");
  const arms: T.Group[] = [],
    legs: T.Group[] = [],
    knees: T.Group[] = [];
  for (const s of [-1, 1]) {
    piece(body, s * 0.097, 1.714, -0.188, 0.035, 0.048, 0.02, hair);
    piece(body, s * 0.204, 1.682, 0.004, 0.043, 0.088, 0.06, skin);
    piece(body, s * 0.186, 1.288, -0.137, 0.066, 0.439, 0.089, bag);
    const arm = new T.Group();
    body.add(arm);
    arms.push(arm);
    arm.position.set(s * 0.301, 1.38, 0);
    arm.rotation.z = s * 0.105;
    piece(arm, 0, -0.246, 0, 0.166, 0.617, 0.207, "coat", 0.079);
    piece(arm, 0, -0.599, -0.018, 0.13, 0.166, 0.145, skin);
    const leg = new T.Group();
    legs.push(leg);
    root.add(leg);
    leg.position.set(s * 0.128, 0.897, 0);
    piece(leg, 0, -0.194, 0, 0.223, 0.456, 0.259, jeans, 0.065);
    const knee = new T.Group();
    leg.add(knee);
    knees.push(knee);
    knee.position.y = -0.39;
    piece(knee, 0, -0.181, 0, 0.186, 0.398, 0.206, jeans);
    piece(knee, 0, -0.398, -0.046, 0.207, 0.153, 0.348, "#f3ede2");
    piece(knee, 0, -0.469, -0.046, 0.22, 0.065, 0.361, "#fffdf3");
    piece(knee, 0, -0.38, 0.082, 0.212, 0.06, 0.097, bag);
  }
  let phase = 0;
  function animate(dt: number, speed: number) {
    phase += dt * speed * 2.65;
    const stride = Math.min(1, speed * 0.28);
    body.position.y = Math.sin(phase * 2) * 0.027 * stride;
    for (let i = 0; i < 2; i++) {
      const swing = Math.sin(phase + i * Math.PI) * stride;
      legs[i].rotation.x = 0.65 * swing;
      knees[i].rotation.x =
        -Math.max(0, Math.cos(phase + i * Math.PI)) * 0.75 * stride;
      arms[i].rotation.x = -0.52 * swing;
    }
  }
  return { root, animate, coat };
}
