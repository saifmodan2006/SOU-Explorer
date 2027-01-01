import { universityLogo } from "./UniversityLogo";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import layout from "../data/campus-layout.json" with { type: "json" };
import { areaModel } from "./model";
import { survey, conflicts } from "./geo";
import * as T from "three";
export function buildCampus(room = "", redraw?: () => void) {
  const outdoor = [
    "Swimming Pool",
    "Cricket",
    "Basketball & Skating",
    "Tennis",
    "Pickleball",
  ].includes(room);
  const world = new T.Group(),
    solids: number[][] = [];
  let seed = 382481;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const color = new T.Color();
  const batches = new Map<
    string,
    { geo: T.BufferGeometry; m: T.Matrix4[]; c: T.Color[]; detail: boolean }
  >();
  const glazing = new T.BoxGeometry();
  const unit = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 12, 7),
    leaf = new T.IcosahedronGeometry(0.5, 0),
    pole = new T.CylinderGeometry(0.44, 0.5, 1, 9);
  let tx = 0,
    tz = 0,
    angle = 0;
  function local(x: number, z: number) {
    return [
      tx + x * Math.cos(angle) + z * Math.sin(angle),
      tz + z * Math.cos(angle) - x * Math.sin(angle),
    ];
  }
  function place(x = 0, z = 0, a = 0) {
    tx = x;
    tz = z;
    angle = a;
  }
  function solid(x: number, z: number, w: number, d: number) {
    const [a, b] = local(x, z),
      flip = Math.abs(Math.sin(angle)) > 0.5;
    solids.push([a, b, (flip ? d : w) / 2, (flip ? w : d) / 2]);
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
    if (c === glass && geo === unit) geo = glazing;
    const key = geo.id + "-" + detail + "-" + Math.floor((b + 10) / 24);
    if (!batches.has(key)) batches.set(key, { geo, m: [], c: [], detail });
    const batch = batches.get(key)!;
    batch.m.push(
      new T.Matrix4().compose(
        new T.Vector3(a, y, b),
        new T.Quaternion().setFromEuler(new T.Euler(0, angle + ry, rz, "YXZ")),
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
    map.anisotropy = 4;
    const branded = text.replace("|", " ") === "SILVER OAK UNIVERSITY";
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
        : new T.MeshLambertMaterial({ map }),
    );
    const [a, b] = local(x, z);
    mesh.position.set(a, y, b);
    mesh.rotation.y = angle + rotation;
    world.add(mesh);
  }
  // Original procedural paving based on the alternating dark and light stone courses.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#a09688";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 16; r++)
    for (let i = 0; i < 16; i++) {
      const v =
        Math.floor(rand() * 19) + (r % 3 !== 0 && i % 2 === 0 ? 73 : 184);
      ctx.fillStyle = "rgb(" + (v + 9) + " " + (v + 3) + " " + (v - 5) + ")";
      const x = i * 64,
        y = r * 64;
      ctx.fillRect(x + 1, y + 1, 62, 62);
      ctx.fillRect(x - 6, y + 18, 76, 28);
      ctx.fillStyle = "#ffffff38";
      ctx.fillRect(x + 1, y + 1, 62, 2);
    }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(13, 28);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const ground = new T.Mesh(
    new T.PlaneGeometry(65, 140),
    new T.MeshStandardMaterial({ map }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -42;
  ground.receiveShadow = true;
  if (!room) world.add(ground);
  else {
    ground.geometry.dispose();
    ground.material.dispose();
    map.dispose();
  }
  function planter(x: number, z: number, size = 1) {
    shape(
      x,
      0.31 * size,
      z,
      0.66 * size,
      0.63 * size,
      0.66 * size,
      "#9f4e32",
      pole,
    );
    shape(
      x,
      0.59 * size,
      z,
      0.72 * size,
      0.12 * size,
      0.72 * size,
      "#c97248",
      pole,
    );
    for (let i = 0; i < 9; i++)
      shape(
        x,
        0.92 * size,
        z,
        0.2 * size,
        (0.8 + rand() * 0.7) * size,
        0.18 * size,
        i % 2 ? "#64823d" : "#8da73d",
        leaf,
        i * 0.73,
        rand() * 1.6 - 0.8,
      );
  }
  function tree(x: number, z: number, h = 6) {
    solid(x, z, 0.58, 0.58);
    shape(x, h * 0.42, z, 0.46, h * 0.84, 0.46, "#674e39", pole);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39,
        u = Math.cos(a),
        v = Math.sin(a);
      shape(
        x + u * 0.75,
        h * 0.65,
        z + v * 0.75,
        0.19,
        h * 0.5,
        0.19,
        "#76604c",
        pole,
        -a,
        -0.62,
      );
      for (let j = 0; j < 7; j++) {
        const s = 0.8 + rand() * 1.3;
        shape(
          x + u * (1 + rand() * 1.8),
          h * 0.79 + rand() * 2.15,
          z + v * (1 + rand() * 1.8),
          s * 1.27,
          s,
          s * 1.12,
          ["#567d35", "#70933b", "#86a542", "#47713d", "#96b042"][j % 5],
          leaf,
          rand() * 3,
          rand() * 2,
        );
      }
    }
  }
  function bench(x: number, z: number) {
    solid(x, z, 2, 0.64);
    for (const a of [-0.72, 0.72])
      shape(x + a, 0.26, z, 0.24, 0.52, 0.52, "#92897e");
    for (let j = 0; j < 4; j++)
      shape(x, 0.56, z - 0.24 + j * 0.16, 2, 0.095, 0.145, "#ad6e42");
    shape(x, 0.91, z - 0.29, 2, 0.45, 0.1, "#985732");
  }
  function wing(
    x: number,
    z: number,
    a: number,
    width: number,
    floors: number,
    label: string,
    style: string,
    h: number,
    depth: number,
    base: string,
    collision: string,
  ) {
    place(x, z, a);
    if (collision === "footprint") solid(0, -depth / 2, width, depth);
    shape(0, h / 2, -depth / 2, width, h, depth, base);
    shape(0, h, -depth / 2, width + 0.45, 0.54, depth + 0.5, cream);
    shape(0, h + 0.42, -depth / 2, width, 0.36, depth, "#b5ab9f");
    for (const edge of [-0.14, 0.14 - depth])
      shape(0, h + 0.76, edge, width, 0.83, 0.24, cream);
    if (style !== "E" && floors > 3) {
      for (let j = -width / 2 + 2; j < width / 2 - 1; j += 2.6)
        for (let i = 0; i < 2; i++)
          shape(j, h + 0.94, -3.5 - i * 3, 2.47, 0.16, 2.83, "#405770");
      shape(-width / 2 + 2.6, h + 1.5, -9.1, 4, 2.27, 3.8, cream);
    }
    for (const side of [-1, 1]) {
      shape(
        side * (width / 2 - 0.1),
        h + 0.74,
        -depth / 2,
        0.24,
        1.3,
        depth,
        cream,
      );
      for (let j = 1; j < floors; j++)
        for (let k = 2; k < depth; k += 3)
          shape(
            side * (width / 2 + 0.03),
            (j * h) / floors + 1.6,
            -k,
            0.16,
            1.36,
            1.84,
            glass,
          );
    }
    for (let j = 1; j < floors; j++) {
      let y = (j * h) / floors + 1.55;
      for (let k = 2; k < width; k += 4) {
        let xx = k - width / 2,
          wide = style === "E" ? 3.15 : 2.24;
        shape(xx, y, 0.045, wide, 1.65, 0.12, glass);
        shape(xx, y + 0.69, 0.13, wide, 0.22, 0.095, "#263b4c");
        shape(xx, y, 0.13, 0.065, 1.7, 0.09, "#cbc7b9", unit, 0, 0, true);
        shape(xx, y - 0.86, 0.16, wide + 0.22, 0.17, 0.44, white);
        if ((k + j) % 3 === 0) {
          shape(
            xx + 0.82,
            y - 1,
            0.38,
            0.72,
            0.42,
            0.32,
            "#ceccc3",
            unit,
            0,
            0,
            true,
          );
          shape(
            xx + 0.82,
            y - 1,
            0.56,
            0.32,
            0.32,
            0.08,
            "#868584",
            ball,
            0,
            0,
            true,
          );
        }
      }
      if (style === "E" || style === "B")
        shape(0, y - 1.36, 0.28, width, 0.32, 0.64, "#d4bda3");
    }
    if (style === "E") {
      for (let i = -width / 2; i <= width / 2; i += 4)
        shape(i, h / 2 + 1.5, 0.36, 0.38, h - 3, 0.72, "#d0b897");
      shape(-width * 0.34, h / 2, 0.48, 4.2, h, 1.2, "#f2e9dc");
      shape(-width * 0.24, h / 2, 0.57, 1.8, h, 1.35, "#475565");
      for (let i = 0; i < 12; i++)
        shape(
          -width * 0.24 - 0.8 + i * 0.14,
          h / 2,
          1.27,
          0.04,
          h,
          0.12,
          "#85979b",
        );
      sign("BLOCK|E", -width * 0.34, 5, 1.1, 2.4, 1.4, "#f2e9dc");
      shape(0, 3.8, 0.9, 7, 0.36, 2.6, "#c6a37e");
      shape(4.3, 7, 0.66, 2.45, 12, 0.52, "#846a4c");
      for (let j = 0; j < 10; j++)
        shape(
          4.3,
          2.2 + j * 1.08,
          0.96,
          2.25,
          0.95,
          0.12,
          j % 2 ? "#b59466" : "#988267",
        );
    } else if (style === "hostel") {
      shape(0, h - 0.3, 0.55, width, 0.32, 0.65, brick);
      for (const s of [-1, 1])
        shape(s * (width / 2 - 1), h / 2, 0.3, 0.34, h, 0.55, brick);
      shape(width / 2 - 0.2, h * 0.37, 0.36, 1.6, h * 0.74, 1.2, "#6e92a9");
    } else {
      for (const s of [-1, 1])
        shape(s * (width / 2 - 0.55), h / 2, 0.28, 0.76, h, 0.72, cream);
    }
    if (label === "BLOCK D") {
      shape(5, 2.86, 0.43, 7, 0.62, 0.86, cream, unit, 0, -0.55);
      shape(3, 5.65, 0.34, 9, 0.86, 0.68, cream);
      sign(
        "ADITYA SILVER OAK INSTITUTE OF TECHNOLOGY",
        3,
        5.65,
        0.705,
        8.8,
        0.36,
        cream,
      );
      bench(5, 2);
      bench(-6, 2);
    }
    if (label === "BLOCK B") {
      for (let i = 0; i < 3; i++)
        shape(0, 0.1 + i * 0.13, 2 - i * 0.52, 14, 0.16 + i * 0.12, 0.6, slate);
      solid(0, 1, 14, 2.43);
      for (let s of [-1, 1])
        for (let k = 0; k < 4; k++)
          planter(s * (5 + k * 1.17), 2.4, 0.88 + rand() * 0.77);
    }
    if (label) {
      solid(0, 0.74, 5.4, 1.7);
      for (let i = 0; i < 3; i++)
        shape(
          0,
          0.065 + i * 0.125,
          1.44 - i * 0.42,
          5.4,
          0.13 + i * 0.25,
          0.48,
          slate,
        );
      shape(0, 1.56, 0.2, 4.2, 3.12, 0.32, "#263a42");
      for (let i = -2; i <= 2; i++) shape(i, 1.65, 0.42, 0.1, 3.28, 0.11, gold);
      shape(0, 3.18, 0.46, 4.24, 0.16, 0.16, gold);
      sign(label, 0, 4.04, style === "E" ? 2.23 : 0.63, 4, 0.79, cream, iron);
      for (const s of [-1, 1]) {
        planter(s * 3.5, 1, 1.24);
        planter(s * 4.45, 1, 0.78);
      }
    }
  }
  function exhibit() {
    const wood = "#a46e47",
      navy = "#273957",
      tile = "#e4e1d8",
      metal = "#535a5e";
    function chair(x: number, z: number, c = navy) {
      solid(x, z, 0.56, 0.52);
      shape(x, 0.48, z, 0.56, 0.11, 0.54, c);
      shape(x, 0.78, z + 0.25, 0.55, 0.61, 0.09, c);
      for (let s of [-1, 1])
        for (let q of [-1, 1])
          shape(x + s * 0.22, 0.22, z + q * 0.21, 0.045, 0.46, 0.045, metal);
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
      shape(x, 1.26, z + 0.04, 0.77, 0.429, 0.02, "#476582");
      shape(x, 0.85, z + 0.29, 0.52, 0.04, 0.21, iron);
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
        wing(0, -14, 0, 28, 2, "", "hostel", 6.6, 12, "#e7dcda", "footprint");
        place();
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
    const wall =
      room.startsWith("Management") ||
      room.startsWith("Admission") ||
      room.startsWith("Derma")
        ? wood
        : room === "Table Tennis"
          ? "#295842"
          : room.startsWith("Hostel")
            ? "#edbfae"
            : room === "E-Resource Studio"
              ? slate
              : room === "Moot Court"
                ? wood
                : room === "E-B Foyer 1"
                  ? "#bc1b24"
                  : room === "Aryabhata Auditorium"
                    ? "#244579"
                    : room === "Conference Room"
                      ? "#9d8c82"
                      : "#e5e3df";
    shape(
      0,
      -0.094,
      0,
      14,
      0.18,
      18,
      room === "Table Tennis" ? "#c94f49" : tile,
    );
    shape(0, 4, 0, 14, 0.17, 18, white);
    for (let i = -7; i <= 7; i++) {
      shape(i, 0.001, 0, 0.012, 0.004, 18, "#a6a398");
      shape(i, 3.896, 0, 0.016, 0.018, 18, "#afaead");
    }
    for (let i = -9; i <= 9; i++) {
      shape(0, 0.001, i, 14, 0.004, 0.012, "#a6a398");
      shape(0, 3.896, i, 14, 0.018, 0.016, "#afaead");
    }
    for (let s of [-1, 1]) {
      shape(s * 7, 2, 0, 0.2, 4, 18, wall);
      shape(0, 2, s * 9, 14, 4, 0.2, wall);
      for (let i = -6; i < 9; i += 3) {
        shape(s * 6.85, 2, i, 0.11, 1.66, 2.45, glass);
        shape(s * 6.77, 2, i, 0.08, 1.77, 0.07, cream);
        shape(s * 6.77, 1.17, i, 0.21, 0.09, 2.65, cream);
      }
    }
    for (let i = -4; i <= 4; i += 2)
      for (let j = -7; j <= 7; j += 3)
        shape(i + 0.5, 3.87, j + 0.5, 0.8, 0.05, 0.8, "#ffffff");
    sign(room.toUpperCase(), 0, 3.12, -8.85, 5.2, 0.57, navy, white);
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
      for (let i of [-4, 0, 4]) shelf(i, -7.8);
      desk(0, -2, 5.5, 1.78, "#289265");
      solid(-5, 1, 2, 3);
      shape(-5, 1, 1, 2, 2, 3, white);
      for (let i of [-2, -1, 0, 1, 2])
        shape(i, 1.08, -2, 0.3, 0.55, 0.3, glass, pole);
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
      room === "Derma clinic room inside"
    ) {
      const clinic = room.startsWith("Derma");
      for (let x of clinic ? [0] : [-3, 3]) {
        desk(x, -2, 1.57, 4, clinic ? white : iron);
        shape(x, 1, -3.6, 1.4, 0.32, 0.68, cream);
        if (room === "OPD")
          for (let s of [-1, 1]) {
            shape(x + s * 0.78, 2, -2, 0.046, 0.046, 4, metal);
            for (let t of [-1, 1])
              shape(x + s * 0.78, 1, -2 + t * 2, 0.045, 2, 0.045, metal);
          }
      }
      if (room === "OPD 2") shape(1, 1.78, -2, 0.15, 3.45, 6, "#228579");
      desk(-5, -5, 1.3, 1.22, glass);
      screen(-5, -5);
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
          shape(x, 0.83, z, 1.28, 0.12, 1.28, wood, pole);
          shape(x, 0.44, z, 0.18, 0.88, 0.18, wood);
          shape(
            x,
            1.36,
            z,
            0.68,
            0.91,
            0.09,
            [brick, "#64954e", cream, glass][i],
          );
          shape(x, 1.38, z + 0.1, 0.46, 0.51, 0.13, white, leaf);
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
      shape(0, 1.93, -6, 7.5, 3.8, 0.11, "#69cc39");
      solid(0, -6, 7.5, 0.12);
      for (let s of [-1, 1]) {
        chair(s, -3.95);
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
      const n = room.includes("3") ? 3 : 4;
      for (let i = 0; i < n; i++) {
        const x = 2.74 * (i - (n - 1) / 2);
        shape(x, 0.28, -5, 1.97, 0.56, 4.6, wood);
        solid(x, -5, 1.97, 4.6);
        shape(
          x,
          0.67,
          -5,
          1.97,
          0.22,
          4.58,
          ["#b5576f", "#dfae54", "#ad89aa", "#798aaa"][i],
        );
        shape(x, 1, -7.24, 1.97, 1.55, 0.16, wood);
        shape(x, 0.92, -6.64, 1.15, 0.27, 0.57, white, ball);
        shape(x, 2.58, -8.48, 2.41, 0.19, 0.79, wood);
      }
      desk(4, 2, 3, 1.3, wood);
      chair(4, 3);
    } else if (room === "Mess" || room === "Ignite Auditorium") {
      for (let s of [-1, 1])
        for (let z = -4; z <= 3; z += 2.66) {
          if (room === "Mess") {
            desk(s * 3, z, 3.6, 1, "#a8afb3");
            for (let d of [-1, 1]) {
              shape(s * 3, 0.47, z + d * 0.86, 3.4, 0.19, 0.5, metal);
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
      room === "Advance Nursing Lab (Nursing)" ||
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
          shape(s * 3, 1.76, j, 0.19, 3.53, 2.94, glass);
          solid(s * 3, j, 0.19, 2.94);
          shape(s * 3, 1.8, j - 1.42, 0.28, 3.6, 0.14, white);
        }
      sign("IGNITE", 0, 1.94, -8.66, 4, 1, white, brick);
    } else if (
      room === "Fronius Innovation & Skill Centre" ||
      room === "Royal Enfield"
    ) {
      for (let i = -5; i <= 4; i += 3) {
        solid(4, i, 2.5, 2.4);
        shape(4, i * 0 + 0.55, i, 2, 1, 1.6, slate);
        shape(4, 1.77, i - 0.92, 2, 2.55, 0.18, brick);
        shape(
          4,
          0.81,
          i + 1.02,
          1.9,
          1.62,
          0.26,
          room === "Royal Enfield" ? brick : slate,
        );
        shape(-5, 0.56, i, 1.3, 1.15, 2.1, brick);
        solid(-5, i, 1.3, 2.1);
        for (let k = 0; k < 6; k++)
          shape(-4.33, 0.18 + k * 0.16, i, 0.06, 0.04, 2, iron);
      }
      for (let s of [-1, 1]) shape(2 * s, 0.01, 0, 0.07, 0.01, 17, "#eabe39");
    } else if (room === "Library") {
      for (let i = -4; i <= 4; i += 4) shelf(i, -7);
      for (let x of [-3, 3])
        for (let z of [-3, 1.3]) {
          desk(x, z, 3.6, 1.4, cream);
          for (let a = -1; a <= 1; a++)
            for (let s of [-1, 1]) chair(x + a, z + s * 1.15, "#1853ab");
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
      sign(" ", 0, 1.93, -8.85, 5, 1.55, white);
      for (let x of [-3, 3])
        for (let z = -4; z <= 3; z += 2.3) {
          desk(x, z, 3.95, 1, room === "Smart Classroom" ? wood : white);
          for (let i = -1; i <= 1; i++) {
            chair(
              x + i * 1.25,
              z + 0.92,
              room === "Smart Classroom" ? wood : iron,
            );
            if (room !== "Classroom") screen(x + i * 1.25, z - 0.17);
          }
        }
    } else if (room === "Conference Room") {
      for (let s of [-1, 1]) {
        desk(s * 1.4, -0.6, 1.15, 8, white);
        for (let i = -3.7; i <= 3; i += 1.22) chair(s * 2.5, i);
      }
      desk(0, -5.2, 4, 1.2, white);
      for (let x = -1.5; x <= 1.5; x++) chair(x, -6.35);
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
        shape(-4, 1.12, -4.3, 0.84, 1.32, 0.62, cream);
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
      for (let i = -2; i <= 2; i++) chair(i, -4.78);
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
  else {
    // Leave a clear buffer around the interpreted campus and omit ambiguous roofs.
    const [gx, gz] = layout.gateOffsetXZ;
    const context = areaModel(
      survey.filter((f) => {
        if (conflicts.has(f.id)) return false;
        const points = (
          f.geometry.type === "Polygon"
            ? f.geometry.coordinates[0]
            : f.geometry.coordinates
        ) as number[][];
        return (
          points.every(([x]) => x < gx - 38) ||
          points.every(([x]) => x > gx + 38) ||
          points.every(([, z]) => z < gz - 115) ||
          points.every(([, z]) => z > gz + 29)
        );
      }),
      true,
    );
    context.position.set(-gx, -0.08, -gz);
    context.name = "Surroundings";
    world.add(context);
    // Gate portal and sidewall lettering
    for (const s of [-1, 1]) {
      solid(s * 3.14, 0, 1.42, 1.4);
      shape(s * 3.14, 2.78, 0, 1.42, 5.56, 1.4, brick);
      shape(s * 3.14, 0.16, 0, 1.49, 0.32, 1.48, "#9f4d41");
      shape(s * 2.29, 1.36, -0.9, 0.1, 2.72, 1.95, iron);
      for (let j = 0; j < 18; j++)
        shape(s * 2.18, 1.36, -1.93 + j * 0.11, 0.065, 2.55, 0.05, "#672e32");
      solid(s * 2.27, -0.9, 0.2, 2);
    }
    // Pale stone lintel, recessed fascia, coping, and terracotta piers.
    shape(0, 6.22, 0, 7.85, 1.67, 1.55, "#e2cfb1");
    shape(0, 7.1, 0, 8.06, 0.16, 1.79, "#fff8e7");
    shape(0, 5.38, 0, 7.92, 0.13, 1.68, "#a77d56");
    for (const side of [-1, 1]) {
      shape(0, 6.22, side * 0.79, 7.7, 1.51, 0.07, "#fffdf6");
      sign(
        "SILVER OAK|UNIVERSITY",
        0,
        6.22,
        side * 0.837,
        5.27,
        1.5,
        "#fffdf6",
        brick,
        side === 1 ? 0 : Math.PI,
      );
      const x = side * 3.14;
      shape(x, 0.28, 0, 1.59, 0.54, 1.58, "#934132");
      shape(x, 0.6, 0, 1.55, 0.11, 1.54, "#e2c7a4");
      shape(x, 5.2, 0, 1.56, 0.28, 1.55, "#ab4936");
      for (let j = 0; j < 14; j++)
        shape(x, 0.83 + j * 0.307, 0.71, 1.4, 0.019, 0.016, "#a84431");
      for (const edge of [-1, 1])
        shape(x + edge * 0.63, 2.91, 0.736, 0.1, 4.44, 0.07, "#d47759");
      shape(x, 4.3, 0.81, 0.32, 0.52, 0.16, "#513f37");
      shape(x, 4.3, 0.905, 0.24, 0.36, 0.045, "#ffe8b7");
    }
    shape(6.75, 1.25, 0, 6.1, 2.5, 0.65, "#ad4c3e");
    shape(6.75, 2.56, 0, 6.18, 0.15, 0.88, cream);
    shape(6.71, 1.6, 0.35, 5.12, 1.55, 0.12, "#ac8251");
    sign("SILVER OAK|UNIVERSITY", 6.71, 1.6, 0.42, 4.98, 1.42);
    solid(6.75, 0, 6.1, 0.8);
    for (const b of layout.buildings) {
      wing(
        b.position[0],
        b.position[1],
        (b.rotation * Math.PI) / 180,
        b.dimensions[0],
        b.floors,
        b.label,
        b.style,
        b.height,
        b.dimensions[1],
        b.material,
        b.collision,
      );
    }
    place(17, -45, -Math.PI / 2);
    for (let j = -6; j < 7; j += 3) {
      shape(j, 1.42, 0.1, 2.65, 2.67, 0.15, glass);
      shape(
        j,
        2.69,
        0.28,
        2.88,
        0.49,
        0.15,
        [brick, gold, slate][Math.abs(j / 3) % 3],
      );
      shape(j, 1.91, 7, 0.12, 3.82, 0.12, "#dca421");
      solid(j, 7, 0.13, 0.13);
    }
    shape(0, 3.87, 4, 15, 0.15, 8, cream);
    for (let j of [-4, 4]) bench(j, 5);

    place();
    // Side kiosks, green awnings and approach
    shape(14, 1.67, -2, 8, 3.34, 5, cream);
    solid(14, -2, 8, 5);
    shape(14, 1.57, 0.52, 7.5, 2.64, 0.15, "#415456");
    shape(14, 3.23, 1.8, 8.6, 0.16, 3.8, "#208d7a");
    for (let i = 10; i < 19; i += 2)
      shape(i, 1.58, 3.5, 0.08, 3.16, 0.08, iron);
    for (let i = 0; i < 4; i++)
      shape(
        11 + i * 1.8,
        1.45,
        0.67,
        1.36,
        1.96,
        0.04,
        ["#ede0ae", "#ae5541", "#b4d2ce", "#deaf46"][i],
      );
    shape(-5, 2.88, -7, 3, 0.18, 10, "#237f68");
    for (let i = 0; i < 3; i++)
      shape(-3.55, 1.44, -3 - i * 4, 0.08, 2.88, 0.08, iron);
    shape(4.72, 1.57, -4, 0.34, 3.14, 8, "#a86651");
    solid(4.72, -4, 0.34, 8);
    shape(4.72, 3.72, -4, 0.15, 1.2, 8, "#c8c6bb");
    for (let x of [-2.9, 2.9]) shape(x, 0.014, -7, 0.24, 0.028, 14, "#dfad5f");
    for (let i = 0; i < 2; i++) {
      tree(3.85, -2.8 - i * 3.35, 5 + rand());
      planter(3.78, -1.6 - i * 3.35);
    }
    for (let i = 0; i < 3; i++) tree(-3, -3 - i * 4, 5);
    tree(-8, 4, 7);
    tree(8.9, 3, 6.8);
    tree(12, 7, 7.6);
    for (let i = -8; i < 9; i++) {
      tree(i * 3, 17, 5 + rand() * 3);
      if (i < 0) tree(-24, i * 10, 6);
      tree(25, i * 9, 5);
    }
    for (let s of [-1, 1])
      for (let i = 0; i < 4; i++) planter(s * (3.72 + i * 0.83), 0.94, 0.88);
    for (let z = -17; z >= -95; z -= 5.8) {
      if (z < -37 || z > -20) tree(-7, z, 5 + rand() * 2.2);
      if (z < -35) tree(7, z, 5 + rand() * 2);
    }
    for (let z = -37; z >= -91; z -= 12)
      for (const s of [-1, 1]) bench(s * 4.8, z);
    // Courtyard plinth and small display aircraft
    place(layout.landmarks.aircraft[0], layout.landmarks.aircraft[1]);
    solid(0, 0, 12, 15);
    shape(0, 0.32, 0, 12, 0.64, 15, "#a8947e");
    shape(0, 0.68, 0, 11.8, 0.12, 14.8, cream);
    shape(0, 2.04, 0, 1.48, 1.49, 12.44, white, ball);
    shape(0, 2.3, 4.33, 1.22, 0.84, 2.18, glass, ball);
    shape(0, 3, -5, 0.21, 2.9, 1.37, white);
    shape(0, 4.45, -5, 4.6, 0.15, 1.1, white);
    for (let s of [-1, 1]) {
      shape(s * 2.87, 1.97, -0.63, 6.42, 0.19, 1.75, white, unit, s * 0.29);
      shape(s * 0.97, 2.55, -3.4, 1, 1, 3, white, ball);
      shape(s * 0.97, 2.56, -2.38, 0.71, 0.71, 0.74, slate, ball);
      shape(s * 1.21, 1.14, -0.88, 0.32, 0.85, 0.69, iron, ball);
      for (let j = 0; j < 8; j++)
        shape(s * 0.695, 2.2, -2 + j * 0.65, 0.15, 0.29, 0.27, glass, ball);
      for (let i = 0; i < 8; i++) planter(s * 5.86, -6 + i * 1.73, 0.7);
    }
    shape(0, 1.11, 4, 0.22, 0.83, 0.44, iron, ball);
    place();
    // Cast concrete seating, polished planter and scrolled metal oak.
    const { sculpture, parking, temple } = layout.landmarks;
    place(sculpture[0], sculpture[1], Math.PI / 2);
    solid(0, 0, 6.6, 1.85);
    shape(0, 0.48, 0, 6.6, 0.96, 1.85, "#302e30");
    shape(0, 0.96, 0, 6.75, 0.12, 1.95, "#15191c");
    for (let k = -3; k <= 3; k++) {
      shape(k, 0.49, 0.935, 0.014, 0.9, 0.01, "#847f76");
      planter(k, 0, 0.56);
    }
    const scrolls: T.Vector3[][] = [];
    function curl(
      x: number,
      y: number,
      r: number,
      phase: number,
      hand: number,
    ) {
      const curve = [];
      for (let k = 0; k <= 32; k++) {
        const a = phase + hand * k * 0.225,
          radius = r * (1 - 0.026 * k);
        curve.push(
          new T.Vector3(x + Math.cos(a) * radius, y + Math.sin(a) * radius, 0),
        );
      }
      scrolls.push(curve);
    }
    curl(0, 1.73, 0.72, Math.PI / 2, 1);
    for (const side of [-1, 1]) {
      scrolls.push([
        new T.Vector3(0, 2.44, 0),
        new T.Vector3(side * 0.29, 2.85, 0),
        new T.Vector3(side * 0.18, 3.54, 0),
        new T.Vector3(side * 0.84, 4.56, 0),
      ]);
      for (let j = 0; j < 4; j++) {
        const y = 3.07 + j * 0.64;
        const span = [1.12, 1.58, 1.47, 0.91][j];
        for (let k = 0; k < 2; k++)
          curl(
            side * (span - k * 0.69),
            y,
            0.47,
            side === 1 ? Math.PI : 0,
            side,
          );
      }
    }
    curl(0, 5.39, 0.48, -Math.PI / 2, 1);
    const oakMaterial = new T.MeshStandardMaterial({
      color: 0xfff9e4,
      roughness: 0.36,
    });
    const curls = scrolls.map(
      (path) =>
        new T.TubeGeometry(new T.CatmullRomCurve3(path), 36, 0.074, 6, false),
    );
    const oak = new T.Mesh(mergeGeometries(curls), oakMaterial);
    curls.forEach((g) => g.dispose());
    oak.position.set(sculpture[0], 0, sculpture[1]);
    oak.rotation.y = Math.PI / 2;
    oak.castShadow = true;
    world.add(oak);
    for (const s of [-1, 1]) {
      bench(s * 2.35, 2.2);
      shape(s * 2.35, 0.79, 2.04, 2, 0.6, 0.12, "#ebdfcb");
      for (let i = -1; i <= 1; i++)
        shape(
          s * 2.35 + i * 0.55,
          0.79,
          2.12,
          0.14,
          0.14,
          0.04,
          "#9e4339",
          unit,
          0,
          0.78,
        );
    }
    place(temple[0], temple[1], -Math.PI / 2);
    shape(0, 2, -2, 5, 4, 4, "#ece3d4");
    solid(0, -2, 5, 4);
    shape(0, 1.4, 0.05, 2.5, 2.8, 0.12, "#a47246");
    for (const s of [-1, 1])
      shape(s * 0.53, 1.42, 0.15, 0.85, 2.2, 0.16, "#ebcc87");
    shape(0, 3.6, 0.87, 5.5, 0.35, 2.4, cream);
    sign("TEMPLE", 0, 3.57, 2.09, 2, 0.39, cream, brick);
    place();
    for (const side of [-1, 1]) {
      shape(side * 30, 1.45, -49, 0.35, 2.9, 123, "#b77860");
      for (let z = -20; z > -96; z -= 15) {
        shape(side * 5.9, 2.75, z, 0.12, 5.5, 0.12, slate, pole);
        solid(side * 5.9, z, 0.16, 0.16);
        shape(side * 5.9, 5.47, z, 0.82, 0.19, 0.4, slate);
        shape(side * 5.9, 5.36, z, 0.68, 0.08, 0.32, "#ffedac");
      }
    }
    shape(0, 0.008, 11.5, 62, 0.012, 5, "#68676a");
    for (let x = -29; x < 30; x += 4)
      shape(x, 0.019, 11.5, 2, 0.01, 0.09, white);
    place(parking[0], parking[1]);
    solid(-3, 0, 13, 2.4);
    shape(4, 1.3, -2, 0.7, 2.6, 0.6, "#278c80");
    sign("EV", 4, 1.9, -1.69, 0.54, 0.38, "#278c80", white);
    for (let j = 0; j < 12; j++) {
      const x = j * 1.06 - 9;
      for (const end of [-1, 1]) {
        shape(x, 0.31, end * 0.64, 0.17, 0.57, 0.57, iron, ball);
        shape(x, 0.31, end * 0.64, 0.18, 0.31, 0.31, "#a9a8a3", ball);
      }
      shape(x, 0.59, 0, 0.44, 0.44, 1.45, [brick, slate, white][j % 3], ball);
      shape(x, 0.84, -0.27, 0.45, 0.17, 0.99, iron, ball);
      shape(x, 0.87, 0.59, 0.37, 0.83, 0.19, slate);
      shape(x, 1.22, 0.59, 0.82, 0.07, 0.09, iron);
      shape(x, 1.13, 0.72, 0.31, 0.22, 0.12, white, ball);
    }
    place(21, 8, Math.PI / 2);
    shape(0, 1.63, 0, 2.6, 2.68, 10, "#efad30");
    shape(0, 2.99, 0, 2.6, 0.16, 10, cream);
    shape(0, 2, 5.03, 2.35, 1.51, 0.1, glass);
    for (const side of [-1, 1]) {
      for (let j = -4; j <= 4; j++)
        shape(side * 1.31, 2.05, j, 0.05, 1.22, 0.89, glass);
      for (const wheel of [-3.1, 3.1])
        shape(side * 1.26, 0.55, wheel, 0.46, 1.17, 1.17, iron, ball);
      sign(
        "SILVER OAK UNIVERSITY",
        side * 1.32,
        1.22,
        0,
        5,
        0.45,
        "#efad30",
        iron,
        (side * Math.PI) / 2,
      );
    }
    place();
    for (const side of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const x = side * 9.2,
          z = -55 - j * 3.8;
        solid(x, z, 0.75, 0.75);
        shape(x, 0.4, z, 1, 0.8, 1, "#b55436", pole);
        shape(x, 1.88, z, 0.22, 2.65, 0.22, "#826548", pole);
        for (let k = 0; k < 10; k++) {
          const a = k * 0.628;
          shape(
            x + 0.58 * Math.cos(a),
            3.1 + 0.17 * (k % 3),
            z - 0.58 * Math.sin(a),
            1.87,
            0.17,
            0.43,
            k % 2 ? "#729648" : "#54814b",
            leaf,
            a,
            0.24 * (k % 3),
          );
        }
      }
  }
  if (!outdoor) {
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
  for (const { geo, m, c, detail } of batches.values()) {
    const mesh = new T.InstancedMesh(
      geo,
      geo === glazing
        ? new T.MeshStandardMaterial({ metalness: 0.32, roughness: 0.21 })
        : new T.MeshLambertMaterial({ flatShading: geo === leaf }),
      m.length,
    );
    m.forEach((mat, i) => {
      mesh.setMatrixAt(i, mat);
      mesh.setColorAt(i, c[i]);
    });
    if (geo === leaf) mesh.userData.foliage = true;
    if (geo === glazing) {
      mesh.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          vec3 reflected = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float horizon = smoothstep(-.24,.28,reflected.y);
          vec3 reflection = mix(vec3(.036,.045,.038),vec3(.34,.49,.63),horizon);
          outgoingLight += reflection * (.12 + .38 * pow(1.0 - abs(dot(normalize(vViewPosition),normal)),3.0));
          #include <opaque_fragment>
        `,
        );
      };
    }
    mesh.castShadow = !detail;
    mesh.receiveShadow = true;
    world.add(mesh);
    if (detail) details.push(mesh);
  }
  const pass = (x: number, z: number, r = 0.36) =>
    (room
      ? outdoor
        ? Math.abs(x) < 14.7 && Math.abs(z) < 17
        : Math.abs(x) < 6.48 && Math.abs(z) < 8.5
      : z < 12 &&
        z > -98 &&
        Math.abs(x) <
          (z > 0
            ? 10
            : z > -14
              ? z < -8 && x > 0
                ? 8
                : 3.5
              : z > -38
                ? 19
                : 14)) &&
    !solids.some(
      ([a, b, w, d]) => Math.abs(x - a) < w + r && Math.abs(z - b) < d + r,
    );
  return { world, pass, details };
}
