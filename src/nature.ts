import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { browser } from "./materials";

function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
type Ink = CanvasRenderingContext2D;
function leafTexture(w: number, h: number, draw: (c: Ink) => void) {
  if (!browser) return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  draw(c);
  // Bleed leaf colour under the transparent texels so mipmaps stay green.
  const image = c.getImageData(0, 0, w, h),
    d = image.data;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] < 8) {
      d[i] = 84;
      d[i + 1] = 112;
      d[i + 2] = 48;
    }
  c.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function leaf(
  c: Ink,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  tone: string,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = tone;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(length * 0.4, -width, length, 0);
  c.quadraticCurveTo(length * 0.4, width, 0, 0);
  c.fill();
  c.strokeStyle = "#e8efb438";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length * 0.9, 0);
  c.stroke();
  c.restore();
}
const green = (rand: () => number, lift = 0) => {
  const v = rand();
  return `hsl(${82 + v * 22} ${34 + rand() * 20}% ${22 + lift + rand() * 19}%)`;
};

export function nature(level: (x: number, z: number) => number = () => 0) {
  const time = { value: 0 };
  function foliage(map: T.Texture | null, sway: number, puffy: boolean) {
    const m = new T.MeshStandardMaterial({
      map,
      alphaTest: 0.42,
      side: T.DoubleSide,
      roughness: 0.78,
      envMapIntensity: 0.7,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader =
        "uniform float uTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float phase = instanceMatrix[3].x+instanceMatrix[3].z;
          #else
            float phase = 0.;
          #endif
          transformed.xz += vec2(sin(uTime*1.3+phase+position.y*1.7+position.x),cos(uTime*1.1+phase+position.z*1.3))*${sway.toFixed(3)}*clamp(position.y*.4,0.,1.);`,
        );
      shader.fragmentShader = shader.fragmentShader
        // Crown normals point outward, so cards shade as one rounded volume.
        .replace(
          "#include <normal_fragment_begin>",
          puffy
            ? "#include <normal_fragment_begin>\nnormal = normalize(vNormal);"
            : "#include <normal_fragment_begin>",
        )
        .replace(
          "#include <emissivemap_fragment>",
          "totalEmissiveRadiance += diffuseColor.rgb*vec3(.055,.07,.02);",
        );
    };
    m.customProgramCacheKey = () => "leaf" + sway + puffy;
    return m;
  }
  const r = random(9241);
  // Small pinnate leaves for neem and other lane trees.
  const spray = foliage(
    leafTexture(512, 512, (c) => {
      for (let s = 0; s < 21; s++) {
        const a = r() * Math.PI * 2,
          d = r() * 105,
          x = 256 + Math.cos(a) * d,
          y = 256 + Math.sin(a) * d;
        const len = 75 + r() * 66,
          lift = s * 0.55;
        c.strokeStyle = "#65663b";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        c.stroke();
        for (let k = 1; k <= 8; k++)
          for (const side of [-1, 1])
            leaf(
              c,
              x + (Math.cos(a) * len * k) / 8,
              y + (Math.sin(a) * len * k) / 8,
              a + side * (1.05 - k * 0.07),
              34 + r() * 12,
              8,
              green(r, lift),
            );
      }
    }),
    0.05,
    true,
  );
  // A feather palm frond, stem along +U.
  const frond = foliage(
    leafTexture(512, 192, (c) => {
      c.strokeStyle = "#a3a655";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, 96);
      c.lineTo(500, 96);
      c.stroke();
      for (let k = 0; k < 44; k++)
        for (const side of [-1, 1]) {
          const x = 56 + k * 10,
            reach = Math.sin(((k + 6) / 52) * Math.PI) * 62 + 42;
          leaf(c, x, 96, side * (1.12 - k * 0.013), reach, 6.5, green(r, 7));
        }
    }),
    0.03,
    false,
  );
  // A split broad leaf for banana and traveller's palm.
  const blade = foliage(
    leafTexture(512, 192, (c) => {
      c.fillStyle = "#567c33";
      c.beginPath();
      c.moveTo(120, 96);
      c.bezierCurveTo(190, -12, 400, 0, 508, 92);
      c.bezierCurveTo(400, 190, 190, 200, 120, 96);
      c.fill();
      for (let k = 0; k < 60; k++) {
        c.strokeStyle = k % 2 ? "#7d9f4655" : "#33541e66";
        c.lineWidth = 2;
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(130 + k * 6, 96);
          c.lineTo(160 + k * 6.2, 96 + s * 92);
          c.stroke();
        }
      }
      c.globalCompositeOperation = "destination-out";
      for (let k = 0; k < 9; k++) {
        const x = 200 + r() * 260,
          s = r() > 0.5 ? 1 : -1;
        c.beginPath();
        c.moveTo(x, 96 + s * 26);
        c.lineTo(x + 20, 96 + s * 110);
        c.lineTo(x + 31, 96 + s * 110);
        c.fill();
      }
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = "#b9bf70";
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(0, 96);
      c.lineTo(495, 94);
      c.stroke();
    }),
    0.03,
    false,
  );
  const limb = (
    a: T.Vector3,
    b: T.Vector3,
    ra: number,
    rb: number,
    sides = 7,
  ) => {
    const g = new T.CylinderGeometry(rb, ra, a.distanceTo(b), sides, 1, true);
    const turn = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    return g
      .applyQuaternion(turn)
      .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // One unit is one metre. Trees are about 7 m tall before instance scaling.
  function canopyTree(seed: number) {
    const rand = random(seed),
      wood: T.BufferGeometry[] = [],
      cards: T.BufferGeometry[] = [],
      tips: T.Vector3[] = [];
    function grow(
      from: T.Vector3,
      dir: T.Vector3,
      len: number,
      rad: number,
      n: number,
    ) {
      const to = from.clone().addScaledVector(dir, len);
      wood.push(limb(from, to, rad, rad * 0.7, n > 2 ? 9 : 5));
      if (n <= 1) tips.push(to, from.clone().lerp(to, 0.55));
      if (!n) return;
      const turn = rand() * 6.28,
        kids = n === 4 ? 4 : 3;
      for (let k = 0; k < kids; k++) {
        const a = turn + (k / kids) * 6.28 + rand() * 0.5,
          lean = 0.5 + rand() * 0.35;
        const d = dir
          .clone()
          .multiplyScalar(0.85)
          .add(new T.Vector3(Math.cos(a) * lean, 0.1, Math.sin(a) * lean))
          .normalize();
        grow(to, d, len * (0.6 + rand() * 0.14), rad * 0.62, n - 1);
      }
    }
    grow(
      new T.Vector3(),
      new T.Vector3(rand() * 0.16 - 0.08, 1, rand() * 0.16 - 0.08).normalize(),
      2.5,
      0.2,
      4,
    );
    const middle = tips
      .reduce((s, p) => s.add(p), new T.Vector3())
      .divideScalar(tips.length);
    middle.y -= 0.8;
    tips.forEach((p, i) => {
      if (i % 2 && rand() > 0.72) return;
      const g = new T.PlaneGeometry(1.5 + rand() * 0.75, 1.5 + rand() * 0.75);
      g.rotateZ(rand() * 6.28)
        .rotateX(rand() * 2.4 - 1.2)
        .rotateY(rand() * 6.28)
        .translate(
          p.x + rand() * 0.6 - 0.3,
          p.y + rand() * 0.6 - 0.2,
          p.z + rand() * 0.6 - 0.3,
        );
      const at = g.attributes.position,
        n = g.attributes.normal,
        v = new T.Vector3();
      for (let k = 0; k < at.count; k++) {
        v.fromBufferAttribute(at as T.BufferAttribute, k)
          .sub(middle)
          .normalize();
        v.y += 0.35;
        v.normalize();
        n.setXYZ(k, v.x, v.y, v.z);
      }
      cards.push(g);
    });
    return { wood: mergeGeometries(wood), leaves: mergeGeometries(cards) };
  }
  // Curved strip following an arching rib, folded slightly along its middle.
  function arch(
    length: number,
    width: number,
    rise: number,
    droop: number,
    yaw: number,
    y: number,
  ) {
    const g = new T.PlaneGeometry(1, 1, 7, 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) + 0.5,
        s = p.getY(i) * 2;
      p.setXYZ(
        i,
        Math.cos(rise) * length * t * (1 - 0.18 * t * droop),
        Math.sin(rise) * length * t -
          droop * t * t * length * 0.62 +
          Math.abs(s) * width * 0.11,
        (s * width) / 2,
      );
    }
    g.computeVertexNormals();
    return g.rotateY(yaw).translate(0, y, 0);
  }
  function areca(seed: number) {
    const rand = random(seed),
      leaves = [],
      wood = [];
    for (let k = 0; k < 15; k++) {
      const a = k * 2.4 + rand() * 0.4,
        up = 0.75 + rand() * 0.62;
      leaves.push(
        arch(
          1.25 + rand() * 0.5,
          0.52,
          up,
          0.55 + rand() * 0.5,
          a,
          0.35 + rand() * 0.45,
        ),
      );
    }
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26;
      wood.push(
        limb(
          new T.Vector3(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08),
          new T.Vector3(Math.cos(a) * 0.13, 0.85, Math.sin(a) * 0.13),
          0.028,
          0.018,
          5,
        ),
      );
    }
    return { wood: mergeGeometries(wood), leaves: mergeGeometries(leaves) };
  }
  function tallPalm(seed: number) {
    const rand = random(seed),
      leaves = [];
    for (let k = 0; k < 22; k++)
      leaves.push(
        arch(
          2.5 + rand() * 0.5,
          0.85,
          0.95 - k * 0.055,
          0.75 + rand() * 0.3,
          k * 2.4,
          6.3 - k * 0.012,
        ),
      );
    return {
      wood: mergeGeometries([
        limb(new T.Vector3(), new T.Vector3(0.1, 3.4, 0), 0.24, 0.17, 10),
        limb(
          new T.Vector3(0.1, 3.4, 0),
          new T.Vector3(0, 6.4, 0),
          0.17,
          0.12,
          10,
        ),
      ]),
      leaves: mergeGeometries(leaves),
    };
  }
  function fan(seed: number) {
    const rand = random(seed),
      leaves = [];
    for (let k = 0; k < 9; k++) {
      const s = k - 4;
      leaves.push(
        arch(
          1.9 + rand() * 0.5,
          0.52,
          1.5 - Math.abs(s) * 0.17,
          0.28 + rand() * 0.25,
          s < 0 ? Math.PI : 0.12 * s,
          0.45,
        ),
      );
    }
    return {
      wood: limb(new T.Vector3(), new T.Vector3(0, 0.7, 0), 0.11, 0.08, 8),
      leaves: mergeGeometries(leaves),
    };
  }
  const kinds = {
    treeA: { ...canopyTree(771), paint: spray },
    treeB: { ...canopyTree(3187), paint: spray },
    treeC: { ...canopyTree(55291), paint: spray },
    areca: { ...areca(412), paint: frond },
    palm: { ...tallPalm(97), paint: frond },
    banana: { ...fan(2288), paint: blade },
  };
  type Kind = keyof typeof kinds;
  const planted = new Map<string, { kind: Kind; m: T.Matrix4[] }>();
  function plant(
    kind: Kind,
    x: number,
    y: number,
    z: number,
    scale: number,
    yaw: number,
  ) {
    const key = kind + Math.floor(x / 45) + "," + Math.floor(z / 45);
    if (!planted.has(key)) planted.set(key, { kind, m: [] });
    planted
      .get(key)!
      .m.push(
        new T.Matrix4().compose(
          new T.Vector3(x, y + level(x, z), z),
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw),
          new T.Vector3(scale, scale, scale),
        ),
      );
  }
  function build(world: T.Group, bark: T.Material) {
    for (const { kind, m } of planted.values()) {
      const k = kinds[kind];
      for (const [geo, mat] of [
        [k.wood, bark],
        [k.leaves, k.paint],
      ] as const) {
        const mesh = new T.InstancedMesh(geo, mat, m.length);
        m.forEach((v, i) => mesh.setMatrixAt(i, v));
        if (geo === k.wood)
          m.forEach((_, i) =>
            mesh.setColorAt(
              i,
              new T.Color(
                kind === "areca"
                  ? "#8c9a52"
                  : kind === "palm"
                    ? "#a39a8b"
                    : "#8d7862",
              ),
            ),
          );
        mesh.castShadow = mesh.receiveShadow = true;
        world.add(mesh);
      }
    }
  }
  return { plant, build, time };
}
