import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// The sky photo is turned so its sun matches this direction: a clear morning in the east.
export const sunDirection = new T.Vector3(0.63, 0.757, -0.17).normalize();
const turn = 0.589 - Math.atan2(sunDirection.z, sunDirection.x);

export function outdoorSky(scene: T.Scene, redraw: () => void) {
  new T.TextureLoader().load("./textures/sky.webp", (map) => {
    map.mapping = T.EquirectangularReflectionMapping;
    map.colorSpace = T.SRGBColorSpace;
    scene.background = map;
    redraw();
  });
  new HDRLoader().load("./textures/sky.hdr", (map) => {
    map.mapping = T.EquirectangularReflectionMapping;
    scene.environment = map;
    redraw();
  });
  scene.backgroundRotation.y = scene.environmentRotation.y = turn;
}
export function indoorLight(scene: T.Scene, renderer: T.WebGLRenderer) {
  const generator = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = generator.fromScene(room, 0.04).texture;
  room.dispose();
  generator.dispose();
}
export function grade(renderer: T.WebGLRenderer) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.76;
}

// PCs without a working graphics driver draw on the CPU, so they get a lighter setup.
let cpu: boolean | undefined;
export function softwareGL() {
  if (cpu === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2"),
      info = gl?.getExtension("WEBGL_debug_renderer_info");
    cpu =
      !!info &&
      /SwiftShader|llvmpipe|software/i.test(
        gl!.getParameter(info.UNMASKED_RENDERER_WEBGL),
      );
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return cpu;
}
