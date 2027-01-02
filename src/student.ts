import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// People at adult proportions, about 1.7 m tall, facing -Z. Each joint is one mesh
// with its colours stored per vertex. Look 0 is the visitor.
export type Pose = "stand" | "talk" | "phone" | "sit" | "type" | "write";
type Hair = "short" | "swept" | "curly" | "long" | "bun" | "braid";
type Outfit = "jacket" | "shirt" | "tee" | "kurta" | "coat" | "blazer";
type Look = {
  skin: string;
  hair: Hair;
  outfit: Outfit;
  top: string;
  legs: string;
  shoe: string;
  woman?: boolean;
  beard?: boolean;
  glasses?: boolean;
  bag?: string;
  pass?: boolean;
  grey?: boolean;
};
const looks: Look[] = [
  {
    skin: "#a8714e",
    hair: "swept",
    outfit: "jacket",
    top: "#8f2530",
    legs: "#2c3a52",
    shoe: "#dcdad4",
    bag: "#20262f",
  },
  {
    skin: "#b47c55",
    hair: "long",
    outfit: "kurta",
    top: "#a3344a",
    legs: "#efe6d6",
    shoe: "#8a5a3a",
    woman: true,
    pass: true,
  },
  {
    skin: "#8f5b3d",
    hair: "short",
    outfit: "shirt",
    top: "#5f86a8",
    legs: "#22262d",
    shoe: "#26272a",
    beard: true,
    pass: true,
  },
  {
    skin: "#c08a63",
    hair: "braid",
    outfit: "kurta",
    top: "#1f6f6b",
    legs: "#22262d",
    shoe: "#b08a5c",
    woman: true,
    bag: "#5b2b2f",
  },
  {
    skin: "#9c6747",
    hair: "curly",
    outfit: "tee",
    top: "#d7d2c4",
    legs: "#4a5d78",
    shoe: "#e8e6e0",
    bag: "#39424a",
    pass: true,
  },
  {
    skin: "#b98058",
    hair: "bun",
    outfit: "coat",
    top: "#ece9e1",
    legs: "#33415a",
    shoe: "#26272a",
    woman: true,
    glasses: true,
    pass: true,
  },
  {
    skin: "#7d4f35",
    hair: "short",
    outfit: "blazer",
    top: "#22304f",
    legs: "#22304f",
    shoe: "#1a1614",
    pass: true,
  },
  {
    skin: "#ad7650",
    hair: "long",
    outfit: "tee",
    top: "#c9913a",
    legs: "#2c3a52",
    shoe: "#e8e6e0",
    woman: true,
    bag: "#39424a",
    glasses: true,
  },
  {
    skin: "#a06a49",
    hair: "swept",
    outfit: "coat",
    top: "#ece9e1",
    legs: "#3b3a3c",
    shoe: "#26272a",
    pass: true,
  },
  {
    skin: "#8a583b",
    hair: "short",
    outfit: "shirt",
    top: "#d9dde0",
    legs: "#3b3a3c",
    shoe: "#2a1d16",
    beard: true,
    glasses: true,
    grey: true,
  },
  {
    skin: "#b27a54",
    hair: "braid",
    outfit: "kurta",
    top: "#6a4a8c",
    legs: "#d9cfe0",
    shoe: "#8a5a3a",
    woman: true,
    pass: true,
  },
  {
    skin: "#96623f",
    hair: "curly",
    outfit: "shirt",
    top: "#3f6b4c",
    legs: "#4a4338",
    shoe: "#dcdad4",
    beard: true,
    bag: "#20262f",
  },
];

type Part = { geo: T.BufferGeometry; colour: string };
const tint = new T.Color();
function coloured(geo: T.BufferGeometry, colour: string) {
  tint.set(colour);
  const n = geo.attributes.position.count,
    list = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) tint.toArray(list, i * 3);
  geo.setAttribute("color", new T.BufferAttribute(list, 3));
  geo.deleteAttribute("uv");
  return geo;
}
const ball = (
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  detail = 9,
) =>
  new T.SphereGeometry(1, detail, Math.ceil(detail * 0.7))
    .scale(rx, ry, rz)
    .translate(x, y, z);
const lathe = (points: number[][], depth: number, sides = 20) =>
  new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    sides,
  ).scale(1, 1, depth);
// Rounded limb hanging from its joint, with a fuller middle.
const limb = (top: number, mid: number, end: number, length: number) =>
  new T.LatheGeometry(
    [
      [0.001, -length - end * 0.75],
      [end * 0.75, -length - end * 0.45],
      [end, -length],
      [(mid + end) / 2, -length * 0.72],
      [mid, -length * 0.36],
      [top, 0],
      [top * 0.72, top * 0.6],
      [0.001, top * 0.86],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  );
const tube = (points: number[][], r: number, steps = 10, sides = 6) =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))),
    steps,
    r,
    sides,
  );
function warp(geo: T.BufferGeometry, f: (v: T.Vector3) => void) {
  const at = geo.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < at.count; i++) {
    f(v.fromBufferAttribute(at, i));
    at.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
const shade = (colour: string, k: number) =>
  "#" + new T.Color(colour).multiplyScalar(k).getHexString();

function head(look: Look): Part[] {
  const { skin, hair, woman } = look,
    Y = 1.605;
  const skull = warp(new T.SphereGeometry(1, 26, 20), (v) => {
    const low = Math.max(0, -v.y),
      front = Math.max(0, -v.z);
    // Narrow jaw, forward chin and a flatter face plane
    v.x *= (1 - 0.34 * low ** 1.6) * (1 + 0.04 * Math.max(0, v.y));
    v.z += low ** 2 * 0.2 * (v.z > 0 ? -1.6 : 0.25);
    v.z *= 1 - front * 0.07;
    v.set(v.x * (woman ? 0.071 : 0.075), v.y * 0.113 + Y, v.z * 0.094);
  });
  const lip = woman ? "#9c4a44" : shade(skin, 0.68),
    ink = look.grey ? "#3b3735" : "#15100e";
  const parts: Part[] = [
    { geo: skull, colour: skin },
    {
      geo: lathe(
        [
          [0.054, 1.42],
          [0.047, 1.48],
          [0.05, 1.55],
        ],
        1,
        14,
      ),
      colour: shade(skin, 0.93),
    },
    // Nose bridge, tip and nostrils
    {
      geo: tube(
        [
          [0, Y + 0.022, -0.086],
          [0, Y, -0.097],
          [0, Y - 0.019, -0.108],
        ],
        0.0085,
      ),
      colour: skin,
    },
    { geo: ball(0, Y - 0.021, -0.101, 0.0135, 0.0095, 0.013), colour: skin },
    { geo: ball(0, Y - 0.0465, -0.0865, 0.0215, 0.0045, 0.009), colour: lip },
    {
      geo: ball(0, Y - 0.054, -0.0845, 0.018, 0.0055, 0.0095),
      colour: shade(lip, 1.15),
    },
  ];
  for (const s of [-1, 1]) {
    parts.push(
      {
        geo: ball(s * 0.029, Y + 0.014, -0.0785, 0.0135, 0.0082, 0.009),
        colour: "#e9e4dc",
      },
      {
        geo: ball(s * 0.0285, Y + 0.014, -0.0855, 0.0058, 0.0064, 0.0035, 8),
        colour: "#1d100b",
      },
      {
        geo: ball(s * 0.029, Y + 0.0205, -0.0795, 0.0155, 0.0045, 0.0098),
        colour: shade(skin, woman ? 0.5 : 0.78),
      },
      {
        geo: tube(
          [
            [s * 0.014, Y + 0.034, -0.0885],
            [s * 0.029, Y + 0.0385, -0.0855],
            [s * 0.046, Y + 0.033, -0.0735],
          ],
          woman ? 0.0022 : 0.0034,
          6,
          5,
        ),
        colour: ink,
      },
      {
        geo: ball(s * 0.0755, Y + 0.004, 0.006, 0.009, 0.026, 0.016),
        colour: shade(skin, 0.94),
      },
    );
    if (woman)
      parts.push({
        geo: ball(s * 0.08, Y - 0.026, 0.002, 0.005, 0.008, 0.005, 6),
        colour: "#d3a544",
      });
    if (look.glasses)
      parts.push(
        {
          geo: new T.TorusGeometry(0.0195, 0.0022, 5, 18).translate(
            s * 0.029,
            Y + 0.013,
            -0.094,
          ),
          colour: "#17181a",
        },
        {
          geo: tube(
            [
              [s * 0.048, Y + 0.016, -0.09],
              [s * 0.078, Y + 0.016, 0],
            ],
            0.0019,
            2,
            4,
          ),
          colour: "#17181a",
        },
      );
  }
  // Scalp: points below the hairline are pulled inside the skull.
  const fuller = hair === "curly" ? 1.16 : hair === "swept" ? 1.1 : 1.06;
  parts.push({
    geo: warp(new T.SphereGeometry(1, 32, 26), (v) => {
      const face = v.z < 0.12,
        line = face
          ? 0.5 + 0.16 * Math.cos(v.x * 2.4) - Math.abs(v.x) * 0.55
          : -0.42;
      const wave =
        hair === "curly"
          ? 0.05 * Math.sin(v.x * 17) * Math.cos(v.y * 15 + v.z * 13)
          : 0.018 * Math.sin(v.x * 30 + v.z * 9);
      const rise =
        hair === "swept" && v.y > 0.4 && v.z < 0 ? 0.1 * (1 + v.x) : 0;
      // A soft transition keeps the hairline smooth.
      const on = T.MathUtils.smoothstep(v.y, line - 0.1, line + 0.1),
        k = 0.88 + on * (fuller + wave + rise - 0.88);
      v.set(
        v.x * 0.077 * k,
        v.y * 0.112 * k + Y + 0.003,
        v.z * 0.097 * k + 0.003,
      );
    }),
    colour: ink,
  });
  if (hair === "long")
    parts.push({
      geo: warp(new T.CylinderGeometry(1, 1, 1, 18, 8), (v) => {
        const t = 0.5 - v.y,
          w = 0.084 + 0.022 * Math.sin(t * 3),
          front = v.z < 0 ? 0.35 : 1;
        v.set(
          v.x * w,
          Y + 0.045 - t * 0.33,
          v.z * 0.05 * front + 0.055 + t * 0.03,
        );
      }),
      colour: ink,
    });
  if (hair === "bun")
    parts.push(
      { geo: ball(0, Y + 0.035, 0.115, 0.045, 0.043, 0.038), colour: ink },
      {
        geo: new T.TorusGeometry(0.03, 0.007, 6, 14).translate(
          0,
          Y + 0.035,
          0.097,
        ),
        colour: "#8a2a38",
      },
    );
  if (hair === "braid")
    for (let i = 0; i < 9; i++)
      parts.push({
        geo: ball(
          (i % 2 ? 1 : -1) * 0.007,
          Y - 0.05 - i * 0.042,
          0.092 + Math.min(i, 3) * 0.013,
          0.026 - i * 0.0012,
          0.027,
          0.022,
          8,
        ),
        colour: i === 8 ? "#a8323c" : ink,
      });
  if (look.beard)
    parts.push({
      geo: warp(new T.SphereGeometry(1, 24, 18), (v) => {
        const low = Math.max(0, -v.y),
          on =
            v.y < -0.3 &&
            v.z < 0.25 &&
            !(v.z < -0.72 && v.y > -0.62 && Math.abs(v.x) < 0.34);
        const k = on ? 1.035 : 0.9;
        v.x *= 1 - 0.34 * low ** 1.6;
        v.z += low ** 2 * 0.2 * (v.z > 0 ? -1.6 : 0.25);
        v.z *= 1 - Math.max(0, -v.z) * 0.07;
        v.set(v.x * 0.075 * k, v.y * 0.113 * k + Y, v.z * 0.094 * k);
      }),
      colour: shade(ink, 1.2),
    });
  return parts;
}

// Skeleton shared by walking and posed people.
function body(index: number, seated = false) {
  const look = looks[index % looks.length],
    { skin, outfit, top, woman } = look,
    root = new T.Group(),
    trunk = new T.Group(),
    neck = new T.Group();
  root.add(trunk);
  trunk.add(neck);
  const fabric = new T.MeshStandardMaterial({ color: top, roughness: 0.88 }),
    mixed = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
  const add = (
    parent: T.Object3D,
    parts: Part[],
    cloth: T.BufferGeometry[] = [],
  ) => {
    if (parts.length) {
      const mesh = new T.Mesh(
        mergeGeometries(parts.map((p) => coloured(p.geo, p.colour))),
        mixed,
      );
      mesh.castShadow = true;
      parent.add(mesh);
    }
    if (cloth.length) {
      const mesh = new T.Mesh(
        mergeGeometries(cloth.map((g) => coloured(g, "#ffffff"))),
        fabric,
      );
      mesh.castShadow = true;
      parent.add(mesh);
    }
  };
  const w = woman ? 0.9 : 1,
    hip = woman ? 1.02 : 0.98;
  const extras: Part[] = [],
    cloth: T.BufferGeometry[] = [];
  const hem = seated
    ? 0.84
    : outfit === "coat"
      ? 0.62
      : outfit === "kurta"
        ? 0.5
        : outfit === "blazer"
          ? 0.8
          : 0.87;
  const skirt =
    hem < 0.75
      ? [
          [0.2 * hip, hem],
          [0.196 * hip, hem + 0.06],
          [0.176 * hip, 0.84],
        ]
      : [
          [0.155 * hip, hem],
          [0.17 * hip, hem + 0.02],
        ];
  cloth.push(
    lathe(
      [
        ...skirt,
        [0.17 * hip, 0.95],
        [0.148 * (woman ? 0.93 : 1.02), 1.07],
        [0.163 * w, 1.19],
        [0.184 * w, 1.3],
        [0.186 * w, 1.37],
        [0.162 * w, 1.42],
        [0.088, 1.458],
        [0.058, 1.47],
      ],
      0.62,
      26,
    ),
  );
  if (woman) cloth.push(ball(0, 1.285, -0.05, 0.125, 0.085, 0.072, 16));
  // Hips and waistband
  extras.push({
    geo: lathe(
      [
        [0.001, 0.8],
        [0.12, 0.815],
        [0.158, 0.88],
        [0.156, 0.96],
      ],
      0.64,
    ),
    colour: look.legs,
  });
  const front = (y: number) => -0.62 * (y > 1.28 ? 0.186 : 0.17) * w - 0.004;
  if (outfit === "shirt" || outfit === "coat" || outfit === "blazer") {
    const inner =
      outfit === "blazer"
        ? "#e9ebee"
        : outfit === "coat"
          ? "#6f8fa6"
          : shade(top, 0.82);
    // Collar wings, placket and buttons
    for (const s of [-1, 1])
      extras.push({
        geo: new T.BoxGeometry(0.052, 0.012, 0.045)
          .rotateX(0.75)
          .rotateZ(s * -0.5)
          .translate(s * 0.036, 1.452, -0.05),
        colour:
          outfit === "shirt"
            ? shade(top, 1.08)
            : outfit === "coat"
              ? top
              : shade(top, 0.8),
      });
    extras.push({
      geo: new T.BoxGeometry(outfit === "shirt" ? 0.018 : 0.05, 0.3, 0.012)
        .rotateX(0.05)
        .translate(0, 1.27, front(1.3)),
      colour: inner,
    });
    for (let i = 0; i < 4; i++)
      extras.push({
        geo: ball(
          0,
          1.38 - i * 0.085,
          front(1.3) - 0.008,
          0.005,
          0.005,
          0.003,
          6,
        ),
        colour: "#33302c",
      });
  }
  if (outfit === "jacket")
    extras.push(
      {
        geo: new T.BoxGeometry(0.014, 0.46, 0.012).translate(
          0,
          1.17,
          front(1.3),
        ),
        colour: "#d9d6cf",
      },
      {
        geo: new T.TorusGeometry(0.066, 0.019, 8, 18)
          .rotateX(Math.PI / 2 - 0.25)
          .translate(0, 1.455, 0),
        colour: shade(top, 0.75),
      },
    );
  if (outfit === "kurta") {
    const scarf = index % 2 ? "#e6cf9a" : "#f0e4d6";
    // Dupatta over the left shoulder and a printed hem
    extras.push(
      {
        geo: warp(new T.BoxGeometry(0.12, 1, 0.012, 2, 14, 1), (v) => {
          const t = 0.5 - v.y;
          v.set(
            v.x - 0.105 + 0.012 * Math.sin(t * 9),
            1.44 - t * 0.62,
            v.z - 0.1 - 0.05 * Math.sin(Math.min(1, t * 1.6) * Math.PI),
          );
        }),
        colour: scarf,
      },
      {
        geo: lathe(
          [
            [0.203 * hip, hem + 0.002],
            [0.2 * hip, hem + 0.045],
          ],
          0.625,
          26,
        ),
        colour: scarf,
      },
    );
  }
  if (look.pass) {
    for (const s of [-1, 1])
      extras.push({
        geo: tube(
          [
            [s * 0.06, 1.455, -0.03],
            [s * 0.05, 1.36, front(1.36) + 0.004],
            [0, 1.17, front(1.2) - 0.016],
          ],
          0.005,
          8,
          5,
        ),
        colour: "#d8b92f",
      });
    extras.push(
      {
        geo: new T.BoxGeometry(0.056, 0.082, 0.005).translate(
          0,
          1.125,
          front(1.2) - 0.016,
        ),
        colour: "#f2f2ee",
      },
      {
        geo: new T.BoxGeometry(0.056, 0.02, 0.006).translate(
          0,
          1.156,
          front(1.2) - 0.0165,
        ),
        colour: "#8f2530",
      },
    );
  }
  add(trunk, extras, cloth);
  if (look.bag && !seated) {
    const bag = look.bag;
    add(trunk, [
      { geo: ball(0, 1.21, 0.175, 0.135, 0.2, 0.08, 16), colour: bag },
      {
        geo: ball(0, 1.12, 0.238, 0.098, 0.085, 0.035),
        colour: shade(bag, 1.3),
      },
      {
        geo: tube(
          [
            [-0.04, 1.4, 0.15],
            [0, 1.44, 0.15],
            [0.04, 1.4, 0.15],
          ],
          0.008,
        ),
        colour: shade(bag, 0.7),
      },
      ...[-1, 1].map((s) => ({
        geo: tube(
          [
            [s * 0.09, 1.38, 0.13],
            [s * 0.105, 1.445, 0.02],
            [s * 0.112, 1.34, -0.118],
            [s * 0.122, 1.17, -0.1],
            [s * 0.13, 1.07, 0.1],
          ],
          0.016,
          14,
        ),
        colour: shade(bag, 0.8),
      })),
    ]);
  }
  neck.position.y = 1.46;
  const face = new T.Group();
  face.position.y = -1.46;
  neck.add(face);
  add(face, head(look));
  const arms: T.Group[] = [],
    elbows: T.Group[] = [],
    legs: T.Group[] = [],
    knees: T.Group[] = [];
  const sleeves =
    ["jacket", "coat", "blazer"].includes(outfit) || index % 4 === 2;
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.168 * w, 1.378, 0);
    arm.rotation.z = s * 0.13;
    trunk.add(arm);
    arms.push(arm);
    add(arm, [], [limb(0.062 * w, 0.049 * w, 0.042 * w, 0.27)]);
    const elbow = new T.Group();
    elbow.position.y = -0.275;
    arm.add(elbow);
    elbows.push(elbow);
    const fore = limb(0.041 * w, 0.039 * w, 0.027, 0.225),
      hand: Part[] = [
        { geo: ball(0, -0.285, 0, 0.018, 0.042, 0.034), colour: skin },
        {
          geo: tube(
            [
              [0, -0.262, -0.026],
              [0, -0.285, -0.044],
              [0, -0.312, -0.046],
            ],
            0.0085,
            5,
            6,
          ),
          colour: skin,
        },
      ];
    for (let k = 0; k < 4; k++)
      hand.push({
        geo: tube(
          [
            [0, -0.312, -0.025 + k * 0.016],
            [-s * 0.004, -0.34, -0.026 + k * 0.016],
            [
              -s * 0.014,
              -0.362 + Math.abs(k - 1.4) * 0.006,
              -0.024 + k * 0.015,
            ],
          ],
          0.0072,
          5,
          6,
        ),
        colour: skin,
      });
    if (sleeves) add(elbow, hand, [fore]);
    else
      add(
        elbow,
        [
          ...hand,
          { geo: fore, colour: skin },
          ...(s < 0
            ? [
                {
                  geo: new T.CylinderGeometry(
                    0.031,
                    0.031,
                    0.022,
                    12,
                  ).translate(0, -0.215, 0),
                  colour: "#1b1c1f",
                },
              ]
            : []),
        ],
        outfit === "kurta" ? [limb(0.047 * w, 0.047 * w, 0.043 * w, 0.08)] : [],
      );
    const leg = new T.Group();
    leg.position.set(s * 0.082, 0.88, 0);
    root.add(leg);
    legs.push(leg);
    const slim = outfit === "kurta" ? 0.86 : 1;
    add(leg, [
      {
        geo: limb(0.083 * slim, 0.079 * slim, 0.06 * slim, 0.43),
        colour: look.legs,
      },
    ]);
    const knee = new T.Group();
    knee.position.y = -0.43;
    leg.add(knee);
    knees.push(knee);
    add(knee, [
      {
        geo: limb(0.059 * slim, 0.06 * slim, slim < 1 ? 0.036 : 0.049, 0.36),
        colour: look.legs,
      },
      // Shoe: upper, toe box and sole
      { geo: ball(0, -0.398, -0.012, 0.042, 0.045, 0.072), colour: look.shoe },
      { geo: ball(0, -0.412, -0.085, 0.044, 0.03, 0.074), colour: look.shoe },
      {
        geo: new T.BoxGeometry(0.07, 0.02, 0.19).translate(0, -0.438, -0.045),
        colour: shade(look.shoe, 0.45),
      },
    ]);
  }
  return { root, trunk, neck, arms, elbows, legs, knees, fabric };
}

export function student(index = 0) {
  const { root, trunk, neck, arms, elbows, legs, knees, fabric } = body(index);
  let phase = index;
  function animate(dt: number, speed: number) {
    phase += dt * speed * 3.1;
    const stride = Math.min(1, speed * 0.42),
      run = Math.max(0, Math.min(1, (speed - 4.3) / 2.4));
    trunk.position.y =
      Math.abs(Math.cos(phase)) * (0.022 + run * 0.03) * stride;
    trunk.rotation.y = Math.sin(phase) * 0.07 * stride;
    trunk.rotation.x = -0.03 * stride - 0.12 * run;
    neck.rotation.y = -trunk.rotation.y;
    neck.rotation.x = -trunk.rotation.x * 0.7;
    for (let i = 0; i < 2; i++) {
      const swing = Math.sin(phase + i * Math.PI);
      legs[i].rotation.x = (0.44 + run * 0.3) * swing * stride;
      knees[i].rotation.x =
        -(
          0.08 +
          Math.max(0, Math.cos(phase + i * Math.PI)) * (0.85 + run * 0.5)
        ) * stride;
      arms[i].rotation.x = -(0.4 + run * 0.35) * swing * stride;
      elbows[i].rotation.x = 0.16 + (0.22 + run * 0.9) * stride;
    }
  }
  animate(0, 0);
  return { root, animate, coat: fabric };
}

// Posed people are baked into a single mesh, so a full classroom stays cheap.
const baked = new Map<string, T.BufferGeometry>();
let posed: T.MeshStandardMaterial | undefined;
export function figure(index: number, pose: Pose) {
  index = 1 + (index % (looks.length - 1));
  const key = index + pose;
  if (!baked.has(key)) {
    const { root, trunk, neck, arms, elbows, legs, knees, fabric } = body(
        index,
        ["sit", "type", "write"].includes(pose),
      ),
      side = index % 2;
    const bend = (i: number, shoulder: number, elbow: number, across = 0) => {
      arms[i].rotation.x = shoulder;
      arms[i].rotation.z = (i ? 1 : -1) * (0.13 - across);
      elbows[i].rotation.x = elbow;
    };
    if (pose === "sit" || pose === "type" || pose === "write") {
      // The seat is 0.46 m high. Hips rest on it with the shins upright.
      for (const g of [trunk, ...legs]) g.position.y -= 0.35;
      legs.forEach((l, i) => {
        l.rotation.x = 1.5;
        l.rotation.y = (i ? -1 : 1) * 0.07;
        knees[i].rotation.x = -1.5 + (pose === "sit" && i === side ? 0.25 : 0);
      });
      trunk.rotation.x = pose === "sit" ? 0.06 : -0.1;
      neck.rotation.x = pose === "write" ? -0.38 : pose === "type" ? -0.05 : 0;
      if (pose === "sit") [0, 1].forEach((i) => bend(i, 0.55, 0.75, 0.12));
      else [0, 1].forEach((i) => bend(i, 0.62, 0.95, 0.14));
    } else {
      legs[side].rotation.x = 0.07;
      legs[side].rotation.z = side ? 0.06 : -0.06;
      knees[side].rotation.x = -0.14;
      neck.rotation.y = side ? 0.16 : -0.16;
      bend(0, 0.04, 0.18);
      bend(1, 0.02, 0.22);
      if (pose === "talk") bend(side, 0.42, 1.45, 0.1);
      if (pose === "phone") {
        bend(1, 0.5, 1.5, 0.22);
        neck.rotation.set(-0.42, -0.06, 0);
        const phone = new T.Mesh(
          coloured(new T.BoxGeometry(0.012, 0.15, 0.075), "#15171b"),
        );
        phone.position.set(-0.022, -0.34, -0.005);
        elbows[1].add(phone);
      }
    }
    root.updateMatrixWorld(true);
    const parts: T.BufferGeometry[] = [];
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const g = (o.geometry as T.BufferGeometry).clone();
      if (o.material === fabric) coloured(g, looks[index].top);
      parts.push(g.applyMatrix4(o.matrixWorld));
      o.geometry.dispose();
    });
    baked.set(key, mergeGeometries(parts));
  }
  posed ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 });
  const mesh = new T.Mesh(baked.get(key), posed);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
