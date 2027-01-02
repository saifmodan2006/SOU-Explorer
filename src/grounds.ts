import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import layout from "../data/campus-layout.json" with { type: "json" };
import data from "../data/university.json" with { type: "json" };
import { survey } from "./geo";
import { browser, pavers, type Surface } from "./materials";
import type { nature } from "./nature";
import type { Pose } from "./student";
import { drop, edge, fromIncline, fromLane, grade, terrace } from "./terrain";

export type Kit = {
  world: T.Group;
  shape: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    geo?: T.BufferGeometry,
    ry?: number,
    rz?: number,
    detail?: boolean,
  ) => void;
  place: (x?: number, z?: number, a?: number, tilt?: boolean) => void;
  lift: (x: number, z: number) => number;
  base: () => number;
  person: (
    x: number,
    z: number,
    turn: number,
    pose: Pose,
    look?: number,
    y?: number,
  ) => void;
  solid: (x: number, z: number, w: number, d: number) => void;
  local: (x: number, z: number) => number[];
  use: (s: Surface) => void;
  get: (s: Surface) => T.Material;
  sign: (
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg?: string,
    fg?: string,
    rotation?: number,
  ) => void;
  canvas: (
    w: number,
    h: number,
    px: number,
    x: number,
    y: number,
    z: number,
    draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
    options?: { rotation?: number; glow?: boolean; clear?: boolean },
  ) => void;
  rand: () => number;
  plants: ReturnType<typeof nature>;
  ball: T.BufferGeometry;
  pole: T.BufferGeometry;
  unit: T.BufferGeometry;
};
const C = {
  wall: "#bfae98",
  pale: "#cdbfac",
  tan: "#a98a66",
  frame: "#9c7d5f",
  sand: "#bd9a6c",
  white: "#dcd5c8",
  slab: "#bdb3a6",
  dark: "#2b2d31",
  bronze: "#4b4035",
  pane: "#26323a",
  red: "#b9473b",
  terracotta: "#984e39",
  granite: "#3d4046",
  grey: "#8d8f90",
};
const radians = (d: number) => (d * Math.PI) / 180;

export function architecture(kit: Kit) {
  const { shape, place, solid, use, sign, canvas, rand, ball, pole, unit } =
    kit;
  const fine = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    geo = unit,
  ) => shape(x, y, z, w, h, d, c, geo, 0, 0, true);

  function window(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    cols = 2,
  ) {
    use(rand() < 0.3 ? "lit" : "glass");
    shape(x, y, z, w, h, 0.05, C.pane);
    use("dark");
    for (let i = 0; i <= cols; i++)
      fine(x - w / 2 + (i * w) / cols, y, z + 0.05, 0.06, h, 0.06, C.bronze);
    for (const k of [-0.5, 0.18, 0.5])
      fine(x, y + h * k, z + 0.05, w, 0.05, 0.06, C.bronze);
    // A few blinds and curtains behind the glass stop the grid looking uniform.
    if (rand() < 0.28) {
      use("cloth");
      fine(
        x + (rand() - 0.5) * w * 0.4,
        y + h * 0.22,
        z + 0.032,
        w * 0.5,
        h * 0.5,
        0.012,
        rand() < 0.5 ? "#8c8577" : "#5d6a72",
      );
    }
  }
  function aircon(x: number, y: number, z: number) {
    use("plastic");
    fine(x, y, z, 0.86, 0.6, 0.34, "#dcdad3");
    fine(x - 0.12, y, z + 0.17, 0.48, 0.48, 0.05, "#6e7173", ball);
    use("dark");
    fine(x - 0.3, y - 0.34, z - 0.05, 0.04, 0.08, 0.5, "#555");
    fine(x + 0.3, y - 0.34, z - 0.05, 0.04, 0.08, 0.5, "#555");
  }
  // Recessed openings between projecting piers and spandrels.
  function bays(
    x0: number,
    x1: number,
    y0: number,
    floors: number,
    fh: number,
    count: number,
    options: {
      pier?: number;
      depth?: number;
      colour?: string;
      fins?: string;
      sill?: number;
      head?: number;
      ac?: number;
    } = {},
  ) {
    const {
      pier = 1.1,
      depth = 0.4,
      colour = C.wall,
      fins,
      sill = 0.95,
      head = 2.55,
      ac = 0.3,
    } = options;
    const width = x1 - x0,
      step = width / count;
    for (let j = 0; j < floors; j++) {
      const y = y0 + j * fh;
      use("plaster");
      shape(
        (x0 + x1) / 2,
        y + sill / 2,
        -depth / 2,
        width,
        sill,
        depth,
        colour,
      );
      shape(
        (x0 + x1) / 2,
        y + (head + fh) / 2,
        -depth / 2,
        width,
        fh - head,
        depth,
        colour,
      );
      for (let i = 0; i <= count; i++) {
        const end = i === 0 || i === count;
        const w = end ? pier / 2 : pier;
        const x =
          i === 0 ? x0 + pier / 4 : i === count ? x1 - pier / 4 : x0 + i * step;
        shape(
          x,
          y + (sill + head) / 2,
          -depth / 2,
          w,
          head - sill,
          depth,
          colour,
        );
      }
      use("concrete");
      for (let i = 0; i < count; i++) {
        const x = x0 + (i + 0.5) * step;
        fine(x, y + sill, 0.03, step - pier + 0.16, 0.07, depth + 0.1, C.slab);
        use("plaster");
        fine(x, y + head + 0.05, 0.16, step - pier + 0.3, 0.09, 0.44, colour);
        window(
          x,
          y + (sill + head) / 2,
          -depth + 0.04,
          step - pier,
          head - sill,
        );
        if (rand() < ac) aircon(x + step * 0.16, y + sill - 0.42, 0.24);
        use("concrete");
      }
    }
    if (fins) {
      use("plaster");
      for (let i = 0; i <= count; i++)
        shape(
          x0 + i * step,
          y0 + (floors * fh) / 2,
          0.14,
          0.5,
          floors * fh,
          0.34,
          fins,
        );
    }
  }
  function shell(
    width: number,
    depth: number,
    h: number,
    floors: number,
    colour: string,
    front = 0.4,
  ) {
    use("plaster");
    shape(0, h / 2, -(depth + front) / 2, width, h, depth - front, colour);
    solid(0, -depth / 2, width, depth);
    // Roof deck, parapet, lift house, tanks and solar arrays.
    use("concrete");
    shape(0, h + 0.05, -depth / 2, width, 0.12, depth, "#a9a299");
    use("plaster");
    for (const z of [-0.12, 0.12 - depth])
      shape(0, h + 0.55, z, width, 1.1, 0.24, colour);
    for (const s of [-1, 1])
      shape(
        s * (width / 2 - 0.12),
        h + 0.55,
        -depth / 2,
        0.24,
        1.1,
        depth,
        colour,
      );
    shape(width * 0.28, h + 1.7, -depth * 0.62, 5, 3.3, 4.2, C.pale);
    use("plastic");
    for (let i = 0; i < 3; i++)
      shape(
        width * 0.28 - 1.5 + i * 1.5,
        h + 4,
        -depth * 0.62,
        1.25,
        1.35,
        1.25,
        "#23262a",
        pole,
      );
    for (let x = -width / 2 + 2; x < width * 0.28 - 4; x += 2.3)
      for (let z = -3; z > -depth + 2.5; z -= 3.4) {
        use("gloss");
        shape(x, h + 1, z, 2.1, 0.06, 2.5, "#1c2c4a");
        use("metal");
        fine(x, h + 0.5, z - 0.8, 0.07, 1, 0.07, "#aaa");
      }
    // Plain side and rear elevations.
    const fh = h / floors;
    for (let j = 0; j < floors; j++) {
      for (const s of [-1, 1])
        for (let z = -3; z > -depth + 1.5; z -= 4.2) {
          use(rand() < 0.25 ? "lit" : "glass");
          shape(
            s * (width / 2 + 0.01),
            j * fh + 1.75,
            z,
            0.06,
            1.5,
            1.9,
            C.pane,
          );
          use("concrete");
          shape(
            s * (width / 2 + 0.1),
            j * fh + 2.62,
            z,
            0.5,
            0.09,
            2.3,
            colour,
          );
          shape(
            s * (width / 2 + 0.06),
            j * fh + 0.95,
            z,
            0.2,
            0.08,
            2.1,
            C.slab,
          );
        }
      for (let x = -width / 2 + 2.5; x < width / 2 - 1; x += 4.2) {
        use(rand() < 0.25 ? "lit" : "glass");
        shape(x, j * fh + 1.75, -depth - 0.01, 1.9, 1.5, 0.06, C.pane);
        use("concrete");
        shape(x, j * fh + 2.62, -depth - 0.1, 2.3, 0.09, 0.5, colour);
      }
    }
    use("plastic");
    for (const s of [-1, 1])
      fine(s * (width / 2 - 0.35), h / 2, 0.1, 0.12, h, 0.12, "#8a7f72", pole);
  }
  function doors(x: number, width: number, height: number, z = 0.02) {
    use("glass");
    shape(x, height / 2, z, width, height, 0.06, "#1a2226");
    use("wood");
    for (const s of [-1, 1]) {
      shape(
        x + s * (width / 2),
        height / 2,
        z + 0.06,
        0.16,
        height,
        0.2,
        "#a4713f",
      );
      shape(
        x + (s * width) / 5,
        height / 2 - 0.3,
        z + 0.06,
        0.11,
        height - 0.6,
        0.14,
        "#a4713f",
      );
    }
    shape(x, height, z + 0.06, width + 0.16, 0.16, 0.2, "#a4713f");
    shape(x, height - 0.72, z + 0.06, width, 0.11, 0.14, "#a4713f");
    use("metal");
    for (const s of [-1, 1])
      fine(x + s * 0.13, 1.15, z + 0.17, 0.035, 0.5, 0.035, "#ccc", pole);
  }
  function steps(
    x: number,
    width: number,
    count: number,
    tread = 0.36,
    rise = 0.14,
  ) {
    use("granite");
    for (let i = 0; i < count; i++) {
      const d = (count - i) * tread + 0.9;
      shape(x, rise * (i + 0.5), d / 2, width - i * 0.06, rise, d, C.granite);
    }
    solid(
      x,
      ((count * tread + 0.9) * 0.9) / 2,
      width,
      (count * tread + 0.9) * 0.9,
    );
  }
  function pot(
    x: number,
    z: number,
    kind: "areca" | "banana" | "bush" = "areca",
    size = 1,
    y = 0,
  ) {
    const base = y;
    y += kit.lift(x, z);
    use("plaster");
    shape(
      x,
      y + 0.24 * size,
      z,
      0.62 * size,
      0.48 * size,
      0.62 * size,
      C.terracotta,
      pole,
    );
    shape(
      x,
      y + 0.49 * size,
      z,
      0.74 * size,
      0.09 * size,
      0.74 * size,
      "#a65a44",
      pole,
    );
    use("dirt");
    shape(
      x,
      y + 0.535 * size,
      z,
      0.64 * size,
      0.02,
      0.64 * size,
      "#4d3b2c",
      pole,
    );
    const [a, b] = kit.local(x, z);
    if (kind === "bush")
      for (let k = 0; k < 2; k++)
        kit.plants.plant(
          "areca",
          a,
          base + 0.38 * size,
          b,
          0.42 * size,
          rand() * 6,
        );
    else
      kit.plants.plant(
        kind,
        a,
        base + 0.42 * size,
        b,
        size * (0.95 + rand() * 0.25),
        rand() * 6.28,
      );
  }
  function lettering(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    colour = "#4a4450",
    rotation = 0,
  ) {
    canvas(
      w,
      h,
      768,
      x,
      y,
      z,
      (c, W, H) => {
        c.fillStyle = colour;
        c.textAlign = "center";
        c.textBaseline = "middle";
        const lines = text.split("|");
        c.font = `800 ${(H / lines.length) * 0.86}px "Arial Narrow", Arial, sans-serif`;
        lines.forEach((l, i) =>
          c.fillText(l, W / 2, ((i + 0.54) * H) / lines.length, W),
        );
      },
      { clear: true, rotation },
    );
  }
  // Floor guide boards carry the real departments listed on each block.
  function board(
    id: keyof typeof data.blocks,
    x: number,
    z: number,
    rotation = 0,
  ) {
    use("plastic");
    shape(x, 1.3, z, 1.24, 2.6, 0.24, "#b3202c", unit, rotation);
    const ox = Math.sin(rotation) * 0.13,
      oz = Math.cos(rotation) * 0.13;
    canvas(
      1.16,
      2.52,
      720,
      x + ox,
      1.3,
      z + oz,
      (c, W, H) => {
        c.fillStyle = "#dfe3ea";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#1d3fae";
        c.fillRect(W * 0.42, 0, W * 0.58, 150);
        c.fillStyle = "#fff";
        c.font = "800 84px Arial";
        c.fillText(id + " - Block", W * 0.46, 104);
        c.fillStyle = "#7e1e2a";
        c.font = "700 32px Georgia";
        c.fillText("SILVER OAK", 24, 70);
        c.fillText("UNIVERSITY", 24, 108);
        const floors = data.blocks[id].floors as [string, string[]][];
        const rows = floors.reduce(
          (n, f) => n + 1.5 + Math.ceil(f[1].length / 2),
          0,
        );
        const line = Math.min(74, (H - 190) / rows);
        let y = 176;
        floors.forEach(([floor, items], i) => {
          c.fillStyle = i % 2 ? "#2f6f6c" : "#1d3fae";
          c.fillRect(0, y, W, line);
          c.fillStyle = "#fff";
          c.font = `700 ${line * 0.62}px Arial`;
          c.fillText(
            floor === "Ground" ? "Ground Floor" : "Floor " + floor,
            22,
            y + line * 0.72,
          );
          y += line * 1.15;
          c.fillStyle = "#7e1e2a";
          c.font = `600 ${line * 0.5}px Arial`;
          items.forEach((item, k) =>
            c.fillText(
              "• " + item,
              k % 2 ? W / 2 + 8 : 22,
              y + (Math.floor(k / 2) + 0.6) * line,
              W / 2 - 30,
            ),
          );
          y += (Math.ceil(items.length / 2) + 0.35) * line;
        });
      },
      { rotation },
    );
    solid(x, z, 1.24, 0.5);
  }

  function blockE(width: number, h: number, floors: number, depth: number) {
    const fh = h / floors,
      L = -width / 2;
    shell(width, depth, h, floors, C.wall, 1.6);
    use("plaster");
    // Blank stair wall, louvred strip and the two framed window grids.
    shape(L + 3, h / 2 + 0.5, -0.5, 6, h + 1, 2.4, C.pale);
    lettering("BLOCK|E", L + 3, 7.6, 0.72, 2.6, 1.7);
    use("plaster");
    shape(L + 7, h / 2, -1.1, 2, h, 1, C.slab);
    use("corrugated");
    for (let i = 0; i < 9; i++)
      shape(L + 6.15 + i * 0.21, h / 2 + 1, -0.4, 0.07, h - 2, 0.3, "#5d6a70");
    const a = L + 8,
      b = L + 21.5;
    for (let j = 1; j < floors; j++) {
      const framed = (j > 2 && j < 6) || (j > 6 && j < 10);
      if (j === 1) bays(a, a + 4.6, fh, 1, fh, 1, { depth: 1.2, ac: 1 });
      else
        bays(a, b, j * fh, 1, fh, 3, {
          depth: 1.2,
          pier: framed ? 0.9 : 1.4,
          sill: framed ? 0.45 : 1,
          head: framed ? 2.95 : 2.4,
          colour: framed ? C.frame : C.wall,
          ac: 0,
        });
    }
    use("plaster");
    for (const [lo, hi] of [
      [3, 6],
      [7, 10],
    ]) {
      const y = lo * fh,
        t = (hi - lo) * fh;
      for (let i = 0; i <= 3; i++)
        shape(
          a + (i * (b - a)) / 3,
          y + t / 2,
          0.24,
          0.62,
          t + 0.5,
          0.6,
          C.frame,
        );
      for (let i = 0; i <= 3; i++)
        shape(
          (a + b) / 2,
          y + (i * t) / 3,
          0.24,
          b - a + 0.62,
          0.5,
          0.6,
          C.frame,
        );
    }
    shape((a + b) / 2, fh / 2, -0.6, b - a, fh, 1.2, C.wall);
    // LED screen over the small open-air stage.
    const sx = b - 4.4;
    shape(sx, fh * 1.16, 0.1, 8.4, fh * 2.32, 0.9, C.frame);
    use("dark");
    shape(sx, 1.65, 0.35, 6.4, 3.1, 0.5, "#3a3532");
    shape(sx, 5.2, 0.6, 6.5, 3.5, 0.22, "#0b0c0e");
    canvas(
      6.2,
      3.2,
      1024,
      sx,
      5.2,
      0.73,
      (c, W, H) => {
        const g = c.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#0d3b2c");
        g.addColorStop(1, "#7f1d28");
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        c.textAlign = "center";
        c.fillStyle = "#fff";
        c.font = "700 104px Georgia";
        c.fillText("SILVER OAK", W / 2, H * 0.42, W * 0.9);
        c.fillText("UNIVERSITY", W / 2, H * 0.64, W * 0.9);
        c.font = "500 42px Arial";
        c.fillText("Education to Innovation", W / 2, H * 0.82);
      },
      { glow: true },
    );
    use("plaster");
    shape(sx, fh * 2.36, 0.9, 9.3, 0.16, 2, C.pale);
    steps(sx, 7.2, 4);
    use("plaster");
    shape(a + 2.2, 2.75, 0.5, 3.6, 0.16, 1.3, C.pale);
    use("dark");
    shape(a + 2.2, 1.15, 0.04, 1.3, 2.3, 0.12, "#7e8a91");
    // Stair tower: dark recess, white balcony slabs and the college banner.
    const t0 = b,
      t1 = b + 5;
    use("plaster");
    shape((t0 + t1) / 2, h / 2, -1.35, t1 - t0, h, 0.5, "#77767a");
    for (const s of [t0 + 0.2, t1 - 0.2])
      shape(s, h / 2, -0.5, 0.45, h, 1.6, C.wall);
    for (let j = 1; j < floors; j++) {
      window(t1 - 0.95, j * fh + 1.6, -1.05, 0.9, 1.8, 1);
      if (j === 5 || j === 7 || j === 9) {
        use("plaster");
        shape(
          (t0 + t1) / 2,
          j * fh + 0.45,
          0.2,
          t1 - t0 + 0.5,
          1.1,
          2.4,
          C.white,
        );
      }
    }
    const names = [
      "COLLEGE OF|TECHNOLOGY",
      "COLLEGE OF|COMPUTER APPLICATION",
      "HUMANITIES &|SOCIAL SCIENCE",
      "INSTITUTE OF|SCIENCE",
      "LAW COLLEGE",
      "INSTITUTE OF|MANAGEMENT",
      "COMMERCE COLLEGE",
      "COLLEGE OF|PHYSIOTHERAPY",
      "COLLEGE OF|NURSING",
      "INSTITUTE OF DESIGN",
      "COLLEGE OF|AVIATION TECHNOLOGY",
      "COLLEGE OF|PHARMACY",
    ];
    const inks = [
      "#39307c",
      "#157f74",
      "#3c8a3c",
      "#9a4fa8",
      "#22509c",
      "#7a3b1e",
      "#a3283c",
      "#39307c",
      "#b06a1e",
      "#5b2a24",
      "#1d73b6",
      "#27823c",
    ];
    canvas(2.9, 11.8, 512, t0 + 1.95, 9.2, -0.9, (c, W, H) => {
      const row = H / 14;
      names.forEach((n, i) => {
        c.fillStyle = inks[i];
        c.fillRect(0, i * row, W, row - 6);
        c.fillStyle = "#fff";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "700 46px Arial";
        n.split("|").forEach((l, k, all) =>
          c.fillText(
            l,
            W / 2,
            i * row + (row * (k + 0.5)) / all.length,
            W * 0.9,
          ),
        );
      });
      c.fillStyle = "#e9e4d8";
      c.fillRect(0, row * 12, W, row * 2);
      c.fillStyle = "#7e1e2a";
      c.font = "700 52px Georgia";
      c.fillText("SILVER OAK", W / 2, row * 12.7);
      c.fillText("UNIVERSITY", W / 2, row * 13.3);
    });
    // Alternating flush and balcony bays run to the E-B end.
    const r0 = t1,
      r1 = width / 2,
      unitWidth = (r1 - r0) / 5;
    for (let i = 0; i < 5; i++) {
      const x0 = r0 + i * unitWidth,
        x1 = x0 + unitWidth,
        x = (x0 + x1) / 2,
        loggia = i % 2 === 1;
      bays(x0, x1, fh, floors - 1, fh, 1, {
        depth: loggia ? 1.2 : 0.9,
        pier: 1.2,
        colour: loggia ? C.tan : C.wall,
        ac: loggia ? 0.85 : 0.1,
      });
      use("plaster");
      if (loggia)
        for (const s of [x0 + 0.2, x1 - 0.2])
          shape(s, h / 2 + fh / 2, 0.3, 0.42, h - fh, 0.8, C.tan);
      else shape(x1, h / 2 + fh / 2, 0.1, 0.5, h - fh, 0.4, C.slab);
      shape(x0 + 0.3, fh / 2, -0.5, 0.6, fh, 1, C.wall);
      shape(x, fh - 0.3, -0.5, unitWidth, 0.6, 1, C.wall);
      use("dark");
      shape(x, 1.4, -1.5, unitWidth - 0.5, 2.8, 0.2, "#26282a");
      if (i === 1 || i === 4) doors(x, 2.6, 2.6, -1.3);
    }
    sign(
      "Block-E|Main Building",
      r0 + unitWidth * 1.5,
      3.02,
      0.06,
      2,
      0.62,
      "#e8ebf2",
      "#253c86",
    );
    sign(
      "Block-E B",
      r0 + unitWidth * 4.5,
      3.02,
      0.06,
      2,
      0.5,
      "#e8ebf2",
      "#253c86",
    );
    board("E", r0 + unitWidth * 2.05, 1.1);
    use("granite");
    shape(t0 + 2.5, 0.3, 0.9, 5, 0.6, 1.1, C.granite);
    for (let i = 0; i < 6; i++) pot(t0 + 0.5 + i * 0.8, 0.9, "bush", 0.72, 0.5);
    for (const x of [
      L + 3,
      L + 7,
      a + 0.4,
      a + 4.8,
      r0 + 0.3,
      r0 + unitWidth * 2.9,
      r0 + unitWidth * 3.8,
    ])
      pot(x, 1.3, rand() < 0.35 ? "banana" : "areca", 1.15);
    // Yellow tactile strip along the plinth
    use("concrete");
    shape(0, 0.025, 2.9, width, 0.02, 0.3, "#bd8430");
  }

  function building(b: (typeof layout.buildings)[number]) {
    const [width, depth] = b.dimensions,
      { height: h, floors, style } = b,
      fh = h / floors;
    place(b.position[0], b.position[1], radians(b.rotation));
    use("plaster");
    shape(0, -drop / 2 - 0.3, -depth / 2, width, drop + 0.6, depth, C.pale);
    if (style === "E") return blockE(width, h, floors, depth);
    if (style === "hostel") {
      shell(width, depth, h, floors, C.white);
      bays(-width / 2, width / 2, 0, floors, fh, 5, {
        colour: C.white,
        ac: 0.55,
      });
      use("plaster");
      for (const s of [-1, 1])
        shape(s * (width / 2 - 0.2), h / 2, 0.16, 0.34, h, 0.4, C.red);
      shape(0, h - 0.3, 0.16, width, 0.35, 0.4, C.red);
      use("corrugated");
      shape(width / 2 - 1.7, h * 0.3, 0.25, 2.6, h * 0.6, 0.5, "#7f97a6");
      // Road-facing side: shuttered shops under the rooms.
      for (let z = -4; z > -depth + 4; z -= 5) {
        use("corrugated");
        shape(-width / 2 - 0.05, 1.5, z, 0.12, 2.7, 3.4, "#8b8d8c");
      }
      return;
    }
    const tint = style === "plain" ? C.pale : style === "B" ? C.white : C.wall;
    shell(width, depth, h, floors, tint);
    if (style === "B") {
      // Deep entrance porch rising through three storeys.
      const mid = 17;
      bays(-width / 2, -mid / 2, 0, floors, fh, 3, {
        colour: tint,
        fins: C.tan,
      });
      bays(mid / 2, width / 2, 0, floors, fh, 3, { colour: tint, fins: C.tan });
      bays(-mid / 2, mid / 2, fh * 3, floors - 3, fh, 5, { colour: tint });
      use("plaster");
      shape(0, fh * 1.5, -0.2, mid, fh * 3, 0.5, C.pale);
      for (const s of [-1, 1])
        shape((s * mid) / 2, fh * 1.5, 1.6, 0.5, fh * 3, 3.6, C.pale);
      shape(0, fh * 3 + 0.1, 1.6, mid + 0.5, 0.4, 3.7, C.pale);
      for (const s of [-1, 0, 1])
        shape(s * 4.6, fh * 3 - 0.3, 1.6, 0.35, 0.5, 3.4, C.slab);
      for (const x of [-5.5, 0, 5.5]) window(x, 7.2, 0.08, 2, 1.3, 2);
      for (const x of [-5.6, 5.6]) window(x, 2.1, 0.08, 2.1, 1.7, 2);
      use("granite");
      for (const s of [-1, 1])
        shape(s * 5.4, 0.95, 0.12, 5.6, 0.9, 0.12, "#84888c");
      steps(0, mid - 0.6, 4, 0.6, 0.13);
      doors(0, 4.4, 3.2, 0.1);
      lettering("BLOCK B", 0, 4.6, 0.1, 2.9, 0.75);
      use("concrete");
      for (let i = 0; i < 8; i++)
        shape(
          5.3,
          0.24 - i * 0.032,
          3.2 + i * 0.28,
          1.6,
          0.48 - i * 0.06,
          0.28,
          "#aaa59a",
        );
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          pot(s * (4 + i * 1.25), 1, i === 1 ? "banana" : "areca", 1.1, 0.5);
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          pot(s * (mid / 2 + 1.2 + i * 1.9), 1.1, "areca", 1.1);
      board("B", -mid / 2 - 0.9, 2.3);
      return;
    }
    if (style === "plain") {
      bays(-width / 2, width / 2, 0, floors, fh, Math.round(width / 4.2), {
        colour: tint,
        ac: 0.4,
      });
      if (b.id === "Workshops") {
        // Training centres and the steel fire stairs on the C Block lane.
        for (const [x, name, bg] of [
          [-1, "ROYAL ENFIELD|Centre of Excellence", "#7c1f22"],
          [-9.4, "FRONIUS|Innovation & Skill Centre", "#c4252e"],
        ] as const) {
          use("corrugated");
          shape(x, 1.5, 0.05, 3.6, 2.9, 0.1, "#3c4043");
          sign(name, x, 3.45, 0.12, 3.8, 0.85, bg, "#fff");
        }
        use("dark");
        for (const x of [6, 15]) {
          for (let i = 0; i < 12; i++)
            shape(
              x - 2.2 + i * 0.36,
              0.2 + i * 0.27,
              0.72,
              0.34,
              0.05,
              1,
              "#3d3a3a",
            );
          for (const z of [0.22, 1.22])
            shape(x - 0.2, 2.6, z, 5.2, 0.06, 0.05, "#3d3a3a", unit, 0, 0.64);
          shape(x + 2.6, 3.3, 0.72, 1.6, 0.08, 1.1, "#3d3a3a");
          shape(x + 3.2, 1.65, 1.15, 0.09, 3.3, 0.09, "#3d3a3a");
          solid(x + 0.2, 0.7, 5.6, 1.1);
        }
        for (let x = -18; x < 19; x += 2.4)
          if (Math.abs(x - 6) > 4 && Math.abs(x - 15) > 4)
            pot(x, 0.75, x % 3 ? "areca" : "banana", 1.15);
      }
      return;
    }
    // Blocks A, C and D share tan pilasters with a pale entrance bay.
    const mid = style === "D" ? 11 : 7.4;
    const side = Math.max(2, Math.round((width - mid) / 2 / 3.4));
    bays(-width / 2, -mid / 2, 0, floors, fh, side, {
      colour: C.wall,
      fins: C.sand,
    });
    bays(mid / 2, width / 2, 0, floors, fh, side, {
      colour: C.wall,
      fins: C.sand,
    });
    bays(-mid / 2, mid / 2, fh * 2, floors - 2, fh, style === "D" ? 3 : 2, {
      colour: C.pale,
    });
    use("plaster");
    shape(0, fh, 0.1, mid, fh * 2, 0.9, C.pale);
    if (style === "A") {
      for (const s of [-1, 1])
        shape(s * (mid / 2 - 0.5), h / 2, 0.5, 1, h, 0.7, C.sand);
      steps(0, 6.4, 2, 0.5);
      doors(0, 3.6, 3, 0.58);
      sign(
        "SILVER OAK COLLEGE OF PHYSIOTHERAPY|SILVER OAK COLLEGE OF NURSING",
        0,
        2.75,
        0.78,
        2.5,
        0.52,
        "#dfe3ec",
        "#a02334",
      );
      lettering("BLOCK A", 0, 4.3, 0.57, 2.5, 0.66);
      for (const s of [-1, 1]) {
        pot(s * 3.1, 2.2, "areca", 1.35);
        pot(s * 4.4, 1.5, "banana", 1.5);
        pot(s * 2.45, 1.6, "bush", 0.9);
      }
      board("A", 6.4, 1.1);
    } else if (style === "C") {
      use("plaster");
      shape(0, 3.35, 1, 4.6, 0.24, 2, C.sand);
      steps(0, 3.6, 3);
      doors(0, 2.6, 2.7, 0.58);
      lettering("BLOCK C", 0, 4.2, 0.57, 2.5, 0.66);
      // Green ramp beside the door
      use("gloss");
      shape(3.6, 0.22, 1.2, 3.8, 0.12, 1.5, "#4f6e62", unit, 0, -0.1);
      use("dark");
      for (const z of [0.5, 1.9])
        shape(3.6, 1.05, z, 3.8, 0.05, 0.05, "#2e2c2f", unit, 0, -0.1);
      solid(3.6, 1.2, 3.8, 1.5);
      board("C", -4.6, 1.1);
      for (const x of [-10, -7.4, -2.9, 7.2, 9.6, 12])
        pot(x, 0.9, "areca", 1.2);
    } else {
      steps(-1, 7, 4, 0.42);
      doors(-2, 3.6, 2.6, 0.58);
      window(1.8, 1.55, 0.58, 1.4, 2.1, 1);
      lettering("BLOCK|D", -1, 5.1, 0.57, 1.9, 1.2);
      // Exposed stair flight to the right of the door
      use("plaster");
      shape(4.2, 2.3, 0.75, 6, 0.6, 1, C.sand, unit, 0, -0.56);
      shape(1.3, 3.8, 0.75, 2.4, 0.5, 1, C.sand);
      board("D", -5.9, 1.3);
      for (const x of [-4.1, 2.6, 7.4, 9.4])
        pot(x, 1.5, x < 0 || x > 9 ? "banana" : "areca", 1.25);
      mosaicBench(5.4, 2.6);
      mosaicBench(8, 2.6);
    }
  }

  // White broken-tile benches with red and blue star inlays.
  function mosaicBench(x: number, z: number, ry = 0, seated = 0) {
    const at = (dx: number, dz: number) => [
      x + dx * Math.cos(ry) + dz * Math.sin(ry),
      z + dz * Math.cos(ry) - dx * Math.sin(ry),
    ];
    use("concrete");
    for (const s of [-0.68, 0.68]) {
      const [a, b] = at(s, 0);
      shape(a, 0.22, b, 0.16, 0.44, 0.48, "#d8d3c8", unit, ry);
    }
    use("gloss");
    let [a, b] = at(0, 0);
    shape(a, 0.47, b, 1.8, 0.09, 0.54, "#ece9e2", unit, ry);
    [a, b] = at(0, -0.27);
    shape(a, 0.78, b, 1.8, 0.62, 0.09, "#ece9e2", unit, ry);
    [a, b] = at(0, -0.22);
    canvas(1.76, 0.58, 512, a, 0.78, b, mosaic, { rotation: ry });
    solid(x, z, 1.8, 0.7);
    for (let i = 0; i < seated; i++) {
      [a, b] = at(seated === 1 ? 0.35 : i ? 0.44 : -0.42, 0.02);
      kit.person(a, b, ry + Math.PI, i ? "write" : "sit", undefined, 0.05);
    }
  }
  return {
    building,
    pot,
    board,
    steps,
    doors,
    window,
    aircon,
    mosaicBench,
    lettering,
    fine,
  };
}
function mosaic(c: CanvasRenderingContext2D, W: number, H: number) {
  c.fillStyle = "#b9b4ab";
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) {
    const x = ((i * 37) % 30) * (W / 29) + Math.sin(i * 7) * 9,
      y = ((i * 11) % 14) * (H / 13) + Math.cos(i * 5) * 7;
    c.fillStyle = `hsl(40 12% ${88 + (i % 5) * 2}%)`;
    c.beginPath();
    for (let k = 0; k < 5; k++)
      c.lineTo(
        x + Math.cos(k * 1.26 + i) * (10 + ((i * k) % 4)),
        y + Math.sin(k * 1.26 + i) * 9,
      );
    c.fill();
  }
  for (const [x, r] of [
    [0.2, 20],
    [0.5, 42],
    [0.8, 20],
  ])
    for (let k = 0; k < 8; k++) {
      c.fillStyle = k % 2 ? "#253a86" : "#cf3b2b";
      c.beginPath();
      c.moveTo(W * x, H / 2);
      c.lineTo(
        W * x + Math.cos(k * 0.785) * r,
        H / 2 + Math.sin(k * 0.785) * r,
      );
      c.lineTo(
        W * x + Math.cos(k * 0.785 + 0.6) * r * 0.66,
        H / 2 + Math.sin(k * 0.785 + 0.6) * r * 0.66,
      );
      c.fill();
    }
}

// Merge coloured parts into one vertex-coloured mesh that can be instanced.
type Part = [T.BufferGeometry, string];
function paintParts(parts: Part[]) {
  return mergeGeometries(
    parts.map(([g, c]) => {
      const geo = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(geo.attributes))
        if (!["position", "normal"].includes(k)) geo.deleteAttribute(k);
      const tint = new T.Color(c),
        n = geo.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) tint.toArray(a, i * 3);
      geo.setAttribute("color", new T.BufferAttribute(a, 3));
      return geo;
    }),
  );
}
const box = (
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0.03,
) =>
  new RoundedBoxGeometry(
    w,
    h,
    d,
    2,
    Math.min(r, w / 2.1, h / 2.1, d / 2.1),
  ).translate(x, y, z);
const tube = (a: number[], b: number[], r: number, sides = 8) => {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b);
  return new T.CylinderGeometry(r, r, p.distanceTo(q), sides)
    .applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        q.clone().sub(p).normalize(),
      ),
    )
    .translate(...p.add(q).divideScalar(2).toArray());
};
const wheel = (
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
): Part[] => [
  [
    new T.TorusGeometry(r - w * 0.4, w * 0.45, 8, 20)
      .rotateY(Math.PI / 2)
      .translate(x, y, z),
    "#17181a",
  ],
  [
    new T.CylinderGeometry(r * 0.66, r * 0.66, w * 0.55, 14)
      .rotateZ(Math.PI / 2)
      .translate(x, y, z),
    "#9a9da0",
  ],
];
function profile(points: number[][], width: number, bevel = 0.07) {
  // Side view in (z, y), extruded across x.
  const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)));
  return new T.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 4,
  })
    .translate(0, 0, -(width - bevel * 2) / 2)
    .rotateY(-Math.PI / 2);
}
function vehicles() {
  const car: Part[] = [
    [
      profile(
        [
          [-2.05, 0.42],
          [-2.1, 0.78],
          [-1.95, 0.95],
          [-0.95, 1.03],
          [1.95, 1.06],
          [2.08, 0.85],
          [2.05, 0.42],
        ],
        1.78,
      ),
      "#ffffff",
    ],
    [
      profile(
        [
          [-1, 1.02],
          [-0.35, 1.52],
          [1.45, 1.56],
          [1.92, 1.05],
        ],
        1.52,
        0.09,
      ),
      "#14191d",
    ],
    [box(1.34, 0.06, 1.85, 0, 1.63, 0.55), "#ffffff"],
    [box(1.84, 0.2, 4.05, 0, 0.42, 0, 0.06), "#24262a"],
    [box(1.5, 0.15, 0.08, 0, 0.66, -2.12), "#202225"],
    [box(0.36, 0.14, 0.1, -0.66, 0.84, -2.06), "#eef2f4"],
    [box(0.36, 0.14, 0.1, 0.66, 0.84, -2.06), "#eef2f4"],
    [box(0.3, 0.18, 0.1, -0.7, 0.9, 2.07), "#a3141a"],
    [box(0.3, 0.18, 0.1, 0.7, 0.9, 2.07), "#a3141a"],
    [box(0.2, 0.13, 0.14, -0.98, 1.1, -0.62), "#24262a"],
    [box(0.2, 0.13, 0.14, 0.98, 1.1, -0.62), "#24262a"],
  ];
  for (const s of [-1, 1])
    for (const z of [-1.3, 1.3])
      car.push(...wheel(s * 0.82, 0.34, z, 0.34, 0.24));
  const scooter: Part[] = [
    ...wheel(0, 0.25, -0.62, 0.25, 0.11),
    ...wheel(0, 0.25, 0.58, 0.25, 0.11),
    [
      profile(
        [
          [0.02, 0.36],
          [0.08, 0.72],
          [0.86, 0.79],
          [0.94, 0.62],
          [0.55, 0.34],
        ],
        0.34,
        0.06,
      ),
      "#ffffff",
    ],
    [box(0.28, 0.1, 0.72, 0, 0.84, 0.45, 0.05), "#1a1a1c"],
    [box(0.34, 0.06, 0.52, 0, 0.3, -0.2), "#2b2c2f"],
    [
      profile(
        [
          [-0.42, 0.32],
          [-0.62, 0.92],
          [-0.53, 0.98],
          [-0.32, 0.36],
        ],
        0.4,
        0.04,
      ),
      "#ffffff",
    ],
    [tube([0, 0.3, -0.62], [0, 1, -0.5], 0.03), "#55585b"],
    [tube([-0.33, 1.02, -0.44], [0.33, 1.02, -0.44], 0.02), "#222"],
    [box(0.24, 0.17, 0.16, 0, 0.99, -0.55, 0.06), "#ffffff"],
    [box(0.13, 0.1, 0.03, 0, 0.99, -0.64), "#f2f4f4"],
    [box(0.16, 0.06, 0.05, 0, 0.73, 0.96), "#a3141a"],
    [tube([-0.3, 1.02, -0.44], [-0.33, 1.2, -0.42], 0.008), "#222"],
    [box(0.11, 0.07, 0.02, -0.34, 1.23, -0.42), "#222"],
    [tube([0.14, 0.26, 0.3], [0.14, 0.34, 0.86], 0.04), "#77797b"],
  ];
  const auto: Part[] = [
    [
      profile(
        [
          [-1.25, 0.35],
          [-1.35, 0.75],
          [-0.85, 1.02],
          [-0.8, 0.55],
          [0.3, 0.5],
          [0.35, 1.05],
          [1.3, 1.05],
          [1.32, 0.35],
        ],
        1.24,
        0.05,
      ),
      "#2f8a3e",
    ],
    [
      profile(
        [
          [-0.95, 1.7],
          [-0.75, 1.82],
          [1.25, 1.84],
          [1.36, 1.7],
          [1.36, 1.05],
          [1.26, 1.05],
          [1.2, 1.68],
        ],
        1.28,
        0.04,
      ),
      "#e7b322",
    ],
    [box(1.1, 0.16, 0.5, 0, 0.72, 0.85), "#2a2a2c"],
    [box(1.1, 0.5, 0.12, 0, 1, 1.15), "#2a2a2c"],
    [box(0.5, 0.14, 0.4, 0, 0.72, -0.15), "#2a2a2c"],
    [box(1.05, 0.62, 0.03, 0, 1.36, -0.9), "#9fb0b5"],
    [tube([-0.58, 1, -0.9], [-0.58, 1.72, -0.85], 0.025), "#222"],
    [tube([0.58, 1, -0.9], [0.58, 1.72, -0.85], 0.025), "#222"],
    [box(0.2, 0.14, 0.05, 0, 0.84, -1.3), "#f4f4ea"],
    ...wheel(0, 0.24, -1.05, 0.24, 0.13),
    ...wheel(-0.55, 0.24, 0.85, 0.24, 0.13),
    ...wheel(0.55, 0.24, 0.85, 0.24, 0.13),
  ];
  // Small business jet on its undercarriage, nose toward -Z.
  const white = "#f0f0ec",
    line = "#a3262f",
    fuselage = new T.LatheGeometry(
      [
        [0.02, -7.1],
        [0.24, -6.8],
        [0.5, -6],
        [0.68, -5],
        [0.78, -3.8],
        [0.8, 0],
        [0.78, 2.4],
        [0.62, 4.4],
        [0.34, 6.2],
        [0.08, 7],
      ].map(([r, y]) => new T.Vector2(r, y)),
      26,
    ).rotateX(Math.PI / 2);
  const jet: Part[] = [[fuselage.translate(0, 1.72, 0), white]];
  const wing = (pts: number[][], t: number, y: number) =>
    new T.ExtrudeGeometry(
      new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z))),
      {
        depth: t,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 1,
      },
    )
      .rotateX(Math.PI / 2)
      .translate(0, y, 0);
  for (const s of [-1, 1]) {
    const flip = (p: number[][]) =>
      s > 0 ? p : p.map(([x, z]) => [-x, z]).reverse();
    jet.push([
      wing(
        flip([
          [0.3, -0.5],
          [5.1, 0.95],
          [5.1, 1.75],
          [0.3, 2.1],
        ]),
        0.13,
        1.32,
      ),
      white,
    ]);
    jet.push([
      new T.CapsuleGeometry(0.24, 2.9, 5, 12)
        .rotateX(Math.PI / 2)
        .translate(s * 5.2, 1.3, 1.1),
      white,
    ]);
    jet.push([
      new T.CapsuleGeometry(0.43, 1.5, 6, 16)
        .rotateX(Math.PI / 2)
        .translate(s * 1.28, 2.2, 3.3),
      white,
    ]);
    jet.push([
      new T.CylinderGeometry(0.37, 0.37, 0.1, 18)
        .rotateX(Math.PI / 2)
        .translate(s * 1.28, 2.2, 2.13),
      "#26282b",
    ]);
    jet.push([
      new T.TorusGeometry(0.38, 0.05, 8, 20).translate(s * 1.28, 2.2, 2.11),
      "#a9acae",
    ]);
    jet.push([box(0.5, 0.1, 1, s * 0.85, 2.15, 3.3), white]);
    jet.push([
      wing(
        flip([
          [0, 5.9],
          [2.2, 6.7],
          [2.2, 7.15],
          [0, 7.1],
        ]),
        0.08,
        4.1,
      ),
      white,
    ]);
    for (let i = 0; i < 4; i++)
      jet.push([
        box(0.06, 0.3, 0.36, s * 0.755, 1.98, -3 + i * 1.05, 0.025),
        "#1b2227",
      ]);
    jet.push([
      box(0.06, 0.24, 0.62, s * 0.5, 2.15, -4.95, 0.02).rotateY(0),
      "#1b2227",
    ]);
    jet.push([box(0.03, 0.09, 9.4, s * 0.79, 1.6, -0.4, 0.01), line]);
    jet.push([
      tube([s * 1.15, 1.25, 0.9], [s * 1.15, 0.3, 0.9], 0.06),
      "#8d9092",
    ]);
    jet.push(...wheel(s * 1.15, 0.25, 0.9, 0.25, 0.16));
  }
  jet.push([
    profile(
      [
        [4.3, 2.1],
        [6, 4.15],
        [7.1, 4.15],
        [6.7, 2],
      ],
      0.16,
      0.03,
    ),
    white,
  ]);
  jet.push([
    profile(
      [
        [5.5, 3.4],
        [6, 4.15],
        [7.1, 4.15],
        [6.96, 3.4],
      ],
      0.18,
      0.03,
    ),
    line,
  ]);
  jet.push(
    [tube([0, 1.2, -4.9], [0, 0.25, -4.9], 0.05), "#8d9092"],
    ...wheel(0, 0.22, -4.9, 0.22, 0.12),
  );
  return {
    car: paintParts(car),
    scooter: paintParts(scooter),
    auto: paintParts(auto),
    jet: paintParts(jet),
  };
}

function facadeMap(lit = false) {
  if (!browser) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = lit ? "#000" : "#fff";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const on = (i * 7 + j * 5) % 3 === 0;
      if (!lit) {
        c.fillStyle = "#b8b2a8";
        c.fillRect(i * 64 + 12, j * 64 + 14, 40, 36);
      }
      c.fillStyle = lit ? (on ? "#ffc780" : "#000") : "#39444b";
      c.fillRect(i * 64 + 15, j * 64 + 17, 34, 29);
      if (!lit) {
        c.fillStyle = "#d9d5cc";
        c.fillRect(i * 64 + 31, j * 64 + 17, 2, 29);
        c.fillRect(i * 64, j * 64 + 58, 64, 2);
      }
    }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.setScalar(1 / 13.2);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
// Neighbouring footprints at their mapped positions. Heights are illustrative.
function neighbours(kit: Kit) {
  const group = new T.Group();
  group.name = "Surroundings";
  const used = new Set([
    "ms-000",
    "ms-099",
    "ms-110",
    "ms-020",
    "ms-103",
    "ms-043",
    "ms-109",
    "ms-010",
    "ms-045",
    "ms-094",
  ]);
  const tones = [
    "#d8cdbd",
    "#cbb9a2",
    "#c6c2ba",
    "#dccfc0",
    "#b9a893",
    "#d6c3b1",
  ];
  const sides: T.BufferGeometry[][] = tones.map(() => []),
    roofs: T.BufferGeometry[] = [];
  const map = facadeMap();
  survey.forEach((f, n) => {
    if (used.has(f.id) || f.geometry.type !== "Polygon") return;
    const ring = (f.geometry.coordinates as number[][][])[0];
    if (ring.every(([x, z]) => Math.hypot(x, z - 10) > 290)) return;
    const pts = ring.map(([x, z]) => new T.Vector2(x, -z));
    const area = Math.abs(T.ShapeUtils.area(pts));
    const h = (area < 90 ? 1 : 2 + ((n * 7) % (area > 500 ? 5 : 3))) * 3.3;
    const g = new T.ExtrudeGeometry(new T.Shape(pts), {
      depth: h,
      bevelEnabled: false,
    });
    // Extrusion groups: caps, then walls. Wall UVs are rebuilt as run length by height.
    const open = g.index ? g.toNonIndexed() : g,
      caps = g.groups[0].count,
      at = open.attributes.position,
      uv = open.attributes.uv,
      nor = open.attributes.normal;
    for (let i = caps; i < at.count; i++)
      uv.setXY(
        i,
        at.getX(i) * -nor.getY(i) + at.getY(i) * nor.getX(i),
        at.getZ(i),
      );
    const part = (from: number, to: number) => {
      const p = new T.BufferGeometry();
      for (const k of ["position", "normal", "uv"]) {
        const a = open.attributes[k] as T.BufferAttribute;
        p.setAttribute(
          k,
          new T.BufferAttribute(
            (a.array as Float32Array).slice(from * a.itemSize, to * a.itemSize),
            a.itemSize,
          ),
        );
      }
      return p.rotateX(-Math.PI / 2);
    };
    roofs.push(part(0, caps));
    sides[n % tones.length].push(part(caps, at.count));
  });
  sides.forEach((list, i) => {
    if (!list.length) return;
    const mesh = new T.Mesh(
      mergeGeometries(list),
      new T.MeshStandardMaterial({ color: tones[i], map, roughness: 0.9 }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  });
  const roof = new T.Mesh(
    mergeGeometries(roofs),
    new T.MeshStandardMaterial({ color: "#aaa298", roughness: 1 }),
  );
  roof.castShadow = true;
  group.add(roof);
  kit.world.add(group);
}

export function buildGrounds(kit: Kit) {
  const {
    world,
    shape,
    place,
    solid,
    use,
    sign,
    canvas,
    rand,
    ball,
    pole,
    unit,
    plants,
    get,
  } = kit;
  const arch = architecture(kit);
  const { pot, mosaicBench, fine } = arch;
  const paving = pavers();
  // Settle a flat sheet onto the lower ground.
  function drape(geo: T.BufferGeometry, ox = 0, oz = 0, turn = 0) {
    const at = geo.attributes.position,
      nor = geo.attributes.normal,
      c = Math.cos(turn),
      s = Math.sin(turn),
      n = new T.Vector3();
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i),
        v = at.getZ(i),
        x = ox + u * c + v * s,
        z = oz + v * c - u * s,
        dx = (grade(x + 0.2, z) - grade(x - 0.2, z)) / 0.4,
        dz = (grade(x, z + 0.2) - grade(x, z - 0.2)) / 0.4;
      at.setY(i, at.getY(i) + grade(x, z));
      n.set(-(dx * c - dz * s), 1, -(dx * s + dz * c)).normalize();
      nor.setXYZ(i, n.x, n.y, n.z);
    }
  }
  function slab(
    points: number[][],
    material: T.Material,
    y: number,
    colour?: string,
    sloped = false,
  ) {
    let geo: T.BufferGeometry = new T.ShapeGeometry(
      new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))),
    ).rotateX(-Math.PI / 2);
    if (sloped) drape((geo = new TessellateModifier(1.6, 16).modify(geo)));
    let paint = material;
    if (colour) {
      paint = material.clone();
      paint.onBeforeCompile = material.onBeforeCompile;
      paint.customProgramCacheKey = material.customProgramCacheKey;
      (paint as T.MeshStandardMaterial).color.set(colour);
    }
    const mesh = new T.Mesh(geo, paint);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    world.add(mesh);
  }
  // Rough ground: flat all round, with a fitted sheet where the lane dips.
  const field = { x0: -24, x1: 92, z0: -30, z1: 114 };
  for (const [x0, x1, z0, z1] of [
    [-420, 420, -400, field.z0],
    [-420, 420, field.z1, 420],
    [-420, field.x0, field.z0, field.z1],
    [field.x1, 420, field.z0, field.z1],
  ])
    slab(
      [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      get("dirt"),
      -0.05,
      "#a38b69",
    );
  const fw = field.x1 - field.x0,
    fd = field.z1 - field.z0,
    fx = (field.x0 + field.x1) / 2,
    fz = (field.z0 + field.z1) / 2;
  const sheet = new T.PlaneGeometry(fw, fd, fw / 1.45, fd / 1.44).rotateX(
    -Math.PI / 2,
  );
  drape(sheet, fx, fz);
  const earth = (get("dirt") as T.MeshStandardMaterial).clone();
  earth.onBeforeCompile = get("dirt").onBeforeCompile;
  earth.customProgramCacheKey = get("dirt").customProgramCacheKey;
  earth.color.set("#a38b69");
  const soil = new T.Mesh(sheet, earth);
  soil.position.set(fx, -0.08, fz);
  soil.receiveShadow = true;
  world.add(soil);
  // Paved apron, entrance lane, plaza, C Block lane, food court and the east service road.
  slab(
    [
      [-17, 141],
      [-9, 109],
      [-7.5, 103],
      [-1, 99],
      [6, 102.5],
      [13, 108],
      [9, 128],
      [4, 146],
    ],
    paving,
    0.01,
  );
  slab(
    [
      [-4, 102],
      [7, 107],
      [41, 43],
      [22, 40],
    ],
    paving,
    0.012,
    undefined,
    true,
  );
  const corner = fromIncline(edge.foot, edge.m),
    brow = [fromIncline(edge.top, edge.m), fromIncline(edge.top, -12)],
    end = fromLane(133, edge.r);
  slab(
    [
      [-34, 32],
      [-34, 5],
      [-3, 6],
      [-3, -62],
      [7, -62],
      [7, -15],
      [54, -15],
      end,
      corner,
      ...brow,
      [5, 46],
    ],
    paving,
    0.014,
  );
  const concrete = "#8b8478",
    road = get("concrete");
  // The climb to the plaza, the junction, then the service road to the food court.
  slab(
    [
      fromIncline(edge.top - 0.1, edge.m),
      fromIncline(edge.foot, edge.m),
      fromIncline(25, 2),
      fromIncline(24, -12),
      fromIncline(edge.top - 0.1, -12),
    ],
    road,
    0.024,
    concrete,
    true,
  );
  slab(
    [corner, fromLane(70, 5.6), [30, 64], [18, 58], [16, 47], [24, 40]],
    road,
    0.02,
    concrete,
    true,
  );
  slab(
    [
      fromLane(66, edge.r),
      fromLane(133, edge.r),
      fromLane(133, 5.6),
      fromLane(66, 5.6),
    ],
    road,
    0.028,
    concrete,
    true,
  );
  slab(
    [
      [54, -15],
      end,
      [67, -12],
      [84, -57],
      [74, -66],
      [52, -61],
      [51, -57],
      [64, -56],
    ],
    road,
    0.02,
    concrete,
  );
  slab(
    [
      [-3, -98],
      [62, -98],
      [66, -64],
      [72, -58],
      [52, -59],
      [-3, -60],
    ],
    paving,
    0.016,
  );
  // Footpath with a tactile strip that curves round the end of Block E.
  slab(
    [
      fromIncline(edge.top - 0.1, -13),
      fromIncline(edge.top - 0.1, -4.6),
      fromIncline(12, -4.9),
      fromIncline(16, -6.6),
      fromIncline(19, -10),
      fromIncline(20.5, -15),
      fromIncline(20, -24),
      fromIncline(12, -24),
      fromIncline(12, -13),
    ],
    paving,
    0.05,
    undefined,
    true,
  );
  const ribbon = (
    points: number[][],
    y: number,
    w: number,
    h: number,
    colour: string,
  ) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      place(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        Math.atan2(b[0] - a[0], b[1] - a[1]),
        true,
      );
      shape(0, y, 0, w, h, l + 0.06, colour);
    }
  };
  const curve = (points: number[][]) =>
    new T.CatmullRomCurve3(points.map(([p, m]) => new T.Vector3(p, 0, m)))
      .getPoints(20)
      .map((v) => fromIncline(v.x, v.z));
  use("granite");
  ribbon(
    curve([
      [6, -4.6],
      [12, -4.9],
      [16, -6.6],
      [19, -10],
      [20.5, -15],
    ]),
    0.1,
    0.26,
    0.24,
    "#8f8f8d",
  );
  use("concrete");
  ribbon(
    curve([
      [6, -6.6],
      [11.5, -6.9],
      [14.8, -8.4],
      [17.3, -11.4],
      [18.6, -16],
    ]),
    0.06,
    0.3,
    0.03,
    "#c98f35",
  );
  // White retaining walls hold the plaza above the slope and the road.
  const retaining = (points: number[][]) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        foot = Math.min(grade(a[0], a[1]), grade(b[0], b[1])) - 0.3;
      const x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2;
      // Seated on the plaza level, whatever the height of the road beside it.
      place(x, z, Math.atan2(b[0] - a[0], b[1] - a[1]));
      const y = -kit.base();
      use("paint");
      shape(0, y + (foot + 0.3) / 2, 0, 0.34, 0.3 - foot, l + 0.1, "#e6e4dc");
      use("granite");
      shape(0, y + 0.34, 0, 0.44, 0.08, l + 0.1, "#77797b");
      use("metal");
      for (const h of [0.72, 1.1])
        shape(0, y + h, 0, 0.045, 0.045, l, "#b9bcbd");
      for (const e of [-l / 2, 0])
        shape(0, y + 0.74, e, 0.05, 0.74, 0.05, "#b9bcbd", pole);
      solid(0, 0, 0.4, l + 0.1);
    }
  };
  const line = (n: number, f: (i: number) => number[]) =>
    Array.from({ length: n + 1 }, (_, i) => f(i));
  retaining(line(5, (i) => fromIncline(edge.top + i * 2.4, edge.m)));
  retaining(line(12, (i) => fromLane(73.4 + (i * 44) / 12, edge.r)));
  // Public road, service road markings and dusty verge
  const asphalt = get("asphalt") as T.MeshStandardMaterial;
  asphalt.color.set("#6f6b66");
  for (const f of survey) {
    if (f.geometry.type !== "LineString" || f.properties.access === "private")
      continue;
    const line = f.geometry.coordinates as number[][];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (Math.hypot(a[0], a[1]) > 420 && Math.hypot(b[0], b[1]) > 420)
        continue;
      const mesh = new T.Mesh(
        new T.PlaneGeometry(9, l + 4).rotateX(-Math.PI / 2),
        asphalt,
      );
      mesh.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
      mesh.position.set((a[0] + b[0]) / 2, 0.0, (a[1] + b[1]) / 2);
      mesh.receiveShadow = true;
      world.add(mesh);
    }
  }
  neighbours(kit);
  for (const b of layout.buildings) arch.building(b);

  // Entrance arch and the red name wall beside it
  const gate = layout.gate,
    ga = radians(gate.rotation);
  place(gate.position[0], gate.position[1], ga);
  for (const s of [-1, 1]) {
    use("plaster");
    shape(s * 3.3, 2.7, 0, 1.15, 5.4, 1.3, "#cf6150");
    shape(s * 3.3, 0.2, 0, 1.22, 0.4, 1.37, "#9d4a3d");
    solid(s * 3.3, 0, 1.2, 1.4);
    use("dark");
    for (let j = 0; j < 15; j++)
      shape(s * 2.62, 1.2, -0.8 - j * 0.15, 0.04, 2.2, 0.04, "#6d2230");
    for (const y of [0.25, 1.2, 2.2])
      shape(s * 2.62, y, -1.85, 0.06, 0.09, 2.3, "#6d2230");
    shape(s * 2.64, 0.62, -1.85, 0.03, 0.75, 2.25, "#7b2937");
    solid(s * 2.66, -1.85, 0.2, 2.3);
  }
  use("plaster");
  shape(0, 6.15, 0, 7.75, 1.5, 1.35, "#dcd8cf");
  shape(0, 6.95, 0, 7.9, 0.12, 1.5, "#b7b1a7");
  for (const s of [-1, 1])
    sign(
      "SILVER OAK|UNIVERSITY",
      0,
      6.15,
      s * 0.69,
      5,
      1.38,
      "#dcd8cf",
      "#4a3d40",
      s > 0 ? 0 : Math.PI,
    );
  use("plaster");
  shape(7.3, 1.15, 0.5, 5.4, 2.3, 0.6, "#c75646");
  shape(7.3, 1.25, 0.82, 4.6, 1.6, 0.05, "#8d3c33");
  solid(7.3, 0.5, 5.4, 0.8);
  canvas(
    4.4,
    1.5,
    1024,
    7.3,
    1.25,
    0.86,
    (c, W, H) => {
      c.font = "800 150px Georgia";
      c.textAlign = "center";
      for (const [o, ink] of [
        [5, "#4f2019"],
        [0, "#c99b54"],
      ] as const) {
        c.fillStyle = ink;
        c.fillText("SILVER OAK", W / 2 + o, H * 0.44 + o, W * 0.95);
        c.fillText("UNIVERSITY", W / 2 + o, H * 0.88 + o, W * 0.95);
      }
    },
    { clear: true },
  );
  // Tea stall under a green net, right of the gate
  place(21, 112, 0.25);
  use("plaster");
  shape(0, 1.5, -3, 9, 3, 4, "#c9b9a5");
  solid(0, -3, 9, 4);
  use("dark");
  shape(0, 1.5, -0.98, 7.6, 2.2, 0.1, "#2c2622");
  use("cloth");
  shape(0, 2.95, 1, 10, 0.05, 4.4, "#1f8b6a", unit, 0, 0.03);
  use("metal");
  for (const x of [-4.8, 0, 4.8])
    shape(x, 1.5, 3, 0.07, 3, 0.07, "#8a8d8e", pole);
  sign("TEA & SNACKS", 0, 3.3, 3.1, 5, 0.6, "#a41f2c", "#fff");
  use("plastic");
  for (let i = 0; i < 6; i++)
    shape(
      -3.6 + i * 1.4,
      0.24,
      1.6 + (i % 2),
      0.38,
      0.48,
      0.38,
      i % 2 ? "#d9b21f" : "#2b62a8",
      pole,
    );
  use("gloss");
  shape(-2.4, 0.55, -0.4, 2.6, 1.1, 0.8, "#e4e2dc");

  // Entrance lane: shade nets on the left, brick wall and planted kerb on the right
  const lane = [0.4617, -0.887],
    la = Math.atan2(-lane[0], -lane[1]);
  const along = (t: number, side: number) => [
    2.6 + lane[0] * t - lane[1] * side,
    104 + lane[1] * t + lane[0] * side,
  ];
  for (let t = 5; t < 56; t += 8) {
    const [x, z] = along(t + 4, 6.1);
    place(x, z, la, true);
    use("brick");
    shape(0.5, 1.1, 0, 0.3, 2.2, 8, "#a4593f", unit);
    use("plaster");
    shape(0.5, 1.1, -4, 0.44, 2.3, 0.4, "#b5a08a");
    use("corrugated");
    shape(0.5, 3.2, 0, 0.06, 2, 8, "#c3c2b8");
    use("granite");
    shape(-0.9, 0.24, 0, 0.3, 0.48, 8, "#a5a39c");
    use("dirt");
    shape(-0.2, 0.2, 0, 1.2, 0.36, 8, "#5d4835");
    for (let k = -3; k < 4; k += 1.5) {
      const [a, b] = kit.local(-0.25, k);
      plants.plant("areca", a, 0.3, b, 0.65 + rand() * 0.3, rand() * 6);
    }
  }
  for (const t of [9, 17, 25, 33, 41, 49]) {
    const [x, z] = along(t, 5.9);
    plants.plant(
      (["treeA", "treeB", "treeC"] as const)[(t >> 3) % 3],
      x,
      0,
      z,
      0.95 + rand() * 0.25,
      rand() * 6,
    );
  }
  for (let t = 6; t < 52; t += 6) {
    const [x, z] = along(t + 3, -4.1);
    place(x, z, la, true);
    use("cloth");
    shape(-1.1, 3.5, 0, 4.2, 0.03, 6.1, "#14805f", unit, 0, 0.13);
    use("metal");
    for (const s of [-3.1, 0.95])
      shape(s, 1.75, 3, 0.07, 3.6, 0.07, "#b6b8b8", pole);
    shape(-1.1, 3.55, 3, 4.1, 0.05, 0.05, "#b6b8b8", unit, 0, 0.13);
    pot(0.55, 1.2, "areca", 1.05);
    pot(0.55, -1.8, rand() < 0.3 ? "banana" : "areca", 0.95);
    use("concrete");
    shape(1.5, 0.03, 0, 0.3, 0.02, 6.05, "#bd8430");
  }
  // Open marble temple hall beside the lane
  const temple = layout.landmarks.temple;
  place(temple[0], temple[1], la + Math.PI / 2);
  use("marble");
  shape(0, 0.16, -4, 11, 0.32, 8, "#e9e6df");
  shape(0, 0.05, 0.4, 11, 0.16, 0.9, "#dedad2");
  solid(0, -4, 11, 8);
  for (const x of [-5, -1.8, 1.8, 5])
    for (const z of [-0.5, -7.5]) shape(x, 2, z, 0.5, 3.6, 0.5, "#d8d2c6");
  use("plaster");
  shape(0, 3.95, -4, 11.4, 0.3, 8.6, C.white);
  use("marble");
  shape(0, 1.5, -5.6, 5.4, 2.4, 2.4, "#eeebe4");
  shape(0, 2.9, -5.5, 5.9, 0.5, 2.8, "#f2efe8");
  for (const s of [-1, 1]) {
    use("gloss");
    shape(s * 1.1, 1.5, -4.36, 1.1, 1.8, 0.06, "#7c1a24");
    use("metal");
    shape(s * 1.1, 1.3, -4.3, 0.42, 1, 0.16, "#d8a63a", ball);
    shape(s * 1.1, 1.9, -4.3, 0.24, 0.26, 0.2, "#d8a63a", ball);
    shape(s * 3, 0.75, -4, 0.45, 0.9, 0.6, "#c99a33", ball);
    use("marble");
    const spire = new T.ConeGeometry(0.5, 1, 12);
    shape(s * 1.4, 4.7, -5.5, 1.9, 1.6, 1.9, "#e5e0d5", spire);
  }
  sign("TEMPLE", 0, 3.55, 0.36, 2.2, 0.4, "#f2ece0", "#8f2230");

  // Learjet display: kerbed bed, pots and railing
  const [jx, jz] = layout.landmarks.aircraft;
  const machine = vehicles();
  const painted = (rough = 0.3) =>
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: rough,
      metalness: 0.12,
      envMapIntensity: 1.1,
    });
  place(jx, jz, 0);
  use("granite");
  shape(0, 0.28, 0, 11.6, 0.56, 16.2, "#4b4d52");
  use("concrete");
  shape(0, 0.58, 0, 11.3, 0.06, 15.9, "#b4afa4");
  solid(0, 0, 11.6, 16.2);
  const jet = new T.Mesh(machine.jet, painted(0.2));
  jet.position.set(jx, 0.6, jz + 0.3);
  jet.castShadow = jet.receiveShadow = true;
  world.add(jet);
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      pot(s * 5.3, -7 + i * 2, i % 3 ? "bush" : "areca", 0.8, 0.58);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) pot(-4 + i * 2, s * 7.5, "bush", 0.8, 0.58);
  sign(
    "LEARJET|Silver Oak College of Aviation Technology",
    -5.83,
    0.3,
    0,
    3.2,
    0.4,
    "#1b2a4a",
    "#fff",
    -Math.PI / 2,
  );

  // Oak sculpture on its stepped granite planter
  const { sculpture } = layout.landmarks,
    ea = radians(163);
  place(sculpture[0], sculpture[1], ea);
  solid(0, 0, 8.2, 2.9);
  use("granite");
  shape(0, 0.5, 0, 8.2, 1, 2.9, "#3a3d42");
  shape(0, 1.25, -0.2, 3.4, 0.55, 1.6, "#33363b");
  use("dirt");
  shape(0, 1.01, 0, 7.8, 0.04, 2.5, "#54412f");
  const tubs = ["#3f8f3a", "#d9772b", "#c23f30", "#d9772b", "#3f8f3a"];
  for (let i = 0; i < 11; i++) {
    use("plastic");
    shape(-3.7 + i * 0.74, 1.16, 1.15, 0.46, 0.3, 0.4, tubs[i % 5], pole);
    const [a, b] = kit.local(-3.7 + i * 0.74, 1.15);
    plants.plant("areca", a, 1.2, b, 0.3, i);
  }
  for (const x of [-3.2, -2.3, 2.3, 3.2]) {
    const [a, b] = kit.local(x, -0.3);
    plants.plant("areca", a, 1, b, 0.6, x);
  }
  const bars: T.BufferGeometry[] = [];
  const curl = (
    x: number,
    y: number,
    r: number,
    phase: number,
    hand: number,
    turns = 1.35,
  ) => {
    const path: T.Vector3[] = [];
    for (let k = 0; k <= 30; k++) {
      const a = phase + (hand * k * turns * Math.PI * 2) / 30,
        q = r * (1 - 0.8 * (k / 30));
      path.push(new T.Vector3(x + Math.cos(a) * q, y + Math.sin(a) * q, 0));
    }
    bars.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(path),
        40,
        0.07,
        6,
        false,
      ).scale(1, 1, 1.9),
    );
  };
  const bend = (...p: number[][]) =>
    bars.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(p.map(([x, y]) => new T.Vector3(x, y, 0))),
        30,
        0.11,
        7,
        false,
      ).scale(1, 1, 1.7),
    );
  curl(0.05, 0.55, 0.52, Math.PI * 0.4, 1, 1.5);
  bend([0.2, 1.03], [0.5, 1.5], [0.1, 2.1], [0, 2.9]);
  for (const s of [-1, 1]) {
    bend([0, 2.2], [s * 0.6, 2.7], [s * 1.5, 2.8]);
    bend([0, 2.6], [s * 0.5, 3.4], [s * 1.25, 3.9]);
    bend([0, 2.9], [s * 0.2, 3.9], [s * 0.45, 4.7]);
    for (const [x, y, r] of [
      [1.55, 2.3, 0.42],
      [2.05, 2.95, 0.44],
      [1.2, 3, 0.36],
      [2.1, 3.75, 0.43],
      [1.35, 3.9, 0.42],
      [1.7, 4.6, 0.42],
      [0.85, 4.45, 0.4],
      [1.05, 5.2, 0.4],
      [0.42, 5.15, 0.36],
      [0.62, 3.6, 0.32],
      [1, 2.15, 0.34],
    ])
      curl(s * x, y, r, s > 0 ? Math.PI : 0, s);
  }
  curl(0, 5.75, 0.42, -Math.PI / 2, 1);
  const oak = new T.Mesh(
    mergeGeometries(bars),
    new T.MeshStandardMaterial({ color: "#f1ecdf", roughness: 0.42 }),
  );
  const [ox, oz] = kit.local(0, -0.2);
  oak.position.set(ox, 1.5, oz);
  oak.rotation.y = ea;
  oak.scale.setScalar(0.92);
  oak.castShadow = true;
  world.add(oak);
  // Seating ring on the plaza side of the sculpture
  for (const [x, z, r, n] of [
    [-2.6, 3.4, 0.35, 2],
    [2.6, 3.4, -0.35, 1],
    [-4.7, 5.6, 1.5, 2],
    [4.7, 5.6, -1.5, 0],
  ])
    mosaicBench(x, z, r, n);

  // Food court: curved canopy on yellow masts, kiosk row, tables
  const [cx, cz] = layout.landmarks.canteen;
  place(cx, cz, 0);
  const cloth = new T.PlaneGeometry(44, 15, 44, 16).rotateX(-Math.PI / 2),
    cp = cloth.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i),
      z = cp.getZ(i);
    cp.setY(
      i,
      4.7 +
        Math.cos((z / 15) * Math.PI) * 1.1 +
        Math.abs(Math.sin((x / 11) * Math.PI)) * -0.55,
    );
  }
  cloth.computeVertexNormals();
  const tent = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({
      color: "#d9c8a4",
      side: T.DoubleSide,
      roughness: 0.9,
      emissive: "#8a744a",
      emissiveIntensity: 0.16,
    }),
  );
  tent.position.set(cx, 0, cz);
  tent.castShadow = tent.receiveShadow = true;
  world.add(tent);
  for (let x = -22; x <= 22; x += 11)
    for (const z of [-7, 7]) {
      use("carpaint");
      shape(x, 2.5, z, 0.26, 5, 0.26, "#d8c21c", pole);
      use("concrete");
      shape(x, 0.3, z, 0.95, 0.6, 0.95, "#a7a298");
      solid(x, z, 0.95, 0.95);
      use("metal");
      shape(x, 5.05, 0, 0.1, 0.1, 14.5, "#cfc9b8");
    }
  const stalls = [
    "SOUTH INDIAN",
    "SANDWICH",
    "FAST FOOD",
    "TEA & COFFEE",
    "JUICE BAR",
    "CHINESE",
    "PUNJABI",
    "BAKERY",
    "ICE CREAM",
    "SNACKS",
  ];
  const stallInk = [
    "#8a4b1f",
    "#b92b2b",
    "#23588f",
    "#3b2a20",
    "#d07a1c",
    "#a11f34",
    "#2c6b3d",
    "#6a3c7d",
    "#1f7f93",
    "#b5841b",
  ];
  use("plaster");
  shape(0, 1.9, -10.6, 44, 3.8, 1.6, "#c7a67e");
  solid(0, -9.4, 44, 4);
  use("corrugated");
  shape(0, 3.5, -8.6, 44.6, 0.1, 3, "#b98452", unit, 0, 0);
  stalls.forEach((name, i) => {
    const x = -19.8 + i * 4.4;
    use("wood");
    for (const s of [-2.15, 2.15])
      shape(x + s, 1.7, -8.7, 0.16, 3.4, 2.4, "#8b5a34");
    shape(x, 0.52, -7.7, 4.1, 1.04, 0.5, "#a06a3b");
    use("granite");
    shape(x, 1.07, -7.7, 4.3, 0.07, 0.72, "#55585c");
    use("paint");
    shape(x, 2.1, -9.7, 4, 1.7, 0.1, i % 2 ? "#e8d9ba" : "#d5dcda");
    sign(name, x, 2.95, -7.38, 3.9, 0.62, stallInk[i], "#fff6df");
    use("glow");
    fine(x, 2.5, -8.6, 2.6, 0.05, 0.1, "#fff3d2");
  });
  for (let i = 0; i < 12; i++) {
    const x = -18.5 + (i % 6) * 7.2,
      z = i < 6 ? -3.4 : 1.9;
    use("wood");
    shape(x, 0.76, z, 2.3, 0.07, 0.8, "#b07d48");
    use("dark");
    for (const s of [-0.95, 0.95])
      shape(x + s, 0.38, z, 0.07, 0.76, 0.6, "#3a3b3d");
    use("wood");
    for (const s of [-1, 1])
      shape(x, 0.45, z + s * 0.78, 2.3, 0.06, 0.32, "#9b6b3c");
    if (i % 5 !== 2)
      for (const s of i % 2 ? [-1, 1] : [1])
        kit.person(x + 0.5 * s, z + s * 0.78, s > 0 ? 0 : Math.PI, "write");
    solid(x, z, 2.3, 1.9);
  }
  for (const x of [-15, -6, 3.5, 13]) {
    mosaicBench(x, 9.5, Math.PI, x > 0 ? 2 : 1);
    pot(x + 2, 9.2, "areca", 1.25);
  }
  // Plaza furniture and planting
  place();
  for (const [x, z] of [
    [-1.6, 3.4],
    [-1.6, 6.4],
  ])
    pot(x, z, "areca", 1.25);
  for (const [x, z] of [
    [-14, 21],
    [-20, 19.5],
    [31, 31],
    [45, -12.5],
    [51, -12.8],
  ])
    plants.plant("palm", x, 0, z, 0.95 + rand() * 0.25, rand() * 6);
  for (const [x, z] of [
    [-14, 21],
    [-20, 19.5],
  ]) {
    use("granite");
    shape(x, 0.3, z, 1.8, 0.6, 1.8, "#4a4c50", pole);
    solid(x, z, 1.7, 1.7);
  }
  for (let x = 21; x < 53; x += 2.6)
    pot(x, -13.6, x % 2 > 1 ? "bush" : "areca", 1.1);
  for (let x = 10; x < 20; x += 2.1) pot(x, -61.4, "areca", 1.15);
  // Terraced granite steps under a shade canopy, along the south side of Block D
  const st = terrace,
    sw = st.x1 - st.x0,
    sx = (st.x0 + st.x1) / 2,
    tread = (st.z1 - st.z0) / st.count;
  place();
  for (let i = 0; i < st.count; i++) {
    const z = st.z1 - (i + 0.5) * tread,
      h = (i + 1) * st.rise;
    use("granite");
    shape(sx, h / 2, z, sw, h, tread, i % 2 ? "#8b9093" : "#7d8285");
    shape(
      sx,
      h - 0.012,
      z + tread / 2 - 0.03,
      sw + 0.02,
      0.03,
      0.07,
      "#5d6265",
    );
    for (let x = st.x0 + 1.2 + (i % 2) * 1.5; x < st.x1 - 0.5; x += 3)
      if (i % 2 === 0) pot(x, z, rand() < 0.2 ? "banana" : "areca", 0.95);
  }
  for (const [x, i, k] of [
    [-10.2, 1, 3],
    [-11.1, 1, 6],
    [-17.4, 1, 1],
    [-18.3, 3, 9],
    [-23.1, 3, 10],
  ])
    kit.person(
      x,
      st.z1 - (i + 0.4) * tread,
      Math.PI,
      i === 1 ? "sit" : "write",
      k,
      -0.32,
    );
  const shadeCloth = new T.PlaneGeometry(sw, 5.4, 48, 10).rotateX(-Math.PI / 2),
    sp = shadeCloth.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const v = (sp.getZ(i) + 2.7) / 5.4,
      u = Math.abs(Math.sin(((sp.getX(i) + sw / 2) / 5.625) * Math.PI));
    sp.setY(i, 4.5 - v * 0.9 - u * (0.25 + 0.35 * v));
  }
  shadeCloth.computeVertexNormals();
  const awning = new T.Mesh(
    shadeCloth,
    new T.MeshStandardMaterial({
      color: "#d8cdbb",
      side: T.DoubleSide,
      roughness: 0.92,
    }),
  );
  awning.position.set(sx, 0, 6.8);
  awning.castShadow = awning.receiveShadow = true;
  world.add(awning);
  for (let x = st.x0; x <= st.x1 + 0.1; x += 5.625) {
    use("metal");
    shape(x, 1.8, 9.3, 0.09, 3.6, 0.09, "#c4662f", pole);
    solid(x, 9.3, 0.2, 0.2);
  }
  // People standing around the plaza
  for (const [x, z, turn, pose, k] of [
    [8.6, 5.3, 0.3, "talk", 1],
    [9.5, 4.5, 2.1, "stand", 4],
    [8.1, 4.2, -1.6, "talk", 11],
    [-8.5, 15.5, 1.2, "phone", 7],
    [-13.2, 17.2, 2.8, "talk", 6],
    [-13.9, 16.2, -0.2, "stand", 5],
    [15.8, 25.4, 0.5, "phone", 2],
    [28.6, -11.6, 3, "talk", 10],
    [29.6, -11.2, 1.7, "talk", 3],
    [5.6, -33, 1.5, "phone", 9],
    [39.4, -74, -2.6, "talk", 8],
    [38.4, -74.3, -0.8, "stand", 1],
    [-3.4, 109.6, -2.4, "phone", 4],
    [17.5, 110.5, -2.7, "talk", 2],
  ] as [number, number, number, Pose, number][]) {
    kit.person(x, z, turn, pose, k);
    solid(x, z, 0.4, 0.4);
  }
  // College flags along the plaza
  ["#1e44a8", "#7f4a2a", "#7a46a5", "#a3262f", "#2f7f57"].forEach((c, i) => {
    place(-3.5 - i * 5.6, 11.2, 0);
    use("metal");
    shape(0, 2.4, 0, 0.06, 4.8, 0.06, "#c4c6c7", pole);
    use("cloth");
    shape(0.48, 3.5, 0, 0.9, 2.4, 0.02, c);
  });
  // High-mast floodlight and lane lamps
  for (const [x, z] of [
    [-17, 12.5],
    [12, -66],
  ]) {
    place(x, z);
    use("metal");
    shape(0, 8, 0, 0.3, 16, 0.3, "#a9acad", pole);
    solid(0, 0, 0.5, 0.5);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05;
      use("dark");
      shape(
        Math.cos(a) * 0.9,
        15.8,
        Math.sin(a) * 0.9,
        0.5,
        0.45,
        0.4,
        "#3b3e41",
        unit,
        -a,
      );
      use("glow");
      fine(
        Math.cos(a) * 1.05,
        15.72,
        Math.sin(a) * 1.05,
        0.36,
        0.3,
        0.36,
        "#fff6dc",
      );
    }
  }
  // East service road: trees on both sides and a brick boundary
  const east = [
    [34, 41],
    [61.5, -13],
    [76, -55],
  ];
  for (let i = 1; i < east.length; i++) {
    const [a, b] = [east[i - 1], east[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      r = Math.atan2(-u[0], -u[1]);
    for (let t = 3; t < l; t += 7) {
      const x = a[0] + u[0] * t,
        z = a[1] + u[1] * t;
      place(x, z, r, true);
      use("brick");
      shape(5.4, 1.1, 0, 0.3, 2.2, 7, "#a4593f");
      use("corrugated");
      shape(5.4, 3.1, 0, 0.06, 1.8, 7, "#c3c2b8");
      use("granite");
      shape(4.3, 0.2, 0, 0.3, 0.4, 7, "#a5a39c");
      const [p, q] = kit.local(4.9, 1);
      plants.plant(
        (["treeC", "treeA", "treeB"] as const)[Math.floor(t) % 3],
        p,
        0,
        q,
        1 + rand() * 0.3,
        rand() * 6,
      );
      if (t > 8) for (const k of [-2, 0.6]) pot(-4.3, k, "areca", 1.05);
    }
  }
  // Roadside trees and rough ground planting
  for (const [x, z, s] of [
    [-12, 118, 1],
    [14, 119, 1.1],
    [27, 121, 1.35],
    [33, 113, 1.25],
    [-28, 116, 1.15],
    [-42, 111, 1.1],
    [-58, 106, 1.2],
    [-74, 99, 1],
    [-9, 158, 1.2],
    [18, 166, 1.3],
    [-38, 149, 1.1],
    [45, 176, 1.1],
    [-66, 138, 1.2],
    [70, 20, 1.2],
    [78, -8, 1.2],
    [88, -40, 1.1],
    [-12, 80, 1],
    [-22, 76, 1.1],
    [-60, 20, 1.2],
    [-62, -12, 1.2],
    [-50, -60, 1.1],
    [-20, -93, 1],
    [72, -84, 1.2],
    [84, -76, 1.1],
  ])
    plants.plant(
      (["treeA", "treeB", "treeC"] as const)[Math.floor(Math.abs(x)) % 3],
      x,
      0,
      z,
      s,
      rand() * 6,
    );

  // Parked two-wheelers, cars and auto rickshaws
  const fleets: Record<
    "car" | "scooter" | "auto",
    [number, number, number, string][]
  > = { car: [], scooter: [], auto: [] };
  const roadAngle = Math.atan2(80, 32);
  const paint = [
    "#e9e9e6",
    "#1c1f24",
    "#8c9196",
    "#a11f27",
    "#e9e9e6",
    "#31517c",
    "#c8c6bf",
    "#565b61",
  ];
  for (let i = 0; i < 26; i++) {
    const x = -14 - i * 1.02,
      z = 117.5 - i * 0.335;
    fleets.scooter.push([
      x,
      z,
      0.32 + rand() * 0.16,
      paint[Math.floor(rand() * 8)],
    ]);
    if (x > -19) solid(x, z, 0.9, 1.8);
  }
  for (let i = 0; i < 6; i++)
    fleets.car.push([-24 - i * 3.1, 124 - i * 1.05, 0.32, paint[(i * 3) % 8]]);
  for (let i = 0; i < 9; i++)
    fleets.car.push([
      -50 + i * 7.5,
      140.5 + i * 2.9,
      0.33 + (i % 2) * 3.14,
      paint[(i * 5 + 1) % 8],
    ]);
  fleets.car.push(
    [14.5, 115, 1.9, "#e9e9e6"],
    [33, 122, 1.2, "#8c9196"],
    [-5.5, 131, -0.4, "#1c1f24"],
  );
  fleets.auto.push([22, 123, 1.9, "#ffffff"], [30, 150, roadAngle, "#ffffff"]);
  place();
  solid(14.5, 115, 4, 4);
  solid(-5.5, 131, 2.6, 4.4);
  // Covered two-wheeler bay at the E-B end
  for (let i = 0; i < 9; i++)
    fleets.scooter.push([
      -29.5,
      9.8 + i * 1,
      1.5 + rand() * 0.1,
      paint[Math.floor(rand() * 8)],
    ]);
  solid(-29.5, 13.8, 2, 9.4);
  for (const kind of ["car", "scooter", "auto"] as const) {
    const list = fleets[kind];
    const mesh = new T.InstancedMesh(machine[kind], painted(0.28), list.length);
    list.forEach(([x, z, r, c], i) => {
      mesh.setMatrixAt(
        i,
        new T.Matrix4().makeRotationY(r).setPosition(x, 0.01, z),
      );
      mesh.setColorAt(i, new T.Color(c).lerp(new T.Color("#fff"), 0.06));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
  }
  place();
}
