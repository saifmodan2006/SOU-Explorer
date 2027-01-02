import type { Kit } from "./grounds";
import type { Surface } from "./materials";
import type { Pose } from "./student";

// Finishes for each kind of room, matched to the official tour where it shows one.
type Theme = {
  wall: string;
  end?: string;
  dado?: string;
  floor: string;
  finish: Surface;
  tiles?: boolean;
  ceiling: "panels" | "beams" | "timber" | "dark" | "open";
  windows: "one" | "both" | "high" | "none";
  curtain?: string;
  panelled?: boolean;
  posters?: string[];
  glow: string;
  seats?: number;
  pose?: Pose;
};
const base: Theme = {
  wall: "#e3e4ea",
  floor: "#e6e4de",
  finish: "gloss",
  tiles: true,
  ceiling: "panels",
  windows: "one",
  glow: "#fff6e8",
};
const themes = {
  library: {
    ...base,
    wall: "#eceef3",
    posters: ["Reading Area", "Silence Please", "New Arrivals"],
    glow: "#fffaf0",
    seats: 0.6,
    pose: "write",
  },
  classroom: {
    ...base,
    wall: "#d3d6e6",
    floor: "#b9b4a8",
    ceiling: "beams",
    windows: "high",
    posters: ["Time Table", "Course Outcomes", "Notice Board"],
    seats: 0.62,
    pose: "write",
  },
  smart: {
    ...base,
    wall: "#a9875f",
    panelled: true,
    floor: "#b98f66",
    finish: "wood",
    tiles: false,
    windows: "none",
    posters: ["Code of Conduct", "Programme Outcomes"],
    glow: "#ffe9c9",
    seats: 0.7,
    pose: "type",
  },
  computer: {
    ...base,
    wall: "#dfe1ec",
    end: "#c9cfe6",
    posters: ["Lab Rules", "Python", "Networking"],
    seats: 0.5,
    pose: "type",
  },
  lab: {
    ...base,
    wall: "#dcdfe9",
    dado: "#b9c6cf",
    floor: "#cfc8b9",
    windows: "high",
    posters: ["Lab Safety", "Periodic Table", "First Aid"],
    seats: 0.5,
    pose: "write",
  },
  clinic: {
    ...base,
    wall: "#eff1f0",
    dado: "#8fc4bd",
    curtain: "#6aa9a2",
    posters: ["Hand Hygiene", "Posture", "Patient Rights"],
    glow: "#f2fbff",
    seats: 0.5,
    pose: "sit",
  },
  office: {
    ...base,
    wall: "#a8794c",
    panelled: true,
    ceiling: "timber",
    floor: "#d9d2c4",
    windows: "one",
    curtain: "#d9cdb8",
    posters: ["Admissions", "Our Programmes"],
    glow: "#ffdfb0",
    seats: 0.4,
    pose: "sit",
  },
  hostel: {
    ...base,
    wall: "#e0a394",
    floor: "#cdbfae",
    curtain: "#6b2f57",
    ceiling: "beams",
    windows: "one",
    glow: "#ffe6c8",
    seats: 1,
    pose: "write",
  },
  hall: {
    ...base,
    wall: "#244e9a",
    dado: "#93a3bd",
    floor: "#a79a88",
    finish: "cloth",
    tiles: false,
    windows: "none",
    glow: "#fff0d6",
    seats: 0.55,
    pose: "sit",
  },
  court: {
    ...base,
    wall: "#9a6f47",
    panelled: true,
    ceiling: "timber",
    floor: "#b7a183",
    finish: "marble",
    windows: "none",
    glow: "#ffe2b8",
    seats: 0.5,
    pose: "sit",
  },
  workshop: {
    ...base,
    wall: "#d9dbd8",
    dado: "#5f6f7c",
    floor: "#8f9794",
    finish: "concrete",
    tiles: false,
    ceiling: "open",
    windows: "high",
    posters: ["Safety First", "Tool Chart", "Wear PPE"],
    glow: "#f4f8ff",
    pose: "stand",
  },
  design: {
    ...base,
    wall: "#f0eee8",
    end: "#e0b24a",
    floor: "#c9a77d",
    finish: "wood",
    tiles: false,
    ceiling: "open",
    windows: "both",
    posters: ["Colour", "Type", "Form"],
    seats: 0.5,
    pose: "write",
  },
  foyer: {
    ...base,
    wall: "#efece6",
    end: "#bc1b24",
    floor: "#eae5da",
    finish: "marble",
    windows: "none",
    posters: ["Engineering", "Design", "Nursing"],
    glow: "#fff3dc",
    pose: "phone",
  },
  mess: {
    ...base,
    wall: "#efe2c4",
    dado: "#c27b3a",
    floor: "#cbb89b",
    windows: "both",
    posters: ["Menu", "Don't Waste Food"],
    glow: "#ffeccc",
    seats: 0.6,
    pose: "write",
  },
  green: {
    ...base,
    wall: "#e4efe0",
    floor: "#c8cfc4",
    windows: "both",
    posters: ["Nutrient Cycle"],
    glow: "#f3e3ff",
  },
  temple: {
    ...base,
    wall: "#f3ead7",
    floor: "#f0ebe0",
    finish: "marble",
    windows: "both",
    glow: "#ffdca0",
  },
  studio: {
    ...base,
    wall: "#3d4350",
    floor: "#4a4642",
    finish: "cloth",
    tiles: false,
    ceiling: "dark",
    windows: "none",
    glow: "#fff4e4",
    seats: 1,
    pose: "talk",
  },
  games: {
    ...base,
    wall: "#cfe0d6",
    dado: "#295842",
    floor: "#b9483f",
    finish: "paint",
    tiles: false,
    windows: "high",
    posters: ["Fair Play"],
  },
  ignite: {
    ...base,
    wall: "#f2f2f0",
    end: "#e2662b",
    floor: "#9aa0a8",
    finish: "cloth",
    tiles: false,
    ceiling: "open",
    windows: "one",
    posters: ["Ideate", "Prototype", "Pitch"],
    pose: "talk",
  },
} satisfies Record<string, Theme>;
const kinds: [RegExp, keyof typeof themes][] = [
  [/^Library/, "library"],
  [/^Classroom|Mock Aircraft Classroom/, "classroom"],
  [/Smart Classroom/, "smart"],
  [/Computer|MAC Lab|Animation|Simulator/, "computer"],
  [/Hostel/, "hostel"],
  [/Auditorium/, "hall"],
  [/Moot Court/, "court"],
  [/Foyer|Aviation entrance/, "foyer"],
  [/Mess/, "mess"],
  [/Hydroponics/, "green"],
  [/Temple/, "temple"],
  [/E-Resource/, "studio"],
  [/Table Tennis/, "games"],
  [/Incubator/, "ignite"],
  [/OPD|clinic room|Nursing|Posture|Anatomy|Psychology/, "clinic"],
  [/Admission|Management|Conference|Derma|Wellness/, "office"],
  [/Design/, "design"],
  [/Enfield|Fronius|Engine|Airframe|Drone|Aircraft|Parking/, "workshop"],
];
export const themeOf = (room: string): Theme =>
  themes[kinds.find(([k]) => k.test(room))?.[1] ?? "lab"];

type Ink = CanvasRenderingContext2D;
// The view from a window: sky, neighbouring block, trees.
function outlook(c: Ink, W: number, H: number) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8fbfe6");
  sky.addColorStop(0.7, "#dcebf3");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#cdb798";
  c.fillRect(W * 0.3, H * 0.16, W * 0.7, H);
  c.fillStyle = "#5c6b75";
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++)
      c.fillRect(
        W * (0.34 + i * 0.11),
        H * (0.23 + j * 0.19),
        W * 0.06,
        H * 0.1,
      );
  for (let i = 0; i < 46; i++) {
    c.fillStyle = ["#3f7a35", "#5b9644", "#2f6130"][i % 3];
    c.beginPath();
    c.arc(
      W * ((i * 0.137) % 1),
      H * (0.98 - ((i * 0.071) % 0.3)),
      H * 0.09,
      0,
      7,
    );
    c.fill();
  }
}
const accents = ["#8f2530", "#1f5f8b", "#2f7f57", "#c27b1e"];
function poster(title: string, seed: number) {
  return (c: Ink, W: number, H: number) => {
    const ink = accents[seed % 4];
    c.fillStyle = "#fbfaf5";
    c.fillRect(0, 0, W, H);
    c.fillStyle = ink;
    c.fillRect(0, 0, W, H * 0.2);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `800 ${H * 0.1}px Arial`;
    c.fillText(title.toUpperCase(), W / 2, H * 0.105, W * 0.9);
    if (title === "Periodic Table") {
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 7; j++) {
          if (
            (j === 0 && i > 0 && i < 17) ||
            (j > 0 && j < 3 && i > 1 && i < 12)
          )
            continue;
          c.fillStyle = ["#e8a33d", "#6fae68", "#5b8fc4", "#c96a5e", "#a58ac2"][
            i < 2 ? 0 : i < 12 ? 2 : i < 16 ? 1 : i < 17 ? 3 : 4
          ];
          c.fillRect(
            W * (0.05 + i * 0.05),
            H * (0.27 + j * 0.095),
            W * 0.044,
            H * 0.083,
          );
        }
      return;
    }
    if (seed % 2) {
      c.fillStyle = ink;
      c.beginPath();
      c.arc(W * 0.28, H * 0.5, H * 0.17, 0, 7);
      c.fill();
      c.fillStyle = "#fbfaf5";
      c.beginPath();
      c.arc(W * 0.28, H * 0.5, H * 0.09, 0, 7);
      c.fill();
    } else
      for (let i = 0; i < 4; i++) {
        c.fillStyle = accents[(seed + i) % 4];
        const h = H * (0.12 + ((i * 7 + seed) % 5) * 0.045);
        c.fillRect(W * (0.1 + i * 0.09), H * 0.68 - h, W * 0.07, h);
      }
    c.fillStyle = "#8b8f94";
    for (let i = 0; i < 6; i++)
      c.fillRect(
        W * 0.54,
        H * (0.3 + i * 0.065),
        W * (0.38 - (i % 3) * 0.07),
        H * 0.022,
      );
    for (let i = 0; i < 3; i++) {
      c.fillStyle = accents[(seed + i) % 4];
      c.fillRect(W * (0.08 + i * 0.29), H * 0.78, W * 0.25, H * 0.13);
    }
  };
}
function writing(kind: string) {
  return (c: Ink, W: number, H: number) => {
    const slide = kind === "slide";
    c.fillStyle = slide ? "#173a63" : "#f8f9f8";
    c.fillRect(0, 0, W, H);
    c.textBaseline = "top";
    if (slide) {
      c.fillStyle = "#e9b949";
      c.fillRect(0, H * 0.2, W, H * 0.012);
    }
    c.fillStyle = slide ? "#fff" : "#274b8f";
    c.font = `700 ${H * 0.1}px ${slide ? "Arial" : "'Comic Sans MS', cursive"}`;
    const lines: Record<string, string[]> = {
      board: [
        "Unit 3: Work and Energy",
        "W = F · d cos θ",
        "KE = ½ m v²",
        "P = W / t",
        "Homework: Q 4 to 9",
      ],
      slide: [
        "Programs and Projects",
        "Shared goals across projects",
        "Plan, build, measure, learn",
        "Roles and responsibilities",
        "Case study and discussion",
      ],
      code: [
        "Today: lists and loops",
        "for item in items:",
        "    total += item.price",
        "print(total)",
        "Save work before logout",
      ],
    };
    lines[kind].forEach((l, i) => {
      if (i) {
        c.font = `${slide ? 500 : 600} ${H * 0.075}px ${kind === "code" ? "monospace" : slide ? "Arial" : "'Comic Sans MS', cursive"}`;
        if (!slide) c.fillStyle = i % 2 ? "#26282b" : "#a5303a";
      }
      c.fillText(
        (slide && i ? "•  " : "") + l,
        W * 0.06,
        H * (i ? 0.16 + i * 0.145 : 0.07),
        W * 0.86,
      );
    });
  };
}

export function interior(room: string, kit: Kit) {
  const { shape, use, canvas, solid, person, pole, unit, rand, sign } = kit,
    theme = themeOf(room);
  const trim = theme.panelled ? "#5f4026" : "#8b8880";
  // Floor
  use(theme.finish);
  shape(0, -0.094, 0, 14, 0.18, 18, theme.floor);
  use("dark");
  if (theme.tiles)
    for (let i = -9; i <= 9; i += 1.2) {
      if (Math.abs(i) < 7) shape(i, 0.001, 0, 0.009, 0.003, 18, "#a9a69d");
      shape(0, 0.001, i, 14, 0.003, 0.009, "#a9a69d");
    }
  // Walls
  const wall = (c: string): Surface =>
    theme.panelled && c === theme.wall ? "wood" : "paint";
  for (const s of [-1, 1]) {
    use(wall(theme.wall));
    shape(s * 7, 2, 0, 0.2, 4, 18, theme.wall);
    const c = s < 0 ? (theme.end ?? theme.wall) : theme.wall;
    use(wall(c));
    if (room.startsWith("Hostel") && s < 0) {
      use("brick");
      shape(0, 2, -9, 14, 4, 0.2, "#a4593f");
    } else shape(0, 2, s * 9, 14, 4, 0.2, c);
    if (theme.dado) {
      use("gloss");
      shape(s * 6.89, 0.55, 0, 0.03, 1.1, 18, theme.dado);
      shape(0, 0.55, s * 8.89, 14, 1.1, 0.03, theme.dado);
    }
    use(theme.panelled ? "wood" : "gloss");
    shape(s * 6.87, 0.06, 0, 0.05, 0.12, 18, trim);
    shape(0, 0.06, s * 8.87, 14, 0.12, 0.05, trim);
    if (theme.panelled) {
      use("dark");
      for (let z = -8; z < 9; z += 1.5)
        shape(s * 6.895, 2, z, 0.02, 4, 0.025, "#4a3018");
      for (let x = -6; x < 7; x += 1.5)
        shape(x, 2, s * 8.895, 0.025, 4, 0.02, "#4a3018");
    }
  }
  // Ceiling and lights
  const lamps = (y: number, w: number, d: number) => {
    use("glow");
    for (const x of [-4, 0, 4])
      for (const z of [-6, -2, 2, 6]) shape(x, y, z, w, 0.03, d, "#ffffff");
  };
  if (theme.ceiling === "panels") {
    use("paint");
    shape(0, 4, 0, 14, 0.17, 18, "#f6f6f3");
    use("dark");
    for (let i = -8.4; i < 9; i += 0.6) {
      if (Math.abs(i) < 7) shape(i, 3.912, 0, 0.022, 0.012, 18, "#bcbdbc");
      shape(0, 3.912, i, 14, 0.012, 0.022, "#bcbdbc");
    }
    lamps(3.9, 0.58, 0.58);
  } else if (theme.ceiling === "beams") {
    use("paint");
    shape(0, 4, 0, 14, 0.17, 18, "#eceae4");
    for (const z of [-4.2, 1.8]) shape(0, 3.76, z, 14, 0.36, 0.34, "#e4e2dc");
    use("glow");
    for (const x of [-3.6, 3.6])
      for (const z of [-7, -1.2, 4.6])
        shape(x, 3.86, z, 1.25, 0.05, 0.06, "#ffffff");
  } else if (theme.ceiling === "timber") {
    use("paint");
    shape(0, 4, 0, 14, 0.17, 18, "#f3eee4");
    use("wood");
    for (const s of [-1, 1]) {
      shape(s * 5.9, 3.8, 0, 2.2, 0.24, 18, "#a2764b");
      shape(0, 3.8, s * 7.9, 14, 0.24, 2.2, "#a2764b");
    }
    use("glow");
    for (const s of [-1, 1])
      shape(s * 4.74, 3.86, 0, 0.06, 0.05, 13.4, "#ffe0a8");
    for (const x of [-3, 0, 3])
      for (const z of [-5, -1.5, 2, 5.5])
        shape(x, 3.91, z, 0.24, 0.02, 0.24, "#fff3d8", pole);
  } else {
    const dark = theme.ceiling === "dark";
    use("paint");
    shape(0, 4, 0, 14, 0.17, 18, dark ? "#24262c" : "#dfe0dd");
    use("metal");
    for (const x of [-5, 0.8, 5])
      shape(x, 3.72, 0, 0.2, 0.2, 18, dark ? "#4a4d52" : "#c4c7c8");
    use("dark");
    for (const z of [-5.4, 0, 5.4])
      shape(0, 3.84, z, 14, 0.16, 0.12, "#5a5d61");
    use("glow");
    for (const x of [-2.6, 3])
      for (const z of [-5.4, 0, 5.4])
        shape(x, 3.6, z, 0.16, 0.05, 2.2, "#ffffff");
  }
  // Fans hang from everything except timber and dark ceilings.
  if (["panels", "beams"].includes(theme.ceiling) && theme.finish !== "cloth")
    for (const x of [-2, 2])
      for (const z of [-4, 0, 4]) {
        use("plastic");
        shape(x, 3.7, z, 0.035, 0.42, 0.035, "#e9e7e1", pole);
        shape(x, 3.48, z, 0.24, 0.11, 0.24, "#e9e7e1", pole);
        for (let k = 0; k < 3; k++)
          shape(
            x + Math.cos(k * 2.09 + z) * 0.38,
            3.47,
            z - Math.sin(k * 2.09 + z) * 0.38,
            0.58,
            0.012,
            0.13,
            "#e9e7e1",
            unit,
            k * 2.09 + z,
          );
      }
  // Windows on the right wall, or both
  const glazed =
    theme.windows === "none" ? [] : theme.windows === "both" ? [-1, 1] : [1];
  for (const s of glazed) {
    const high = theme.windows === "high",
      y = high ? 2.72 : 2.05,
      h = high ? 0.95 : 1.65;
    for (const z of [-6, -2.6, 0.8, 4.2]) {
      canvas(2.3, h, 256, s * 6.885, y, z, outlook, {
        glow: true,
        rotation: (-s * Math.PI) / 2,
      });
      use("dark");
      for (const d of [-1.15, 0, 1.15])
        shape(s * 6.86, y, z + d, 0.06, h + 0.06, 0.06, "#5b4a38");
      for (const d of [-h / 2, h / 2])
        shape(s * 6.86, y + d, z, 0.06, 0.06, 2.36, "#5b4a38");
      use("granite");
      shape(s * 6.8, y - h / 2 - 0.06, z, 0.24, 0.05, 2.6, "#8d8f90");
      if (theme.curtain) {
        use("metal");
        shape(s * 6.74, y + h / 2 + 0.16, z, 0.03, 0.03, 2.9, "#b08d57");
        use("cloth");
        for (const d of [-1, 1])
          for (let k = 0; k < 4; k++)
            shape(
              s * (6.75 + (k % 2) * 0.03),
              y - 0.1,
              z + d * (1.28 - k * 0.11),
              0.06,
              h + 0.5,
              0.1,
              theme.curtain,
            );
      }
    }
  }
  // Split air conditioners and posters on the plain wall
  if (theme.ceiling !== "open" && theme.ceiling !== "beams")
    for (const z of [-5.2, 3]) {
      use("plastic");
      shape(-6.76, 3.3, z, 0.24, 0.32, 1.05, "#f4f3ef");
      use("dark");
      shape(-6.66, 3.17, z, 0.05, 0.03, 0.9, "#4b4f53");
    }
  (theme.posters ?? []).forEach((title, i) => {
    if (glazed.includes(-1)) {
      const x = i % 2 ? 5.2 : -5.2;
      if (i < 2)
        canvas(1.5, 1.05, 384, x, 2.1, -8.86, poster(title, i + room.length));
      return;
    }
    const z = -4.6 + i * 3;
    use("dark");
    shape(-6.89, 2.1, z, 0.02, 1.13, 1.58, "#3b3d40");
    canvas(1.5, 1.05, 384, -6.87, 2.1, z, poster(title, i + room.length), {
      rotation: Math.PI / 2,
    });
  });
  // Way out, behind the arrival point
  use("wood");
  for (const s of [-1, 1]) {
    shape(s * 0.5, 1.12, 8.86, 0.96, 2.24, 0.07, "#8a5a33");
    shape(s * 1.05, 1.16, 8.84, 0.12, 2.34, 0.14, "#5f3c20");
  }
  shape(0, 2.32, 8.84, 2.22, 0.12, 0.14, "#5f3c20");
  use("glass");
  for (const s of [-1, 1])
    shape(s * 0.5, 1.5, 8.81, 0.42, 0.9, 0.02, "#a9c6cf");
  use("metal");
  for (const s of [-1, 1])
    shape(s * 0.12, 1.08, 8.78, 0.03, 0.42, 0.03, "#d8d8d4", pole);
  sign("EXIT", 0, 2.62, 8.84, 0.8, 0.26, "#137a46", "#fff", Math.PI);
  use("cloth");
  shape(0, 0.012, 7.9, 1.7, 0.012, 1, "#5b3434");
  // Switch plate, fire extinguisher and bin by the door
  use("plastic");
  shape(1.5, 1.3, 8.87, 0.24, 0.13, 0.03, "#f4f3ef");
  shape(2, 0.28, 8.5, 0.36, 0.56, 0.36, "#2b6b49", pole);
  use("carpaint");
  shape(-1.6, 0.62, 8.74, 0.17, 0.5, 0.17, "#c4161c", pole);
  use("paint");

  // Board on the end wall
  const board = (w: number, kind: "board" | "slide" | "code", x = 0) => {
    use("metal");
    shape(x, 2.02, -8.86, w + 0.1, w * 0.36 + 0.1, 0.04, "#b9bcbd");
    canvas(w, w * 0.36, 1024, x, 2.02, -8.83, writing(kind), {
      glow: true,
    });
    use("paint");
  };
  // Staff and visitors on their feet, one set for each kind of room
  const crowd = (list: [number, number, number, Pose, number][]) =>
    list.forEach(([x, z, turn, pose, look]) => {
      person(x, z, turn, pose, look);
      solid(x, z, 0.4, 0.4);
    });
  const pick = Math.floor(rand() * 9);
  return { theme, board, crowd, pick };
}

// A few people in the rooms whose furniture does not seat anyone.
export function bystanders(room: string, kit: Kit, solids: number[][]) {
  const { seats, pose = "stand" } = themeOf(room);
  if (seats && !/Lab|Museum|Foyer|Psychology/.test(room)) return;
  const clear = (x: number, z: number) =>
    !solids.some(
      ([a, b, w, d]) =>
        Math.abs(x - a) < w + 0.45 && Math.abs(z - b) < d + 0.45,
    );
  let n = 0;
  for (const [x, z, turn] of [
    [1.1, -4.2, 2.2],
    [-1.3, -1.4, 0.9],
    [5.6, 0.4, 1.4],
    [-5.9, 2.9, -1.2],
    [-1.9, -5.6, -2.4],
  ]) {
    if (!clear(x, z) || n > 3) continue;
    kit.person(
      x,
      z,
      turn,
      n % 2 ? "stand" : seats ? "talk" : pose,
      n * 3 + room.length,
    );
    kit.solid(x, z, 0.4, 0.4);
    n++;
  }
}
