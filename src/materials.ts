import * as T from "three";

// The geometry tests build the campus in Node, where images are unavailable.
export const browser = typeof window !== "undefined";

// Metres covered by one tile, mean linear colour of the photo, roughness, metalness
// and normal strength. Dividing by the mean leaves the instance colour in charge.
const photos = {
  plaster: [3.2, [0.4078, 0.3647, 0.349], 0.93, 0, 0.8],
  brick: [1.5, [0.1451, 0.0863, 0.0706], 0.9, 0, 1],
  concrete: [3, [0.2667, 0.2353, 0.1608], 0.88, 0, 1],
  granite: [1.6, [0.0745, 0.0784, 0.0784], 0.34, 0, 0.5],
  marble: [2.4, [0.4431, 0.3373, 0.1922], 0.24, 0, 0.3],
  wood: [1.3, [0.0471, 0.0118, 0.0039], 0.52, 0, 0.6],
  bark: [1, [0.1098, 0.0902, 0.0471], 0.96, 0, 1.4],
  corrugated: [1.6, [0.098, 0.098, 0.0824], 0.5, 0.35, 1],
  asphalt: [3.5, [0.2353, 0.2196, 0.2078], 0.95, 0, 0.8],
  dirt: [4, [0.4706, 0.2588, 0.1255], 1, 0, 1],
} as const;
const plain = {
  paint: { roughness: 0.62 },
  plastic: { roughness: 0.4 },
  metal: { roughness: 0.34, metalness: 0.85 },
  dark: { roughness: 0.55, metalness: 0.3 },
  glass: { roughness: 0.06, metalness: 0.1, envMapIntensity: 1.5 },
  carpaint: { roughness: 0.22, metalness: 0.25, envMapIntensity: 1.3 },
  cloth: { roughness: 0.95 },
  gloss: { roughness: 0.16, envMapIntensity: 0.7 },
};
export type Surface = keyof typeof photos | keyof typeof plain | "glow" | "lit";

const noise = `
float hash21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
`;

export function surfaces(redraw?: () => void, outdoors = true) {
  const loader = browser ? new T.TextureLoader() : undefined;
  const textures = new Map<string, T.Texture>();
  const made = new Map<string, T.Material>();
  // Window light strength, raised at night.
  const night = { value: 0 };
  function texture(file: string, colour = false) {
    if (!loader) return null;
    if (!textures.has(file)) {
      const map = loader.load("./textures/" + file + ".webp", () => redraw?.());
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 8;
      if (colour) map.colorSpace = T.SRGBColorSpace;
      textures.set(file, map);
    }
    return textures.get(file)!;
  }
  function get(name: Surface): T.Material {
    if (made.has(name)) return made.get(name)!;
    let material: T.Material;
    if (name === "glow") material = new T.MeshBasicMaterial();
    else if (name === "lit") {
      // Windows with the lights on. They read as plain glass by day.
      const lit = new T.MeshStandardMaterial({
        roughness: 0.08,
        envMapIntensity: 1.3,
      });
      lit.onBeforeCompile = (shader) => {
        shader.uniforms.uNight = night;
        shader.fragmentShader =
          "uniform float uNight;\n" +
          shader.fragmentShader.replace(
            "#include <emissivemap_fragment>",
            "totalEmissiveRadiance += vec3(1.,.72,.4) * uNight * 1.5;",
          );
      };
      material = lit;
    } else if (name in plain)
      material = new T.MeshStandardMaterial(plain[name as keyof typeof plain]);
    else {
      const [scale, mean, roughness, metalness, bump] =
        photos[name as keyof typeof photos];
      const standard = new T.MeshStandardMaterial({
        map: texture(name, true),
        normalMap: texture(name + "_n"),
        normalScale: new T.Vector2(bump, bump),
        roughness,
        metalness,
      });
      standard.onBeforeCompile = (shader) => {
        // Box mapping in metres so stretched instances keep a constant texel density.
        shader.vertexShader =
          "varying vec3 vSite;\n" +
          shader.vertexShader.replace(
            "#include <uv_vertex>",
            `#include <uv_vertex>
            #ifdef USE_INSTANCING
              vec3 span = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
              vSite = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
              vec3 seat = instanceMatrix[3].xyz;
            #else
              vec3 span = vec3(1.);
              vSite = (modelMatrix*vec4(position,1.)).xyz;
              vec3 seat = vec3(0.);
            #endif
            vec3 boxed = position*span, side = abs(normal);
            float slide = fract(seat.x*.37+seat.z*.53);
            vec2 metres = side.y>.7 ? boxed.xz+seat.xz : vec2((side.x>side.z?boxed.z:boxed.x)+slide*7.,${outdoors ? "vSite.y" : "boxed.y+seat.y"});
            #ifdef USE_MAP
              vMapUv = metres/${scale.toFixed(2)};
            #endif
            #ifdef USE_NORMALMAP
              vNormalMapUv = metres/${scale.toFixed(2)};
            #endif`,
          );
        const weather =
          name === "plaster" && outdoors
            ? `float streak = vnoise(vec2((vSite.x+vSite.z)*1.7,vSite.y*.16));
               float stain = vnoise(vSite.xz*.31+vSite.y*.23);
               diffuseColor.rgb *= mix(.84,1.05,streak)*mix(.9,1.04,stain)*mix(.8,1.,smoothstep(0.,1.1,vSite.y+stain*.4));`
            : ["asphalt", "dirt", "concrete"].includes(name) && outdoors
              ? "diffuseColor.rgb *= mix(.78,1.14,vnoise(vSite.xz*.23))*mix(.9,1.07,vnoise(vSite.xz*1.4));"
              : "";
        shader.fragmentShader =
          "varying vec3 vSite;\n" +
          noise +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#ifdef USE_MAP
              diffuseColor.rgb *= mix(vec3(1.),clamp(texture2D(map,vMapUv).rgb/vec3(${mean.map((v) => v.toFixed(4)).join()}),vec3(0.),vec3(2.4)),${name === "wood" ? "vec3(dot(vec3(.3),vec3(1.)))*.28" : "vec3(1.)"});
            #endif
            ${weather}`,
          );
      };
      standard.customProgramCacheKey = () => name + outdoors;
      material = standard;
    }
    made.set(name, material);
    return material;
  }
  return { get, night };
}

// Interlocking wavy-edged pavers with charcoal accents, as seen across the campus.
export function pavers() {
  if (!browser) return new T.MeshStandardMaterial();
  const size = 1024,
    n = 12,
    cell = size / n;
  let seed = 7719;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function sheet(
    base: string,
    fill: (dark: boolean) => string,
    line: string,
    width: number,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const c = canvas.getContext("2d")!;
    c.fillStyle = base;
    c.fillRect(0, 0, size, size);
    for (let r = -1; r <= n; r++)
      for (let i = -1; i <= n; i++) {
        const wrapR = (r + n) % n,
          wrapI = (i + n) % n;
        const dark = wrapR % 2 === 0 && wrapI % 2 === 0;
        const x = i * cell,
          y = r * cell,
          k = cell * 0.13 * ((wrapR + wrapI) % 2 ? 1 : -1);
        c.beginPath();
        c.moveTo(x, y);
        // Shared edges bend the same way for both neighbours.
        c.bezierCurveTo(
          x + cell * 0.3,
          y + k,
          x + cell * 0.7,
          y + k,
          x + cell,
          y,
        );
        c.bezierCurveTo(
          x + cell + k,
          y + cell * 0.3,
          x + cell + k,
          y + cell * 0.7,
          x + cell,
          y + cell,
        );
        c.bezierCurveTo(
          x + cell * 0.7,
          y + cell - k,
          x + cell * 0.3,
          y + cell - k,
          x,
          y + cell,
        );
        c.bezierCurveTo(x - k, y + cell * 0.7, x - k, y + cell * 0.3, x, y);
        c.fillStyle = fill(dark);
        c.fill();
        c.strokeStyle = line;
        c.lineWidth = width;
        c.stroke();
      }
    return { canvas, c };
  }
  const colour = sheet(
    "#8d8375",
    (dark) => {
      const v = rand() * 24;
      return dark
        ? `rgb(${58 + v},${59 + v},${64 + v})`
        : `rgb(${140 + v},${129 + v},${111 + v * 0.8})`;
    },
    "#5c554b",
    4,
  );
  const grain = colour.c.getImageData(0, 0, size, size);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 26;
    for (let j = 0; j < 3; j++) grain.data[i + j] += v;
  }
  colour.c.putImageData(grain, 0, 0);
  const height = sheet("#000", () => "#ddd", "#333", 9).c.getImageData(
    0,
    0,
    size,
    size,
  ).data;
  const bump = document.createElement("canvas");
  bump.width = bump.height = size;
  const b = bump.getContext("2d")!,
    out = b.createImageData(size, size);
  const at = (x: number, y: number) =>
    height[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x - 2, y) - at(x + 2, y)) * 0.9,
        dy = (at(x, y + 2) - at(x, y - 2)) * 0.9,
        l = Math.hypot(dx, dy, 1),
        i = (y * size + x) * 4;
      out.data[i] = (dx / l + 1) * 127.5;
      out.data[i + 1] = (dy / l + 1) * 127.5;
      out.data[i + 2] = (1 / l + 1) * 127.5;
      out.data[i + 3] = 255;
    }
  b.putImageData(out, 0, 0);
  const map = new T.CanvasTexture(colour.canvas),
    normalMap = new T.CanvasTexture(bump);
  for (const t of [map, normalMap]) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.setScalar(1 / 2.5);
    t.anisotropy = 12;
  }
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughness: 0.9,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 vSite;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvSite=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 vSite;\n" +
      noise +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float worn=vnoise(vSite.xz*.17), dust=vnoise(vSite.xz*.9+9.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.35,.26),.28*worn*dust)*mix(.8,1.1,worn);`,
      );
  };
  return material;
}
