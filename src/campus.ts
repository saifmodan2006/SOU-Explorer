import { universityLogo } from "./UniversityLogo";
import layout from "../data/campus-layout.json" with { type: "json" };
import { surfaces, browser, type Surface } from "./materials";
import { nature } from "./nature";
import { architecture, buildGrounds, type Kit } from "./grounds";
import { ground } from "./terrain";
import { interior, themeOf, bystanders } from "./interiors";
import { figure, type Pose } from "./student";
import * as T from "three";
export const courts = [
  "Swimming Pool",
  "Cricket",
  "Basketball & Skating",
  "Tennis",
  "Pickleball",
];
export function buildCampus(room = "", redraw?: () => void) {
  const outdoor = courts.includes(room);
  const world = new T.Group(),
    solids: number[][] = [];
  let seed = 382481;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const color = new T.Color();
  const batches = new Map<
    string,
    {
      geo: T.BufferGeometry;
      m: T.Matrix4[];
      c: T.Color[];
      detail: boolean;
      surface: Surface;
    }
  >();
  const { get, night } = surfaces(redraw, !room || outdoor);
  const level = room ? () => 0 : ground;
  const plants = nature(level);
  let surface: Surface = "paint";
  const use = (s: Surface) => (surface = s);
  const unit = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 12, 7),
    leaf = new T.IcosahedronGeometry(0.5, 0),
    pole = new T.CylinderGeometry(0.5, 0.46, 1, 18),
    tyre = new T.TorusGeometry(0.5, 0.085, 10, 32),
    rib = new T.TorusGeometry(0.5, 0.045, 6, 20)
      .rotateX(Math.PI / 2)
      .scale(1, 1, 2);
  let tx = 0,
    tz = 0,
    ty = 0,
    lean = 0,
    angle = 0;
  function local(x: number, z: number) {
    return [
      tx + x * Math.cos(angle) + z * Math.sin(angle),
      tz + z * Math.cos(angle) - x * Math.sin(angle),
    ];
  }
  // Everything placed here stands on the ground at x, z. With tilt it also follows
  // the slope along its local Z axis.
  function place(x = 0, z = 0, a = 0, tilt = false) {
    tx = x;
    tz = z;
    angle = a;
    ty = level(x, z);
    const [ax, az] = local(0, 2),
      [bx, bz] = local(0, -2);
    lean = tilt ? (level(ax, az) - level(bx, bz)) / 4 : 0;
  }
  // Ground height at a local point relative to the current place.
  const lift = (x: number, z: number) => {
    const [a, b] = local(x, z);
    return level(a, b) - ty - z * lean;
  };
  const people: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pose: Pose;
    look: number;
  }[] = [];
  // Someone at a local point, facing local -Z when turn is 0.
  function person(
    x: number,
    z: number,
    turn: number,
    pose: Pose,
    look = people.length,
    y = 0,
  ) {
    const [a, b] = local(x, z);
    people.push({
      x: a,
      y: level(a, b) + y,
      z: b,
      yaw: angle + turn,
      pose,
      look,
    });
  }
  // Oriented rectangle: centre, half extents, then the cosine and sine of its turn.
  function solid(x: number, z: number, w: number, d: number) {
    const [a, b] = local(x, z);
    solids.push([a, b, w / 2, d / 2, Math.cos(angle), Math.sin(angle)]);
  }
  function shape(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    geo: T.BufferGeometry = unit,
    ry = 0,
    rz = 0,
    detail = false,
  ) {
    const [a, b] = local(x, z);
    // Room builders name colours. The matching finish follows from the colour.
    const s = room && surface === "paint" ? (finish[c] ?? surface) : surface;
    const key = [
      geo.id,
      s,
      detail,
      Math.floor((a + 400) / 36),
      Math.floor((b + 400) / 36),
    ].join();
    if (!batches.has(key))
      batches.set(key, { geo, m: [], c: [], detail, surface: s });
    const batch = batches.get(key)!;
    batch.m.push(
      new T.Matrix4().compose(
        new T.Vector3(a, y + ty + z * lean, b),
        new T.Quaternion().setFromEuler(
          new T.Euler(-Math.atan(lean), angle + ry, rz, "YXZ"),
        ),
        new T.Vector3(w, h, d),
      ),
    );
    batch.c.push(color.set(c).clone());
  }
  const cream = "#ece4ce",
    white = "#fffdf4",
    slate = "#434956",
    glass = "#38556a",
    brick = "#c05541",
    iron = "#362f34",
    gold = "#ae7542";
  const finish: Record<string, Surface> = {
    [glass]: "glass",
    "#a46e47": "wood",
    "#535a5e": "metal",
    "#e4e1d8": "gloss",
    [iron]: "dark",
    "#e5e3df": "plaster",
    "#edbfae": "plaster",
    "#9d8c82": "wood",
    "#244579": "plaster",
    "#ffffff": "glow",
    "#21a7d2": "glass",
  };
  // The DOM and scene share a single vector source. Rasterize at the
  // sign resolution so lettering stays crisp at grazing camera angles.
  let logo: HTMLImageElement | undefined;
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = cream,
    fg = "#252d3b",
    rotation = 0,
  ) {
    if (!browser) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((1024 * h) / w);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, canvas.height);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = text.split("|");
    const size = canvas.height / lines.length;
    ctx.font = "900 " + size * 0.86 + "px Arial";
    lines.forEach((line, i) => ctx.fillText(line, 512, (i + 0.53) * size, 960));
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const branded =
      !!room && text.replace("|", " ") === "SILVER OAK UNIVERSITY";
    if (branded && typeof Image !== "undefined") {
      if (!logo) {
        logo = new Image();
        logo.src = universityLogo;
      }
      const image = logo;
      const paint = () => {
        const scale = Math.min(canvas.width / 263, canvas.height / 75) * 0.94;
        const width = 263 * scale,
          height = 75 * scale;
        ctx.fillStyle = "#fffdf6";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          image,
          (canvas.width - width) / 2,
          (canvas.height - height) / 2,
          width,
          height,
        );
        map.needsUpdate = true;
        redraw?.();
      };
      if (image.complete && image.naturalWidth) queueMicrotask(paint);
      else image.addEventListener("load", paint, { once: true });
    }
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      branded
        ? new T.MeshBasicMaterial({ map })
        : new T.MeshStandardMaterial({ map, roughness: 0.55 }),
    );
    mesh.receiveShadow = !branded;
    const [a, b] = local(x, z);
    mesh.position.set(a, y + ty + z * lean, b);
    mesh.rotation.y = angle + rotation;
    world.add(mesh);
  }
  // Transparent or backlit panel drawn with canvas commands.
  const panel: Kit["canvas"] = (w, h, px, x, y, z, draw, options = {}) => {
    if (!browser) return;
    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = Math.round((px * h) / w);
    draw(canvas.getContext("2d")!, canvas.width, canvas.height);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      options.glow
        ? new T.MeshBasicMaterial({ map })
        : new T.MeshStandardMaterial({
            map,
            roughness: 0.5,
            transparent: !!options.clear,
            alphaTest: options.clear ? 0.25 : 0,
          }),
    );
    const [a, b] = local(x, z);
    mesh.position.set(a, y + ty + z * lean, b);
    mesh.rotation.y = angle + (options.rotation ?? 0);
    mesh.receiveShadow = !options.glow;
    world.add(mesh);
  };
  const kit: Kit = {
    world,
    shape,
    place,
    solid,
    person,
    lift,
    base: () => ty,
    local,
    use,
    get,
    sign,
    canvas: panel,
    rand,
    plants,
    ball,
    pole,
    unit,
  };
  function planter(x: number, z: number, size = 1) {
    shape(
      x,
      0.24 * size,
      z,
      0.6 * size,
      0.48 * size,
      0.6 * size,
      "#a84a38",
      pole,
    );
    shape(
      x,
      0.49 * size,
      z,
      0.72 * size,
      0.09 * size,
      0.72 * size,
      "#b45441",
      pole,
    );
    const [a, b] = local(x, z);
    plants.plant("areca", a, 0.42 * size, b, size * 0.85, rand() * 6.28);
  }
  function tree(x: number, z: number, h = 6) {
    solid(x, z, 0.5, 0.5);
    const [a, b] = local(x, z);
    plants.plant(
      rand() < 0.5 ? "treeA" : "treeB",
      a,
      0,
      b,
      h / 7,
      rand() * 6.28,
    );
  }
  function exhibit() {
    const wood = "#a46e47",
      navy = "#273957",
      tile = "#e4e1d8",
      metal = "#535a5e";
    const { seats = 0, pose = "sit" } = themeOf(room);
    // Chairs face -Z at turn 0. Some of them are taken, depending on the room.
    function chair(x: number, z: number, c = navy, turn = 0, taken = seats) {
      const cs = Math.cos(turn),
        sn = Math.sin(turn);
      const part = (
        dx: number,
        y: number,
        dz: number,
        w: number,
        h: number,
        d: number,
        colour: string,
        geo: T.BufferGeometry = unit,
        ry = 0,
      ) =>
        shape(
          x + dx * cs + dz * sn,
          y,
          z + dz * cs - dx * sn,
          w,
          h,
          d,
          colour,
          geo,
          turn + ry,
        );
      solid(x, z, 0.56, 0.54);
      use("plastic");
      part(0, 0.45, 0, 0.46, 0.045, 0.44, c);
      // Back built from three staves so it curves around the sitter.
      for (const k of [-1, 0, 1])
        part(
          k * 0.145,
          0.76,
          0.235 - Math.abs(k) * 0.03,
          0.16,
          0.34,
          0.025,
          c,
          unit,
          k * 0.35,
        );
      use("metal");
      for (const s of [-1, 1]) {
        part(s * 0.2, 0.6, 0.21, 0.026, 0.34, 0.026, metal, pole);
        for (const q of [-1, 1])
          part(s * 0.2, 0.22, q * 0.19, 0.026, 0.44, 0.026, metal, pole);
      }
      use("paint");
      if (rand() < taken) kit.person(x + 0.02 * sn, z + 0.02 * cs, turn, pose);
    }
    function desk(x: number, z: number, w: number, d: number, c = wood) {
      solid(x, z, w, d);
      shape(x, 0.78, z, w, 0.095, d, c);
      for (let s of [-1, 1])
        shape(x + s * (w * 0.5 - 0.09), 0.39, z, 0.11, 0.78, d - 0.05, c);
    }
    function screen(x: number, z: number) {
      shape(x, 1, z, 0.089, 0.4, 0.128, metal);
      shape(x, 1.26, z, 0.82, 0.48, 0.07, iron);
      use("glow");
      shape(x, 1.26, z + 0.037, 0.77, 0.429, 0.01, "#3f7fb0");
      shape(x, 1.44, z + 0.044, 0.77, 0.05, 0.006, "#1d3557");
      shape(x - 0.1, 1.25, z + 0.044, 0.42, 0.25, 0.006, "#dfe8ee");
      shape(x + 0.25, 1.25, z + 0.044, 0.18, 0.25, 0.006, "#a9c4d4");
      use("paint");
      shape(x, 0.85, z + 0.29, 0.52, 0.04, 0.21, iron);
    }
    // Classic roadster on a service ramp, seen side on. It points along X.
    function motorcycle(x: number, z: number, paint: string) {
      const chrome = "#535a5e",
        part = (
          dx: number,
          y: number,
          w: number,
          h: number,
          d: number,
          c: string,
          geo: T.BufferGeometry = unit,
          rz = 0,
          dz = 0,
        ) => shape(x + dx, 0.42 + y, z + dz, w, h, d, c, geo, 0, rz);
      shape(x, 0.36, z, 2.5, 0.1, 0.8, slate);
      for (const s of [-0.9, 0.9]) shape(x + s, 0.16, z, 0.12, 0.32, 0.7, iron);
      solid(x, z, 2.5, 0.8);
      for (const dx of [-0.68, 0.7]) {
        part(dx, 0.32, 0.56, 0.56, 0.56, iron, tyre);
        part(dx, 0.32, 0.47, 0.47, 0.2, chrome, tyre);
        for (let k = 0; k < 6; k++)
          part(dx, 0.32, 0.48, 0.01, 0.01, chrome, pole, (k * Math.PI) / 6);
        part(dx, 0.32, 0.1, 0.1, 0.14, chrome, ball);
        part(dx, 0.6, 0.5, 0.1, 0.13, paint, ball, dx > 0 ? -0.2 : 0.2);
      }
      for (const dz of [-0.09, 0.09]) {
        part(0.58, 0.66, 0.035, 0.78, 0.035, chrome, pole, 0.33, dz);
        part(-0.56, 0.52, 0.05, 0.38, 0.05, chrome, pole, -0.25, dz);
        part(0.36, 1.07, 0.26, 0.022, 0.022, chrome, unit, 0.15, dz * 3.6);
      }
      part(0.44, 1.05, 0.025, 0.025, 0.66, chrome);
      part(0.56, 0.9, 0.17, 0.19, 0.19, chrome, ball);
      part(0.64, 0.9, 0.03, 0.15, 0.15, cream, ball);
      part(0.16, 0.83, 0.58, 0.28, 0.3, paint, ball, 0.08);
      part(-0.32, 0.78, 0.56, 0.1, 0.27, iron, ball);
      part(-0.1, 0.62, 0.9, 0.04, 0.05, iron, unit, 0.08);
      part(0.3, 0.5, 0.05, 0.56, 0.05, iron, unit, 0.5);
      part(0.02, 0.34, 0.44, 0.24, 0.26, chrome, ball);
      part(0.1, 0.55, 0.2, 0.3, 0.2, slate, pole, -0.12);
      for (let k = 0; k < 5; k++)
        part(0.1, 0.46 + k * 0.05, 0.25, 0.012, 0.25, chrome, pole, -0.12);
      part(
        -0.4,
        0.24,
        0.085,
        0.9,
        0.085,
        chrome,
        pole,
        Math.PI / 2 - 0.05,
        0.16,
      );
      part(-0.28, 0.5, 0.26, 0.2, 0.06, paint, ball, 0, 0.13);
    }
    // Teaching skeleton on a wheeled stand, 1.7 m tall, facing the aisle.
    function skeleton(x: number, z: number, side: number) {
      const bone = "#e9dfc6",
        part = (
          dz: number,
          y: number,
          w: number,
          h: number,
          d: number,
          geo: T.BufferGeometry = ball,
          out = 0,
        ) => shape(x + out * side, y + 0.08, z + dz, w, h, d, bone, geo);
      solid(x, z, 0.7, 0.7);
      shape(x, 0.04, z, 0.62, 0.05, 0.62, iron, pole);
      shape(x - side * 0.1, 0.85, z, 0.03, 1.65, 0.03, "#535a5e", pole);
      part(0, 1.62, 0.19, 0.2, 0.155);
      part(0, 1.515, 0.11, 0.07, 0.1, ball, 0.045);
      for (const s of [-1, 1])
        shape(
          x + side * 0.088,
          1.7,
          z + s * 0.033,
          0.03,
          0.04,
          0.04,
          iron,
          ball,
        );
      for (let k = 0; k < 16; k++)
        part(0, 0.97 + k * 0.032, 0.045, 0.024, 0.05);
      for (let k = 0; k < 9; k++) {
        const w = 0.2 + Math.sin(0.5 + k * 0.27) * 0.12;
        shape(
          x + side * 0.05,
          1.14 + k * 0.034,
          z,
          0.18,
          0.25,
          w * 0.5,
          bone,
          rib,
        );
      }
      part(0, 1.3, 0.02, 0.2, 0.035, ball, 0.14);
      part(0, 1.45, 0.03, 0.025, 0.36);
      part(0, 0.93, 0.14, 0.13, 0.27);
      for (const s of [-1, 1]) {
        part(s * 0.19, 1.26, 0.035, 0.34, 0.035, pole);
        part(s * 0.2, 0.97, 0.03, 0.27, 0.045, pole);
        part(s * 0.2, 0.78, 0.03, 0.14, 0.06);
        part(s * 0.19, 1.435, 0.05, 0.05, 0.05);
        part(s * 0.195, 1.1, 0.045, 0.045, 0.05);
        part(s * 0.09, 0.69, 0.042, 0.44, 0.042, pole);
        part(s * 0.09, 0.46, 0.065, 0.065, 0.075);
        part(s * 0.09, 0.25, 0.035, 0.4, 0.05, pole);
        part(s * 0.09, 0.04, 0.2, 0.05, 0.07, ball, 0.05);
      }
    }
    function shelf(x: number, z: number) {
      solid(x, z, 2.8, 0.6);
      shape(x, 1.22, z, 2.8, 2.44, 0.56, white);
      for (let i = 0; i < 5; i++) {
        shape(x, 0.25 + i * 0.42, z + 0.23, 2.81, 0.049, 0.32, slate);
        for (let k = 0; k < 23; k++)
          shape(
            x - 1.26 + k * 0.114,
            0.44 + i * 0.42,
            z + 0.32,
            0.108,
            0.26 + rand() * 0.11,
            0.16,
            [brick, gold, glass, cream, "#57996b"][Math.floor(rand() * 5)],
          );
      }
    }
    if (outdoor) {
      shape(
        0,
        -0.17,
        0,
        65,
        0.3,
        66,
        room === "Tennis" ? "#418b77" : "#bcb59a",
      );
      for (let i = -16; i <= 16; i += 4)
        for (let s of [-1, 1]) {
          tree(i, s * 19, 6);
          tree(s * 16, i, 7);
        }
      if (room === "Swimming Pool") {
        shape(0, 0.02, -3, 22, 0.06, 15, "#21a7d2");
        solid(0, -3, 22, 15);
        for (let i = -10; i <= 10; i += 2)
          shape(i, 0.056, -3, 0.18, 0.012, 14.5, "#136891");
        architecture(kit).building({
          id: "Pool",
          name: "Pool house",
          position: [0, -14],
          dimensions: [28, 12],
          height: 6.6,
          floors: 2,
          rotation: 0,
          style: "plain",
          label: "",
          footprint: "",
          confidence: "low",
        });
        place();
        use("paint");
        for (let x = -14; x <= 14; x += 4)
          shape(x, 3, -13.33, 0.28, 6.5, 0.37, brick);
      } else if (room === "Cricket") {
        for (let i = -8; i <= 8; i += 4) {
          for (let j = -13; j <= 2; j += 5)
            shape(i, 2.5, j, 0.085, 5, 0.085, "#31553a");
          for (let j = 0; j < 25; j++)
            shape(i, j * 0.2, -5.5, 0.022, 0.022, 15, "#438854");
        }
        for (let i = -6; i <= 6; i += 4) {
          shape(i, 0, -6, 2.2, 0.02, 15, "#c7ac81");
          for (let a = -1; a <= 1; a++)
            shape(i + a * 0.13, 0.38, -12, 0.045, 0.78, 0.045, white);
        }
      } else {
        shape(
          0,
          0.01,
          0,
          17,
          0.05,
          29,
          room === "Pickleball"
            ? "#926674"
            : room === "Tennis"
              ? "#305399"
              : "#7997b0",
        );
        for (let s of [-1, 1]) {
          shape(s * 7.5, 0.046, 0, 0.08, 0.02, 27, white);
          shape(0, 0.046, s * 13.5, 15, 0.02, 0.08, white);
          if (room === "Basketball & Skating") {
            shape(0, 0.065, s * 10, 5, 0.05, 5, "#d6b450", pole);
            shape(0, 1.87, s * 13.7, 0.17, 3.74, 0.17, iron);
            shape(0, 3.51, s * 13.38, 1.88, 1.18, 0.12, white);
            shape(0, 3.09, s * 12.93, 0.49, 0.046, 0.49, brick, pole);
          } else {
            shape(s * 5.5, 0.056, 0, 0.09, 0.02, 27, white);
            shape(s * 7.8, 0.62, 0, 0.095, 1.24, 0.095, iron);
            for (let j = 0; j < 18; j++)
              shape(
                0,
                0.08 + j * 0.059,
                0,
                15.6,
                0.026,
                0.026,
                j === 17 ? white : iron,
              );
            solid(0, 0, 15.6, 0.16);
          }
        }
      }
      return;
    }
    const { board, crowd } = interior(room, kit);
    sign(room.toUpperCase(), 0, 3.3, -8.8, 4.6, 0.42, navy, white);
    if (room === "E-B Foyer 2" || room === "Admission Cell 2") {
      const elevator = room === "E-B Foyer 2";
      for (let s of [-1, 1]) {
        const x = s * (elevator ? 1.85 : 1.08);
        shape(x, 1.57, -8.72, 2.15, 3.13, 0.42, elevator ? metal : wood);
        for (let t of [-1, 1])
          shape(
            x + t * 0.471,
            1.44,
            -8.48,
            0.882,
            2.78,
            0.06,
            elevator ? "#989084" : glass,
          );
        sign(
          elevator ? "LIFT" : "ADMISSION",
          x,
          3.2,
          -8.39,
          2.04,
          0.36,
          elevator ? navy : wood,
          white,
        );
      }
      for (let s of [-1, 1]) planter(4 * s, -7, 1.55);
    } else if (room === "Mock Aircraft Classroom (Aviation)") {
      for (let s of [-1, 1]) {
        shape(s * 2.05, 1.87, -0.5, 0.2, 3.8, 16, cream);
        solid(s * 2.05, -0.5, 0.2, 16);
        for (let i = -7; i < 7; i += 2) {
          shape(s * 1.95, 2, i, 0.19, 0.68, 0.61, glass, ball);
          chair(s * 1.17, i, wood);
        }
      }
      shape(0, 1.85, -8.48, 4, 3.7, 0.43, white);
      shape(1.51, 1.4, -8.15, 1, 2.8, 0.28, brick);
      screen(-0.83, -8);
    } else if (room === "Central Instrumentation Lab (Science)") {
      // Steel cupboards, blue drying ovens and green-topped benches
      for (let i = 0; i < 7; i++) {
        const x = -5.4 + i * 1.8;
        use("plastic");
        shape(x, 1, -8.4, 1.7, 2, 0.7, i % 3 ? "#59646f" : "#9fb0ba");
        use("dark");
        shape(x, 1, -8.04, 0.02, 1.9, 0.02, "#2e343a");
        use("metal");
        for (const k of [-0.1, 0.1])
          shape(x + k, 1.05, -8.03, 0.02, 0.3, 0.03, "#d8d8d4");
        use("paint");
        solid(x, -8.4, 1.7, 0.7);
      }
      for (const z of [-5.6, -3.9, -2.2]) {
        use("carpaint");
        shape(-6.1, 0.85, z, 1.2, 1.5, 1.3, "#2457a6");
        use("metal");
        shape(-5.48, 0.8, z, 0.03, 1, 0.95, "#c8cdd0");
        shape(-5.43, 0.8, z + 0.5, 0.06, 0.34, 0.04, "#e6e8e8");
        use("glow");
        shape(-5.48, 1.46, z - 0.3, 0.03, 0.1, 0.3, "#ff8a4a");
        use("paint");
        solid(-6.1, z, 1.2, 1.3);
      }
      for (const z of [-4.6, -1.4]) {
        desk(0.6, z, 5.2, 1.3, "#2f9e63");
        for (let i = -2; i <= 2; i++) {
          const x = 0.6 + i * 1.02;
          if (i % 2) {
            // Microscope
            use("plastic");
            shape(x, 0.86, z, 0.2, 0.05, 0.28, "#eceff0");
            shape(x, 1.03, z - 0.1, 0.06, 0.34, 0.07, "#eceff0");
            shape(x, 1.2, z, 0.06, 0.24, 0.06, "#26282c", pole, 0, 0.3);
            shape(x, 0.97, z + 0.02, 0.17, 0.02, 0.16, "#26282c");
          } else {
            use("glass");
            shape(x, 0.93, z, 0.13, 0.2, 0.13, "#7fb7c9", pole);
            shape(x + 0.22, 0.9, z + 0.14, 0.09, 0.14, 0.09, "#d98a4a", pole);
            shape(x - 0.2, 0.92, z + 0.1, 0.07, 0.18, 0.07, "#7ac08c", pole);
          }
          use("paint");
          chair(x, z + 1, iron);
        }
      }
      desk(5.9, 2.6, 1.2, 2, white);
      screen(5.9, 2.6);
    } else if (room === "Super Computer") {
      desk(0, -3, 4, 1.4, wood);
      screen(0, -3);
      chair(0, -1.8, iron);
      shape(1.62, 1.31, -3, 0.5, 1, 0.78, iron);
      shape(0, 1.96, -8.72, 6.3, 2, 0.14, white);
    } else if (room === "EV Charging & Parking") {
      shape(0, 0.01, -1, 11, 0.008, 12, "#449b72");
      for (let i = -4; i <= 4; i += 2) {
        shape(i, 0.02, -1, 0.063, 0.015, 12, "#f5cd64");
        solid(i, -4, 0.81, 2.8);
        for (let z of [-4.9, -3.1])
          shape(i, 0.398, z, 0.24, 0.78, 0.78, iron, ball);
        shape(i, 0.78, -4, 0.67, 0.68, 1.91, glass, ball);
        shape(i, 0.99, -4, 0.6, 0.21, 1.58, iron);
        shape(i, 1.16, -3.23, 0.86, 0.09, 0.12, iron);
      }
    } else if (["Admission Cell 1.3", "Admission Cell 2.2"].includes(room)) {
      const fabric = room.includes("1.3") ? slate : "#74aa94";
      for (let s of [-1, 1])
        for (let j = -5; j <= 1; j += 5) {
          shape(s * 4, 0.42, j, 1.3, 0.82, 4, fabric);
          shape(s * 4.61, 0.89, j, 0.27, 1.1, 4, fabric);
          for (let a of [-1, 1])
            shape(s * 4, 0.86, j + 1.92 * a, 1.32, 0.66, 0.24, fabric);
          solid(s * 4, j, 1.3, 4);
          desk(s * 2.29, j, 0.93, 2.55, wood);
        }
    } else if (
      room === "OPD" ||
      room === "OPD 2" ||
      room === "Advance Nursing Lab (Nursing)" ||
      room === "Derma clinic room inside"
    ) {
      const clinic = room.startsWith("Derma");
      for (let x of clinic ? [0] : [-3, 3]) {
        desk(x, -2, 0.95, 2.1, clinic ? white : iron);
        use("cloth");
        shape(x, 0.88, -2, 0.92, 0.12, 2.06, clinic ? "#e8dfe2" : "#33405a");
        shape(x, 0.99, -2.8, 0.62, 0.12, 0.38, cream);
        shape(x, 0.95, -1.5, 0.94, 0.03, 0.9, "#8fc4bd");
        use("paint");
        if (room === "OPD")
          for (let s of [-1, 1]) {
            shape(x + s * 0.55, 2.1, -2, 0.04, 0.04, 2.2, white);
            for (let t of [-1, 1]) {
              shape(x + s * 0.55, 1.05, -2 + t * 1.1, 0.04, 2.1, 0.04, white);
              shape(x, 2.1, -2 + t * 1.1, 1.1, 0.04, 0.04, white);
            }
          }
      }
      if (room === "OPD 2") shape(1, 1.78, -2, 0.15, 3.45, 6, "#228579");
      desk(-5, -5, 1.6, 0.8, white);
      screen(-5, -5);
      chair(-5, -4.1, navy, 0, 1);
      for (const z of [3.6, 4.5, 5.4]) chair(-5.9, z, navy, -Math.PI / 2);
      crowd([
        [clinic ? 0.95 : -2.1, -2.3, Math.PI / 2, "stand", 4],
        [clinic ? 1.5 : 3.9, -1.2, 1.9, "talk", 7],
      ]);
    } else if (room === "Hydroponics Lab") {
      for (let x of [-4.6, -2.1, 2.1, 4.6]) {
        solid(x, -1, 1.54, 11);
        for (let s of [-1, 1])
          for (let i = -6; i < 5; i += 2)
            shape(x + 0.71 * s, 1.66, i, 0.047, 3.32, 0.047, metal);
        for (let h = 0.57; h < 3.1; h += 0.58) {
          shape(x, h, -1, 1.52, 0.075, 10.8, white);
          for (let i = 0; i < 38; i++)
            shape(
              x + Math.sin(i * 8) * 0.33,
              h + 0.18,
              -6 + i * 0.27,
              0.45,
              0.32,
              0.41,
              i % 2 ? "#639239" : "#7da335",
              leaf,
              i,
            );
        }
      }
    } else if (room === "Anatomy Museum (Physiotherapy)") {
      for (let s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const x = s * 3,
            z = i * 2.63 - 5.7;
          if (i % 2) {
            skeleton(x, z, -s);
            continue;
          }
          // Display table with a labelled panel and model skulls
          shape(x, 0.83, z, 1.28, 0.08, 1.28, wood, pole);
          shape(x, 0.42, z, 0.14, 0.8, 0.14, wood, pole);
          shape(x, 0.03, z, 0.7, 0.05, 0.7, wood, pole);
          for (const k of [-0.3, 0.3]) {
            shape(x + k, 0.9, z + 0.1, 0.2, 0.05, 0.2, iron, pole);
            shape(x + k, 1.03, z + 0.1, 0.16, 0.18, 0.2, "#e9dfc6", ball);
            shape(x + k, 0.96, z + 0.17, 0.1, 0.08, 0.1, "#e9dfc6", ball);
            for (const e of [-0.035, 0.035])
              shape(x + k + e, 1.03, z + 0.19, 0.04, 0.04, 0.03, iron, ball);
          }
          solid(x, z, 1.28, 1.28);
        }
    } else if (room === "Drone - Assembly Area") {
      for (let i of [-1, 1]) {
        desk(i * 2.9, -2, 3.5, 3, white);
        shape(i * 2.9, 1.23, -2, 0.69, 0.32, 0.69, slate, pole);
        for (let j of [-1, 1])
          for (let k of [-1, 1]) {
            shape(
              i * 2.9 + j * 0.56,
              1.24,
              -2 + k * 0.56,
              1.62,
              0.09,
              0.09,
              iron,
              unit,
              -j * k * 0.78,
            );
            shape(
              i * 2.9 + j * 1.06,
              1.35,
              -2 + k * 1.06,
              0.85,
              0.038,
              0.85,
              iron,
              pole,
            );
          }
      }
    } else if (room === "Posture Lab (Physiotherapy)") {
      for (let i = 0; i < 12; i++) {
        if (i === 0)
          shape(0, 1.43, -6, 0.025, 2.87, 0.04, metal, unit, 0, 0, true);
        shape(0, 0.3 + i * 0.215, -6, 2.4, 0.018, 0.02, metal);
        shape(-1.19 + i * 0.215, 1.53, -6, 0.018, 2.5, 0.02, metal);
      }
      desk(4, -4, 2.7, 1, cream);
      screen(4, -4);
      chair(4, -3);
      shape(-2, 1, -1, 0.06, 2, 0.07, iron);
      shape(-2, 2, -1, 0.39, 0.26, 0.3, iron);
      solid(-2, -1, 0.4, 0.4);
    } else if (room === "Library 2") {
      for (let i = -5; i < 5; i += 3) for (let s of [-1, 1]) shelf(s * 4, i);
      for (let s of [-1, 1]) {
        desk(s * 3.7, 5, 3.1, 1, cream);
        screen(s * 3.7, 5);
      }
    } else if (
      [
        "PM & GC lab (Design)",
        "Psychology Lab",
        "Foundation Studio (Design)",
      ].includes(room)
    ) {
      for (let s of [-1, 1]) {
        for (let i = -5; i <= 2; i += 3) {
          desk(3.7 * s, i, 3.3, 1.5, white);
          chair(3.7 * s, i + 1.19);
          if (room.startsWith("PM")) {
            shape(3.7 * s, 1.12, i, 0.54, 0.56, 0.27, cream);
            shape(3.7 * s, 1.33, i, 0.76, 0.17, 0.26, glass);
          }
        }
        shape(
          3.7 * s,
          2.14,
          -8.79,
          4.6,
          1.56,
          0.12,
          room.startsWith("Foundation") ? wood : white,
        );
      }
    } else if (room === "Airframe Lab (Aviation)") {
      for (let x of [-4, 0, 4]) {
        const blue = "#2273a6";
        shape(x, 0.28, -3, 3, 0.34, 2.3, blue);
        solid(x, -3, 3, 2.3);
        for (let s of [-1, 1]) {
          shape(x + 1.35 * s, 1.65, -3, 0.14, 3, 0.13, blue);
          shape(
            x + 0.48 * s,
            2.46,
            -3,
            0.11,
            1.46,
            0.12,
            metal,
            unit,
            0,
            -s * 0.65,
          );
        }
        shape(x, 1.97, -3, 0.25, 1.79, 0.22, metal);
        shape(x, 3, -3, 2.84, 0.12, 0.12, blue);
        shape(x, 1, -3, 1.23, 1.23, 0.67, iron, ball);
        shape(x, 1, -2.73, 0.55, 0.55, 0.17, metal, ball);
      }
    } else if (room === "Mock Aircraft Inside (Aviation)") {
      shape(0, 1.55, -2, 13.5, 3.12, 3.15, white, ball);
      solid(0, -2, 12.2, 3.3);
      shape(-5, 1.87, -2, 3.1, 1.25, 2.43, glass, ball);
      for (let x = -3; x <= 4; x++)
        shape(x, 1.79, -0.5 - 0.037 * x * x, 0.54, 0.71, 0.2, glass, ball);
      shape(0, 2.64, -1, 8, 0.1, 0.12, brick);
    } else if (room === "Institute of Design" || room === "Museum (Design)") {
      const design = room.startsWith("Institute");
      if (design) {
        for (let i = -18; i <= 18; i++)
          shape(
            i * 0.24,
            1.9,
            -8.58,
            0.218,
            2 + rand(),
            0.08,
            [brick, gold, glass, wood, "#449986"][
              (i % 5) + 2 < 0 ? 0 : (i + 20) % 5
            ],
            unit,
            0,
            0.35 * Math.sin(i),
          );
        shape(0, 0.64, -3, 6, 1.28, 2, wood);
        shape(0, 1.3, -3, 6.22, 0.12, 2.2, cream);
        solid(0, -3, 6, 2);
      } else {
        for (let i = -7; i < 7; i++)
          for (let j = -9; j < 9; j++)
            if ((i + j) % 2 === 0)
              shape(i + 0.5, 3.85, j + 0.5, 0.99, 0.07, 0.99, slate);
        for (let i = -1; i <= 1; i++) {
          desk(i * 4, -3, 2.4, 4, wood);
          for (let j = 0; j < 9; j++)
            shape(
              i * 4 + Math.sin(j) * 0.45,
              1.3,
              -4 + j * 0.29,
              0.52,
              0.5 + rand(),
              0.5,
              j % 2 ? gold : wood,
              leaf,
              j * 0.7,
              0.65,
            );
        }
      }
    } else if (room === "Table Tennis") {
      for (let x of [-4, 0, 4])
        for (let z of [-4, 1]) {
          desk(x, z, 1.63, 2.8, "#2768b1");
          shape(x, 0.96, z, 1.75, 0.25, 0.035, navy);
          shape(x, 0.84, z, 0.035, 0.018, 2.8, white);
          shape(x, 0.89, z + 0.47, 0.098, 0.098, 0.098, white, ball);
        }
    } else if (room === "E-Resource Studio") {
      // Acoustic foam, a camera on its tripod and a control desk
      use("cloth");
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 3; j++)
            shape(
              s * 6.84,
              1.2 + j * 0.9,
              -7.2 + i * 1.7,
              0.1,
              0.8,
              1.55,
              (i + j) % 2 ? "#2a2f3a" : "#59627a",
            );
      use("dark");
      for (let k = 0; k < 3; k++)
        shape(
          Math.cos(k * 2.09) * 0.2,
          0.68,
          0.4 + Math.sin(k * 2.09) * 0.2,
          0.04,
          1.36,
          0.04,
          "#1c1e22",
          pole,
        );
      shape(0, 1.46, 0.4, 0.22, 0.2, 0.42, "#1c1e22");
      shape(0, 1.46, 0.14, 0.13, 0.13, 0.16, "#3a3d44");
      solid(0, 0.4, 0.5, 0.5);
      use("paint");
      desk(-4.6, 2.6, 2.4, 0.9);
      screen(-5, 2.6);
      screen(-4, 2.6);
      chair(-4.5, 3.5, iron);
      shape(0, 1.93, -6, 7.5, 3.8, 0.11, "#69cc39");
      solid(0, -6, 7.5, 0.12);
      for (let s of [-1, 1]) {
        chair(s, -3.95, navy, Math.PI + s * 0.35);
        shape(s * 3, 1.3, 1, 0.075, 2.6, 0.075, iron);
        shape(s * 3, 2.5, 1, 1.03, 0.69, 0.24, white);
      }
    } else if (room === "Temple") {
      shape(0, 0.19, -4, 10, 0.38, 5, cream);
      solid(0, -4, 10, 5);
      shape(0, 3, -4, 8, 0.49, 3, white);
      for (let i = -3; i <= 3; i += 3) {
        shape(i, 1.66, -4, 0.45, 2.76, 0.48, white);
        shape(i, 1.65, -3.71, 0.31, 1.58, 0.07, gold);
        planter(i, -2.72);
      }
      for (let x of [-1.5, 1.5]) {
        shape(x, 1.43, -5, 2.4, 2.1, 0.26, brick);
        shape(x, 1.44, -4.8, 1, 1.66, 0.19, gold, leaf);
      }
    } else if (room.startsWith("Hostel Room")) {
      // Single beds against the left wall, study desks and wardrobes opposite
      const n = room.includes("3") ? 3 : 4;
      for (let i = 0; i < n; i++) {
        const z = -7.6 + i * 2.7,
          quilt = ["#23407a", "#e9e2cf", "#a8434f", "#3f7a68"][i];
        use("wood");
        shape(-5.75, 0.22, z, 2.15, 0.34, 1.05, "#a9743f");
        shape(-6.8, 0.62, z, 0.08, 1.05, 1.15, "#8a5a33");
        use("cloth");
        shape(-5.72, 0.48, z, 2.05, 0.2, 0.98, "#eeeae0");
        shape(-5.35, 0.57, z, 1.3, 0.08, 1.02, quilt);
        for (let k = 0; k < 9; k++)
          shape(
            -5.9 + (k % 5) * 0.28,
            0.613,
            z - 0.34 + ((k * 3) % 4) * 0.22,
            0.11,
            0.008,
            0.11,
            ["#f3c14b", "#e8605a", "#f4f1e6"][k % 3],
            pole,
          );
        shape(-6.42, 0.64, z, 0.42, 0.13, 0.66, "#f6f3ea");
        solid(-5.75, z, 2.15, 1.05);
        use("wood");
        // Open shelf over each bed
        shape(-6.72, 1.92, z, 0.28, 0.03, 1.2, "#6f4828");
        shape(-6.72, 2.26, z, 0.28, 0.03, 1.2, "#6f4828");
        for (const d of [-0.6, 0, 0.6])
          shape(-6.72, 2.09, z + d, 0.28, 0.34, 0.03, "#6f4828");
        use("paint");
        for (let k = 0; k < 4; k++)
          shape(
            -6.72,
            2.05,
            z - 0.5 + k * 0.07,
            0.18,
            0.24,
            0.05,
            [brick, glass, gold, white][k],
          );
        // Desk, lamp and chair under the window
        const dz = -7 + i * 2.5;
        desk(6.2, dz, 0.75, 1.25);
        shape(6.15, 0.85, dz - 0.25, 0.2, 0.05, 0.28, brick);
        shape(6.35, 0.95, dz + 0.42, 0.05, 0.26, 0.05, iron, pole);
        use("glow");
        shape(6.28, 1.1, dz + 0.42, 0.16, 0.08, 0.16, "#ffe2a6", pole);
        use("paint");
        chair(5.45, dz, "#6b4a33", -Math.PI / 2, i === 1 ? 1 : 0);
      }
      // Wardrobes on the end wall
      for (let i = 0; i < n; i++) {
        const x = -1.9 + i * 1.02;
        use("wood");
        shape(x, 1.1, -8.55, 1, 2.2, 0.6, "#b9844a");
        use("dark");
        shape(x + 0.49, 1.1, -8.24, 0.015, 2.1, 0.01, "#5f3c20");
        use("metal");
        shape(x + 0.36, 1.15, -8.22, 0.02, 0.26, 0.03, "#d8d8d4");
      }
      solid(-1.9 + ((n - 1) * 1.02) / 2, -8.55, n * 1.02, 0.6);
      use("cloth");
      shape(0, 0.014, -2.4, 2.6, 0.02, 3.6, "#7a3b4b");
      use("paint");
      kit.person(-4.5, -7.6 + 2.7, -Math.PI / 2, "sit", 3, 0.04);
      crowd([[1.1, -3.2, 1.2, "phone", 10]]);
    } else if (room === "Mess" || room === "Ignite Auditorium") {
      for (let s of [-1, 1])
        for (let z = -4; z <= 3; z += 2.66) {
          if (room === "Mess") {
            desk(s * 3, z, 3.6, 1, "#a8afb3");
            for (let d of [-1, 1]) {
              shape(s * 3, 0.42, z + d * 0.72, 3.4, 0.08, 0.34, metal);
              for (const k of [-1.1, 0.1, 1.2])
                if (rand() < seats)
                  kit.person(
                    s * 3 + k,
                    z + d * 0.74,
                    d > 0 ? 0 : Math.PI,
                    pose,
                  );
              for (const k of [-1.1, 0.1, 1.2]) {
                shape(
                  s * 3 + k,
                  0.84,
                  z + d * 0.24,
                  0.36,
                  0.025,
                  0.28,
                  "#d5d9db",
                );
                shape(
                  s * 3 + k,
                  0.87,
                  z + d * 0.24,
                  0.12,
                  0.04,
                  0.12,
                  "#d9a441",
                  pole,
                );
              }
              solid(s * 3, z + d * 0.86, 3.4, 0.5);
            }
          } else for (let a = 1; a <= 5; a++) chair(s * a, z, "#357b84");
        }
      if (room === "Ignite Auditorium") {
        desk(0, -6, 6, 1, white);
        shape(0, 2, -8.72, 5, 1.56, 0.09, white);
      }
    } else if (
      room === "Mushroom Cultivation and Research Lab" ||
      room === "Plant Tissue Culture Lab (Science)"
    ) {
      for (let x of [-3, 3]) {
        desk(x, -2, 3, 2, room.startsWith("Plant") ? white : "#3275ad");
        shape(x, 1.92, -3, 3, 2, 0.21, glass);
        for (let s of [-1, 1]) shape(x + s * 1.49, 1.92, -2, 0.12, 2, 2, metal);
        shape(x, 2.88, -2, 3.12, 0.19, 2.16, white);
        for (let j = 0; j < 6; j++)
          shape(x - 1.12 + j * 0.43, 1.06, -1.8, 0.25, 0.45, 0.24, cream, pole);
      }
    } else if (room === "Ignite: Incubator & Co-Working Space") {
      for (let s of [-1, 1])
        for (let j = -6; j < 5; j += 3) {
          // Low screens between shared desks
          use("cloth");
          shape(s * 2.6, 0.62, j, 0.1, 1.24, 2.6, "#3a6f86");
          use("metal");
          shape(s * 2.6, 1.26, j, 0.12, 0.03, 2.6, "#d8dadb");
          use("paint");
          solid(s * 2.6, j, 0.19, 2.6);
          desk(s * 4.6, j, 2.6, 1.1);
          for (const k of [-0.65, 0.65]) {
            screen(s * 4.6 + k, j - 0.2);
            chair(s * 4.6 + k, j + 0.9, "#e2662b", 0, 0.6);
          }
        }
      sign("IGNITE", 0, 1.94, -8.66, 4, 1, white, brick);
    } else if (
      room === "Fronius Innovation & Skill Centre" ||
      room === "Royal Enfield"
    ) {
      if (room === "Royal Enfield") {
        ["#1f2a24", "#7c1f22", "#23272e", "#5b5f3a"].forEach((c, i) => {
          motorcycle(4, -6.4 + i * 2.7, c);
          motorcycle(-4, -6.4 + i * 2.7, ["#7c1f22", "#23272e"][i % 2]);
        });
        // Tool wall and bench at the far end
        desk(0, -8.1, 4, 0.8, slate);
        for (let k = 0; k < 14; k++)
          shape(
            -1.6 + k * 0.245,
            1.5,
            -8.8,
            0.035,
            0.2 + (k % 4) * 0.07,
            0.03,
            metal,
          );
        for (const s of [-1, 1])
          shape(s * 1.2, 0.98, -8.1, 0.6, 0.3, 0.4, brick);
      } else
        for (let i = -5; i <= 4; i += 3) {
          solid(4, i, 2.5, 2.4);
          shape(4, i * 0 + 0.55, i, 2, 1, 1.6, slate);
          shape(4, 1.77, i - 0.92, 2, 2.55, 0.18, brick);
          shape(4, 0.81, i + 1.02, 1.9, 1.62, 0.26, slate);
          shape(-5, 0.56, i, 1.3, 1.15, 2.1, brick);
          solid(-5, i, 1.3, 2.1);
          for (let k = 0; k < 6; k++)
            shape(-4.33, 0.18 + k * 0.16, i, 0.06, 0.04, 2, iron);
        }
      for (let s of [-1, 1]) shape(2 * s, 0.01, 0, 0.07, 0.01, 17, "#eabe39");
    } else if (room === "Library") {
      for (let i = -4; i <= 4; i += 4) shelf(i, -7.6);
      for (let i = -4; i <= 4; i += 4) shelf(i, -5.6);
      ["Engineering", "Science", "Design"].forEach((t, i) =>
        sign(t, i * 4 - 4, 2.68, -5.2, 1.6, 0.3, navy, white),
      );
      // Column, issue desk and a librarian
      shape(0, 2, -0.9, 0.7, 4, 0.7, "#eceef3");
      solid(0, -0.9, 0.7, 0.7);
      desk(-4.6, 5.9, 2.6, 0.8);
      screen(-4.9, 5.9);
      crowd([
        [-4.3, 6.8, 0, "stand", 8],
        [1.9, -4.3, 0.2, "phone", 3],
        [-2, -4.3, -0.4, "stand", 6],
      ]);
      for (let x of [-3, 3])
        for (let z of [-3, 1.3]) {
          desk(x, z, 3.4, 1.2, wood);
          for (let k = 0; k < 5; k++)
            shape(
              x - 1.3 + k * 0.62,
              0.845,
              z + (k % 2 ? 0.28 : -0.28),
              0.3,
              0.04,
              0.22,
              [brick, white, glass, gold, cream][k],
              unit,
              k,
            );
          for (let a = -1; a <= 1; a++)
            for (let s of [-1, 1])
              chair(x + a, z + s * 1.02, "#1853ab", s > 0 ? 0 : Math.PI);
        }
    } else if (
      [
        "Computer Lab",
        "Drone Simulator Area & Offices",
        "MAC Lab (Design)",
        "Animation Lab",
        "Classroom",
        "Smart Classroom",
        "Drone Centre of Excellence",
      ].includes(room)
    ) {
      const plain = room === "Classroom";
      board(
        4.4,
        plain ? "board" : room === "Smart Classroom" ? "slide" : "code",
      );
      // Teaching platform with a lectern
      use("wood");
      shape(0, 0.07, -7.9, 7, 0.14, 1.8, "#9d7044");
      shape(-2.7, 0.66, -7.6, 0.62, 1.05, 0.5, "#8a5a33");
      shape(-2.7, 1.2, -7.6, 0.72, 0.05, 0.6, "#a8763f");
      use("paint");
      solid(-2.7, -7.6, 0.7, 0.6);
      kit.person(-1.7, -7.7, Math.PI + 0.25, "talk", plain ? 8 : 9, 0.14);
      solid(-1.7, -7.7, 0.45, 0.45);
      for (let x of [-3, 3])
        for (let z = -4; z <= 3; z += 2.3) {
          desk(
            x,
            z,
            3.95,
            plain ? 0.55 : 1,
            room === "Smart Classroom" ? wood : plain ? "#d9783c" : white,
          );
          for (let i = -1; i <= 1; i++) {
            chair(
              x + i * 1.25,
              z + (plain ? 0.62 : 0.86),
              room === "Smart Classroom" ? "#6b4a33" : iron,
            );
            if (!plain) screen(x + i * 1.25, z - 0.17);
            else
              shape(x + i * 1.25, 0.84, z, 0.24, 0.02, 0.3, i ? white : cream);
          }
        }
    } else if (room === "Conference Room") {
      for (let s of [-1, 1]) {
        desk(s * 1.4, -0.6, 1.15, 8, white);
        for (let i = -3.7; i <= 3; i += 1.22)
          chair(s * 2.35, i, navy, (s * Math.PI) / 2);
      }
      desk(0, -5.2, 4, 1.2, white);
      for (let x = -1.5; x <= 1.5; x++) chair(x, -6.25, navy, Math.PI);
      sign("SILVER OAK UNIVERSITY", 0, 1.96, -8.8, 4.6, 0.65, cream, brick);
    } else if (room === "Moot Court" || room === "Aryabhata Auditorium") {
      const court = room === "Moot Court";
      shape(0, 0.25, -6, 12, 0.5, 5, court ? wood : "#a09c98");
      solid(0, -6, 12, 5);
      if (court) {
        shape(0, 1.1, -6, 7, 1.44, 1, wood);
        for (let s of [-1, 1])
          shape(s * 2, 1, -4.7, 1.55, 1.23, 0.7, "#c09b6a");
      } else {
        shape(0, 1.95, -8.2, 12, 3, 0.24, iron);
        for (let k of [-4, 0, 4])
          sign("SILVER OAK|UNIVERSITY", k, 2, -8, 3, 1.2, iron, white);
        shape(-4, 1.12, -4.3, 0.84, 1.32, 0.62, wood);
        kit.person(-4, -4.9, Math.PI, "talk", 5, 0.5);
        for (let i = 0; i < 6; i++) {
          use("dark");
          shape(-5 + i * 2, 3.55, -4, 0.2, 0.26, 0.2, "#26282c", pole);
          use("glow");
          shape(-5 + i * 2, 3.41, -4, 0.16, 0.02, 0.16, "#fff3d0", pole);
        }
        use("paint");
      }
      for (let s of [-1, 1])
        for (let x = 1.35; x < 5.4; x += 0.91)
          for (let z = -1.6; z <= 4; z += 1.33) chair(s * x, z);
    } else if (room === "Jet Engine Lab (Aviation)") {
      for (let x of [-4.6, -1.55, 1.55, 4.6]) {
        shape(x, 0.39, -4, 2.45, 0.2, 1.84, brick);
        solid(x, -4, 2.5, 2);
        shape(x, 1.53, -4, 2.22, 2.22, 1.54, metal, ball);
        shape(x, 1.53, -3.56, 2.13, 2.13, 0.9, iron, ball);
        for (let j = 0; j < 27; j++)
          shape(
            x,
            1.53,
            -3.01,
            0.05,
            1.98,
            0.08,
            "#a49a8e",
            unit,
            0,
            j * 0.116,
          );
        shape(x, 1.53, -2.96, 0.5, 0.5, 0.38, slate, ball);
      }
    } else if (
      [
        "Pharmacognosy Lab",
        "Microbiotech Lab (Science)",
        "Human Anatomy and Physiology Lab",
        "Industrial Pharmacy Lab",
      ].includes(room)
    ) {
      for (let s of [-1, 1]) {
        desk(s * 3, -1, 2.1, 9, iron);
        for (let j = -4; j < 4; j++) {
          shape(s * 3, 1.06, j, 0.2, 0.44, 0.2, "#967251", pole);
          shape(s * 3, 1.32, j, 0.14, 0.14, 0.14, white, pole);
          shape(s * 2.6, 1.25, j, 0.046, 0.83, 0.046, metal);
        }
        shape(s * 2.6, 1.68, -0.5, 0.066, 0.066, 8, "#ffd22a");
      }
    } else if (room === "E-B Foyer 1") {
      for (let i = -2; i <= 2; i++)
        sign(
          ["Design", "Engineering", "Computer", "Science", "Nursing"][i + 2],
          i * 2.48,
          1.95,
          -8.82,
          2.27,
          0.53,
          [navy, gold, glass, "#197059", navy][i + 2],
          white,
        );
    } else if (room === "A Block Foyer") {
      shape(0, 0.05, -5, 9, 0.08, 6, "#719e38");
      shape(0, 1.8, -8.65, 10, 3.6, 0.15, "#225494");
      sign("SILVER OAK UNIVERSITY", 0, 2.46, -8.54, 6, 0.76, "#225494", white);
      shape(0, 0.58, -5, 1.48, 1.16, 1.48, cream, pole);
      solid(0, -5, 1.5, 1.5);
    } else {
      const aviation = room === "Aviation entrance",
        wellness = room === "Anushri Wellness Centre";
      shape(
        0,
        0.64,
        -3,
        5.5,
        1.28,
        2.35,
        aviation ? brick : wood,
        aviation ? pole : unit,
      );
      solid(0, -3, 5.5, 2.35);
      shape(0, 1.28, -3, 5.65, 0.14, 2.45, white, aviation ? pole : unit);
      sign(
        aviation
          ? "SOCAT"
          : room.startsWith("Derma")
            ? "DERMA ACADEMY"
            : wellness
              ? "ANUSHRI"
              : "SILVER OAK UNIVERSITY",
        0,
        1.88,
        -8.8,
        5,
        0.87,
        cream,
        wood,
      );
      for (let i = -2; i <= 2; i++) chair(i, -4.78, navy, Math.PI, 0.6);
      crowd([
        [0.6, -1.2, 0.1, "talk", 3],
        [-4.1, 1.4, 0.9, "phone", 6],
      ]);
      if (room.includes("Office")) screen(0, -3);
      if (room === "Management Offices")
        for (let i = -2; i <= 2; i++)
          for (let j = -6; j < 4; j++)
            shape(i * 0.47, 3.56, j, 0.25, 0.54, 0.34, "#e3bc72");
      for (let s of [-1, 1])
        for (let i = -3; i < 6; i += 2) planter(s * 5.9, i, 1.35);
    }
  }

  if (room) exhibit();
  if (room && !outdoor) bystanders(room, kit, solids);
  else buildGrounds(kit);
  plants.build(world, get("bark"));
  for (const { x, y, z, yaw, pose, look } of people) {
    const mesh = figure(look, pose);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    world.add(mesh);
  }
  if (room && !outdoor && browser) {
    // Tapered contact shading below furniture, generated locally.
    const base = document.createElement("canvas");
    base.width = 128;
    base.height = 128;
    const paint = base.getContext("2d")!;
    const gradient = paint.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, "#24180851");
    gradient.addColorStop(0.6, "#24180829");
    gradient.addColorStop(1, "#24180800");
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, 128, 128);
    const contactMap = new T.CanvasTexture(base);
    contactMap.colorSpace = T.SRGBColorSpace;
    const shade = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: contactMap,
        transparent: true,
        depthWrite: false,
      }),
      solids.length,
    );
    solids.forEach(([x, z, w, d], i) =>
      shade.setMatrixAt(
        i,
        new T.Matrix4().compose(
          new T.Vector3(x, 0.008, z),
          new T.Quaternion().setFromAxisAngle(
            new T.Vector3(1, 0, 0),
            -Math.PI / 2,
          ),
          new T.Vector3(2.9 * w + 0.4, 2.9 * d + 0.4, 1),
        ),
      ),
    );
    world.add(shade);
  }
  const details: T.InstancedMesh[] = [];
  for (const { geo, m, c, detail, surface } of batches.values()) {
    const mesh = new T.InstancedMesh(geo, get(surface), m.length);
    m.forEach((mat, i) => {
      mesh.setMatrixAt(i, mat);
      mesh.setColorAt(i, c[i]);
    });
    mesh.castShadow = !detail && surface !== "glow";
    mesh.receiveShadow = surface !== "glow";
    world.add(mesh);
    if (detail) details.push(mesh);
  }
  // Bucket the solids so each collision test checks only nearby shapes.
  const cells = new Map<string, number[][]>(),
    size = 6;
  for (const s of solids) {
    const ex = Math.abs(s[2] * s[4]) + Math.abs(s[3] * s[5]) + 0.5,
      ez = Math.abs(s[2] * s[5]) + Math.abs(s[3] * s[4]) + 0.5;
    for (let i = Math.floor((s[0] - ex) / size); i <= (s[0] + ex) / size; i++)
      for (
        let j = Math.floor((s[1] - ez) / size);
        j <= (s[1] + ez) / size;
        j++
      ) {
        const key = i + "," + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key)!.push(s);
      }
  }
  const blocked = (x: number, z: number, r: number) =>
    cells
      .get(Math.floor(x / size) + "," + Math.floor(z / size))
      ?.some(([a, b, w, d, c, s]) => {
        const dx = x - a,
          dz = z - b;
        return (
          Math.abs(dx * c - dz * s) < w + r && Math.abs(dx * s + dz * c) < d + r
        );
      }) ?? false;
  const inside = (x: number, z: number, ring: number[][]) => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [c, d] = ring[j];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit;
    }
    return hit;
  };
  const pass = (x: number, z: number, r = 0.36) =>
    (room
      ? outdoor
        ? Math.abs(x) < 14.7 && Math.abs(z) < 17
        : Math.abs(x) < 6.48 && Math.abs(z) < 8.5
      : layout.walkable.some((ring) => inside(x, z, ring))) &&
    !blocked(x, z, r);
  return {
    world,
    pass,
    blocked,
    details,
    night,
    time: plants.time,
    ground: level,
  };
}
