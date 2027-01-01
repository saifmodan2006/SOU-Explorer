import { UniversityLogo } from "./UniversityLogo";
import { useEffect, useState, useRef } from "react";
import * as T from "three";
import {
  MapPin,
  RotateCcw,
  Camera,
  Map as MapIcon,
  Shirt,
  Footprints,
  ChevronDown,
  X,
  Eye,
  Navigation,
  ArrowUp,
  Plane,
  Info,
} from "lucide-react";
import { stops, rooms } from "./stops";
import { buildCampus } from "./campus";
import { student } from "./student";
import "./walk.css";
import { guidance } from "./guidance";
import { viewInfo, services } from "./directory";
import layout from "../data/campus-layout.json" with { type: "json" };
type Props = {
  quality: string;
  light: string;
  settings: () => void;
  start: string;
  preview: boolean;
  paused: boolean;
  visit: (name: string) => void;
  fallback: () => void;
};
const colors = ["#bb2a30", "#216b91", "#f4ae33", "#24574a", "#503a76"];
export default function Walk({
  quality,
  light,
  settings,
  start,
  preview,
  paused,
  visit,
  fallback,
}: Props) {
  const el = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLDivElement>(null),
    dot = useRef<HTMLElement>(null);
  const [filter, search] = useState("");
  const [index, setIndex] = useState(0),
    [mode, cameraMode] = useState(0),
    [destination, guide] = useState(-1),
    [info, inspect] = useState(false),
    [menu, show] = useState(false),
    [look, style] = useState(0),
    [ready, setReady] = useState(false),
    [room, enter] = useState(rooms.includes(start) ? start : "");
  const radarTrail = useRef<SVGPolylineElement>(null),
    mapTrail = useRef<SVGPolylineElement>(null),
    distance = useRef<HTMLSpanElement>(null),
    hop = useRef(() => {}),
    pin = useRef<SVGCircleElement>(null);
  const live = {
    preview,
    paused: paused || menu || info,
    mode,
    look,
    quality,
    light,
    destination,
    menu,
    info,
  };
  const state = useRef(live),
    move = useRef({ x: 0, y: 0 }),
    jump = useRef((i: number) => {}),
    position = useRef(
      Math.max(
        0,
        stops.findIndex((s) => s.name === start || s.title === start),
      ),
    );
  state.current = live;
  useEffect(() => {
    const canvas = el.current!;
    let renderer: T.WebGLRenderer;
    try {
      const context = canvas.getContext("webgl2", {
        antialias: false,
        powerPreference: "high-performance",
      });
      if (!context) throw Error();
      renderer = new T.WebGLRenderer({ canvas, context });
    } catch {
      fallback();
      return;
    }
    const gl = renderer.getContext();
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    const software =
      debug &&
      /SwiftShader|llvmpipe|software/i.test(
        gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      );
    let destroyed = false,
      lastPreview = state.current.preview;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(56, 1, 0.055, 220);
    const { world, pass, details } = buildCampus(room, () => {
      dirty = true;
    });
    const actor = student();
    const path = guidance(pass);
    scene.add(world, actor.root, path.markers);
    const students = room
      ? []
      : ["#356a82", "#cb8838", "#485447"].map((color, i) => {
          const npc = student(true);
          npc.coat.color.set(color);
          npc.root.scale.setScalar(0.89 + i * 0.035);
          npc.root.traverse((m) => (m.castShadow = false));
          scene.add(npc.root);
          return npc;
        });
    const surroundings = world.getObjectByName("Surroundings");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let time = 0,
      lastDraw = 0,
      vertical = 0,
      previousMode = 0,
      transition = 1;
    const prior = new T.Vector3(),
      orientation = new T.Quaternion();
    hop.current = () => {
      if (pos.y === 0 && !state.current.paused && state.current.mode !== 2)
        vertical = 4.7;
    };
    const foliage = world.children.filter((o) => o.userData.foliage);
    const sky = new T.Color("#96ccfa"),
      night = new T.Color("#14223e");
    const lamps: T.PointLight[] = [];
    if (!room)
      for (const z of [0, -25, -46, -65, -87]) {
        const lamp = new T.PointLight(0xffc27b, 0, 21, 1.6);
        lamp.position.set(-2, 5, z);
        lamps.push(lamp);
        scene.add(lamp);
      }
    const inside =
      !!room &&
      ![
        "Basketball & Skating",
        "Swimming Pool",
        "Tennis",
        "Pickleball",
        "Cricket",
      ].includes(room);
    scene.background = new T.Color(inside ? "#eee8dd" : "#abd9ff");
    if (!inside) {
      const dome = new T.Mesh(
        new T.SphereGeometry(185, 24, 16),
        new T.ShaderMaterial({
          side: T.BackSide,
          depthWrite: false,
          uniforms: {
            zenith: { value: scene.background },
            horizon: { value: new T.Color() },
          },
          vertexShader:
            "varying float elevation; void main(){elevation=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `uniform vec3 zenith,horizon; varying float elevation;
        void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.04,.7,elevation)),1.);
        #include <colorspace_fragment>
        }`,
        }),
      );
      dome.renderOrder = -1;
      dome.onBeforeRender = () => {
        dome.material.uniforms.horizon.value.copy(scene.fog!.color);
      };
      scene.add(dome);
    }
    scene.fog = new T.Fog(inside ? "#ede8da" : "#e8ede6", 30, 110);
    const sun = new T.DirectionalLight(0xffefdb, inside ? 1 : 2.35);
    sun.castShadow = !inside;
    sun.shadow.mapSize.setScalar(software ? 512 : 1024);
    Object.assign(sun.shadow.camera, {
      left: -28,
      right: 28,
      top: 28,
      bottom: -28,
      near: 0.1,
      far: 124,
    });
    sun.shadow.bias = -0.00045;
    sun.shadow.normalBias = 0.035;
    const ambient = new T.HemisphereLight(
      0xfffaff,
      inside ? 0xddedff : 0xffe1c3,
      inside ? 1.72 : 1.85,
    );
    scene.add(sun, sun.target, ambient);
    if (inside) {
      for (const z of [-5, 3]) {
        const light = new T.PointLight(0xfff4e0, 17, 9, 1.7);
        light.position.set(0, 3.62, z);
        scene.add(light);
      }
    }
    renderer.shadowMap.enabled = !inside;
    renderer.shadowMap.type = T.PCFShadowMap;
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.45, 20),
      new T.MeshBasicMaterial({
        color: 0x39291c,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
    actor.root.traverse((m) => (m.castShadow = false));
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    let shadowAt = Infinity;
    const keys = new Set<string>();
    let yaw = 0,
      pitch = 0.045,
      velX = 0,
      velZ = 0,
      drag = false,
      px = 0,
      py = 0,
      raf = 0,
      last = performance.now(),
      sceneIndex = position.current,
      dirty = true,
      prev = "",
      ratio = 1,
      frames = 0,
      elapsed = 0;
    const pos = actor.root.position;
    const reset = (i: number) => {
      const point = stops[i];
      pos.set(room ? 0 : point.x, 0, room ? (inside ? 3.9 : 6.5) : point.z);
      yaw = room ? 0 : point.yaw;
      pitch = !room && point.title === "Silver Oak sculpture" ? -0.18 : 0.045;
      actor.root.rotation.y = yaw;
      vertical = velX = velZ = 0;
      keys.clear();
      position.current = sceneIndex = i;
      setIndex(i);
      dirty = true;
      move.current = { x: 0, y: 0 };
    };
    jump.current = reset;
    reset(position.current);
    const resize = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!h || !w) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const q = state.current.quality;
      ratio = Math.min(
        devicePixelRatio,
        1.65,
        Math.sqrt(
          (q === "Low"
            ? 340000
            : q === "High"
              ? 2200000
              : software
                ? 400000
                : 1050000) /
            (w * h),
        ),
      );
      renderer.shadowMap.enabled = !inside && q !== "Low";
      renderer.shadowMap.needsUpdate = true;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      dirty = true;
    };
    const watch = new ResizeObserver(resize);
    watch.observe(canvas);
    resize();
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!state.current.paused && !state.current.preview) e.preventDefault();
        if (state.current.info) inspect(false);
        else if (state.current.menu) show(false);
        else if (!state.current.paused && !state.current.preview) settings();
        return;
      }
      if (
        state.current.preview ||
        state.current.paused ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey
      )
        return;
      if (
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowLeft",
          "ArrowRight",
          "ArrowDown",
          "ShiftLeft",
          "ShiftRight",
        ].includes(e.code)
      ) {
        keys.add(e.code);
        e.preventDefault();
      }
      if (e.code === "Space") e.preventDefault();
      if (e.repeat) return;
      if (e.code === "KeyV" || e.code === "KeyC")
        cameraMode((m) => (m + 1) % (room ? 2 : 3));
      if (e.code === "Space") {
        e.preventDefault();
        hop.current();
      }
      if (e.code === "KeyR") {
        cameraMode(0);
        reset(room ? position.current : 0);
      }
      if (e.code === "KeyM") {
        search("");
        show(true);
      }
      if (e.code === "KeyE") inspect(true);
    };
    const keyup = (e: KeyboardEvent) => keys.delete(e.code);
    const blur = () => {
      keys.clear();
      move.current = { x: 0, y: 0 };
      drag = false;
      velX = velZ = 0;
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    canvas.onpointerdown = (e) => {
      if (state.current.preview) return;
      canvas.setPointerCapture(e.pointerId);
      drag = true;
      px = e.clientX;
      py = e.clientY;
    };
    canvas.onpointermove = (e) => {
      if (!drag || state.current.paused) return;
      yaw -= (e.clientX - px) * 0.006;
      pitch = T.MathUtils.clamp(pitch + (e.clientY - py) * 0.004, -1.14, 1);
      px = e.clientX;
      py = e.clientY;
      dirty = true;
    };
    canvas.onlostpointercapture = () => {
      drag = false;
    };
    const lost = (e: Event) => {
      e.preventDefault();
      if (!destroyed) fallback();
    };
    canvas.addEventListener("webglcontextlost", lost);
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    const tick = (now: number) => {
      if (destroyed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.22, (now - last) / 1000);
      last = now;
      const { preview, paused, mode, look, quality, light, destination } =
        state.current;
      const first = mode === 1,
        drone = mode === 2 && !room;
      if (!paused) time += dt;
      if (previousMode !== mode) {
        previousMode = mode;
        transition = reduced ? 1 : 0;
        prior.copy(camera.position);
        orientation.copy(camera.quaternion);
      }
      if (lastPreview !== preview) {
        lastPreview = preview;
        reset(0);
      }
      const current = [
        preview,
        paused,
        mode,
        look,
        quality,
        light,
        destination,
      ].join();
      if (prev !== current) {
        if (paused || preview) blur();
        dirty = true;
        if (!prev || prev.split(",")[4] !== quality) resize();
        prev = current;
      }
      const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7 : 4.1;
      const strafe =
        held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft") + move.current.x;
      const forward =
        held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown") - move.current.y;
      const factor = speed / Math.max(1, Math.hypot(strafe, forward));
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw);
      const mix = 1 - Math.exp(-dt * 14);
      if (!preview && !paused) {
        velX += ((strafe * cos - forward * sin) * factor - velX) * mix;
        velZ += ((-forward * cos - strafe * sin) * factor - velZ) * mix;
        if (Math.hypot(velX, velZ) > 0.009) {
          const steps = Math.ceil(dt / 0.027);
          for (let j = 0; j < steps; j++) {
            const nx = pos.x + (velX * dt) / steps,
              nz = pos.z + (velZ * dt) / steps;
            if (pass(nx, pos.z)) pos.x = nx;
            if (pass(pos.x, nz)) pos.z = nz;
          }
          actor.root.rotation.y +=
            Math.atan2(
              Math.sin(Math.atan2(-velX, -velZ) - actor.root.rotation.y),
              Math.cos(Math.atan2(-velX, -velZ) - actor.root.rotation.y),
            ) * mix;
          if (!room) {
            let nearest = 0,
              best = Infinity;
            stops.forEach((s, i) => {
              let d = Math.hypot(s.x - pos.x, s.z - pos.z);
              if (d < best) {
                best = d;
                nearest = i;
              }
            });
            if (sceneIndex !== nearest) {
              position.current = sceneIndex = nearest;
              setIndex(nearest);
            }
          }
          dirty = true;
        }
      }
      if (!paused && !preview && (vertical !== 0 || pos.y > 0)) {
        pos.y = Math.max(0, pos.y + vertical * dt - 5.5 * dt * dt);
        vertical = pos.y === 0 ? 0 : vertical - 11 * dt;
        dirty = true;
      }
      if (!dirty && transition === 1) {
        if (
          paused ||
          inside ||
          (reduced && destination < 0 && light !== "Cycle")
        )
          return;
        if (
          now - lastDraw <
          (software ? 300 : preview ? 42 : quality === "Low" ? 125 : 50)
        )
          return;
      }
      lastDraw = now;
      if (surroundings)
        surroundings.visible =
          drone ||
          (preview && camera.position.y > 8) ||
          (!preview && pos.z > 0 && cos < 0);

      if (!inside) {
        const dark =
          light === "Night"
            ? 1
            : light === "Cycle"
              ? (1 - Math.cos((time * Math.PI) / 60)) / 2
              : 0;
        (scene.background as T.Color).copy(sky).lerp(night, dark);
        scene
          .fog!.color.copy(sky)
          .lerp(new T.Color("#f6efdc"), 0.66)
          .lerp(night, dark);
        sun.intensity = 2.15 - dark * 1.92;
        ambient.intensity = 1.74 - dark * 1.32;
        lamps.forEach((l) => {
          l.visible = light !== "Day" && quality !== "Low";
          l.intensity = dark * 42;
        });
      }
      if (!room) {
        const label = path.update(pos, destination, time);
        if (distance.current) {
          distance.current.textContent = label;
          for (const line of [radarTrail.current, mapTrail.current]) {
            if (line && line.getAttribute("points") !== path.mapPoints)
              line.setAttribute("points", path.mapPoints);
          }
        }
        students.forEach((npc, i) => {
          const t = (reduced ? 0 : time) * 0.11 + i * 2;
          npc.root.position.set(
            i === 1 ? -1.72 : 1.62,
            0,
            -27 - i * 23 + Math.sin(t) * 10,
          );
          npc.root.rotation.y = Math.cos(t) > 0 ? Math.PI : 0;
          npc.root.visible =
            quality !== "Low" && Math.abs(npc.root.position.z - pos.z) < 34;
          if (!paused && !reduced) npc.animate(dt, Math.abs(Math.cos(t)) * 2.6);
        });
        if (!reduced)
          foliage.forEach(
            (mesh, i) => (mesh.position.x = 0.045 * Math.sin(time * 1.3 + i)),
          );
      }
      dirty = false;
      actor.animate(dt, Math.hypot(velX, velZ));
      actor.coat.color.set(colors[look]);
      actor.root.visible = !first || preview;
      const target = new T.Vector3(pos.x, 1.55 + pos.y, pos.z);
      if (preview) {
        actor.root.position.z = camera.aspect < 1 ? 7 : 2.75;
        const portrait = camera.aspect < 1;
        camera.fov = portrait ? 60 : 51;
        const t = reduced ? 0 : (1 - Math.cos(time * 0.12)) * 0.5;
        camera.position.set(
          (portrait ? 0.85 : 1.75) + t * 3,
          (portrait ? 2.05 : 1.85) + t * t * 17,
          (portrait ? 14 : 17.7) + t * 6,
        );
        camera.lookAt(
          portrait ? 0 : -4.25 - t * 5,
          (portrait ? 3.55 : 2.94) + t * 2,
          -t * t * 27,
        );
      } else if (drone) {
        camera.fov = 54;
        actor.root.visible = true;
        const altitude = 48 + pitch * 8;
        camera.position.set(pos.x + sin * 20, altitude, pos.z + cos * 20);
        camera.lookAt(target);
        (scene.fog as T.Fog).near = 62;
      } else {
        (scene.fog as T.Fog).near = 30;
        camera.fov = first ? 72 : camera.aspect < 0.7 ? 76 : 61;
        const radius = first ? 0 : 4.35;
        const dir = new T.Vector3(
          sin * Math.cos(pitch),
          Math.sin(pitch),
          cos * Math.cos(pitch),
        );
        let length = radius;
        for (let i = 0.15; i < radius; i += 0.13) {
          if (
            !pass(pos.x + dir.x * i, pos.z + dir.z * i, 0.1) ||
            1.55 + dir.y * i < 0.32 ||
            (inside && 1.55 + dir.y * i > 3.45)
          ) {
            length = i - 0.14;
            break;
          }
        }
        camera.position.copy(target).addScaledVector(dir, length);
        if (
          !room &&
          !first &&
          length > 3 &&
          Math.abs(pos.z - layout.landmarks.sculpture[1]) < 4 &&
          pos.x < 0
        ) {
          const shoulder =
            0.76 *
            Math.max(
              0,
              1 - Math.abs(pos.z - layout.landmarks.sculpture[1]) / 4,
            );
          const x = camera.position.x + cos * shoulder,
            z = camera.position.z - sin * shoulder;
          if (pass(x, z, 0.14)) camera.position.set(x, camera.position.y, z);
        }
        camera.rotation.set(-pitch, yaw, 0, "YXZ");
        actor.root.visible = length > 0.74;
      }
      if (transition < 1) {
        transition = Math.min(1, transition + dt * 2.6);
        const blend = (1 - transition) ** 3;
        camera.position.lerp(prior, blend);
        camera.quaternion.slerp(orientation, blend);
      }
      camera.updateProjectionMatrix();
      shadow.position.set(pos.x, room && !inside ? 0.096 : 0.019, pos.z);
      if (Math.abs(pos.z - shadowAt) > 12) {
        shadowAt = pos.z;
        sun.position.set(18, 35, pos.z + 17);
        sun.target.position.set(0, 0, pos.z);
        renderer.shadowMap.needsUpdate = true;
      }
      details.forEach((m) => {
        if (!m.boundingSphere) m.computeBoundingSphere();
        m.visible = m.boundingSphere!.center.distanceTo(camera.position) < 46;
      });
      renderer.render(scene, camera);
      canvas.dataset.camera = ["Third person", "First person", "Aerial"][mode];
      canvas.dataset.height = pos.y.toFixed(2);
      if (pin.current) {
        pin.current.setAttribute("cx", String(pos.x));
        pin.current.setAttribute("cy", String(pos.z));
      }
      if (dot.current) {
        dot.current.style.left = 50 + (pos.x * 100) / 76 + "%";
        dot.current.style.top = ((pos.z + 104) * 100) / 120 + "%";
        dot.current.style.transform =
          "translate(-50%,-50%) rotate(" + -yaw + "rad)";
      }
      canvas.dataset.location = room || stops[sceneIndex].title;
      canvas.dataset.position = pos.x.toFixed(2) + "," + pos.z.toFixed(2);
      if (dt > 0) {
        elapsed += dt;
        frames++;
        if (frames === 12) {
          if (quality === "Auto" && elapsed > 0.8 && ratio > 0.6) {
            ratio *= 0.8;
            renderer.setPixelRatio(ratio);
            dirty = true;
          }
          frames = 0;
          elapsed = 0;
        }
      }
    };
    tick(performance.now());
    setReady(true);
    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.onpointerdown = null;
      canvas.onpointermove = null;
      canvas.onlostpointercapture = null;
      sun.shadow.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      renderer.dispose();
    };
  }, [room]);
  function travel(i: number) {
    guide(-1);
    cameraMode(0);
    position.current = i;
    setIndex(i);
    if (room) enter("");
    else jump.current(i);
    show(false);
  }
  function thumb(e: React.PointerEvent<HTMLDivElement>) {
    const t = e.currentTarget;
    if (!t.hasPointerCapture(e.pointerId)) return;
    const b = t.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2;
    const d = Math.max(36, Math.hypot(x, y));
    move.current = { x: x / d, y: y / d };
    stick.current!.style.transform =
      "translate(" + (x / d) * 36 + "px," + (y / d) * 36 + "px)";
  }
  const stop = stops[index];
  const match = (name: string) =>
    name.toLowerCase().includes(filter.trim().toLowerCase());
  function plan(large = false) {
    return (
      <svg
        className={large ? "routeMap" : ""}
        viewBox="-38 -104 76 120"
        width="110"
        height="174"
        aria-label="Campus plan"
      >
        <path
          d="M0 10V-96 M-12 -25H12 M-12 -46H14 M0 -63H13 M-12 -81H0"
          fill="none"
          stroke="white"
          strokeWidth={5}
        />
        {layout.buildings.map((b) => (
          <g key={b.id} transform={"translate(" + b.position.join(" ") + ")"}>
            <rect
              transform={"rotate(" + -b.rotation + ")"}
              x={-b.dimensions[0] / 2}
              y={-b.dimensions[1]}
              width={b.dimensions[0]}
              height={b.dimensions[1]}
              rx="1"
              fill={b.label ? "#717f69" : "#bbc2ae"}
            />
            {b.label && (
              <text
                textAnchor="middle"
                fontSize="5"
                fill="white"
                x={-6 * Math.sin((b.rotation * Math.PI) / 180)}
                y={2 - 6 * Math.cos((b.rotation * Math.PI) / 180)}
              >
                {b.id === "Canteen" ? "Café" : b.id}
              </text>
            )}
          </g>
        ))}
        <path d="M-5 0H5" stroke="#8c243a" strokeWidth="2" />
        <text
          x="0"
          y="14"
          textAnchor="middle"
          fontSize="4"
          fontWeight="700"
          fill="#632631"
        >
          GATE
        </text>
        <g transform="translate(29 -94)" fill="#40533e">
          <path d="M0 -6L-2.5 1L0 -1L2.5 1Z" />
          <text y="6" fontSize="4.5" fontWeight="700" textAnchor="middle">
            N
          </text>
        </g>
        <polyline
          ref={large ? mapTrail : radarTrail}
          key={destination}
          className="trail"
          fill="none"
          stroke="#008879"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
        {stops.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.z}
            r={destination === i ? 2.6 : large ? 1.45 : 0}
            fill="#008879"
            onClick={() => {
              if (!large) return;
              guide(i);
              show(false);
            }}
          >
            <title>{s.title}</title>
          </circle>
        ))}
        {large && (
          <circle
            ref={pin}
            cx={stop.x}
            cy={stop.z}
            r="1.9"
            fill="#ab2639"
            stroke="#fff"
            strokeWidth=".5"
            pointerEvents="none"
          />
        )}
      </svg>
    );
  }
  return (
    <div className={"walk " + (preview ? "preview" : "")}>
      <canvas
        ref={el}
        tabIndex={preview ? -1 : 0}
        aria-label="Silver Oak 3D campus walk"
      />
      {!ready && (
        <div className="load">
          Building campus… <progress aria-label="Loading 3D campus" />
        </div>
      )}
      {!preview && (
        <>
          <div className="spot">
            <button
              onClick={() => {
                search("");
                show(true);
              }}
            >
              <MapPin size={18} />
              {room || stop.title}
              <ChevronDown size={17} />
            </button>
            <small>
              {["Third person", "First person", "Aerial"][mode]} · Approximate
            </small>
          </div>
          {!room && (
            <button
              className="radar"
              title="Model layout · Open locations"
              aria-label="Open model layout"
              onClick={() => {
                search("");
                show(true);
              }}
            >
              {plan()}
              <b ref={dot} />
            </button>
          )}
          <div className="walkTools">
            <button
              title="Change camera (C)"
              aria-label="Change camera"
              onClick={() => cameraMode((m) => (m + 1) % (room ? 2 : 3))}
            >
              {mode === 0 ? (
                <Eye />
              ) : mode === 1 && !room ? (
                <Plane />
              ) : (
                <Footprints />
              )}
            </button>
            <button
              title="Change outfit"
              aria-label="Change outfit"
              onClick={() => style((i) => (i + 1) % colors.length)}
            >
              <Shirt />
            </button>
            <button
              title="Reset (R)"
              aria-label="Reset position"
              onClick={() => {
                cameraMode(0);
                jump.current(room ? index : 0);
              }}
            >
              <RotateCcw />
            </button>
          </div>
          {!room && destination >= 0 && (
            <button className="guiding" onClick={() => guide(-1)}>
              <Navigation size={16} />
              {stops[destination].title}
              <span ref={distance} />
              <X size={16} />
            </button>
          )}
          <div className="walkBar">
            <button
              title="Location information (E)"
              aria-label="Location information"
              onClick={() => inspect(true)}
            >
              <Info size={18} />
            </button>
            <button
              onClick={() => {
                search("");
                show(true);
              }}
            >
              <MapIcon size={18} />
              Locations
            </button>
            <button onClick={() => visit(room || stop.name)}>
              <Camera size={18} />
              Official view
            </button>
            {room && <button onClick={() => travel(index)}>Outside</button>}
          </div>
          {mode !== 2 && (
            <button
              className="hop"
              aria-label="Jump"
              onClick={() => hop.current()}
            >
              <ArrowUp />
            </button>
          )}
          <div className="help">
            WASD move · Drag to look · Shift run · Space jump · C camera · M map
            · E info · Esc pause
          </div>
          <div
            className="stick"
            aria-label="Movement joystick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              thumb(e);
            }}
            onPointerMove={thumb}
            onLostPointerCapture={() => {
              move.current = { x: 0, y: 0 };
              stick.current!.style.transform = "";
            }}
          >
            <i ref={stick} />
          </div>
          {info && (
            <div className="destinations">
              <div>
                <button
                  autoFocus
                  aria-label="Close information"
                  onClick={() => inspect(false)}
                >
                  <X />
                </button>
                <UniversityLogo />
                <h2>{room || stop.title}</h2>
                <p>
                  {!room && index === 10
                    ? "The white ornamental oak and its black stone planter are modelled from photographs taken in June 2026."
                    : viewInfo(room || stop.name)}
                </p>
                {!room &&
                  services
                    .filter((v) =>
                      stop.title === "Block D"
                        ? v.info.includes("Block D")
                        : stop.title === "Block E" && /E[AB]/.test(v.info),
                    )
                    .map((v) => (
                      <a
                        key={v.name}
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {v.name} ↗
                      </a>
                    ))}
                <button onClick={() => visit(room || stop.name)}>
                  Open official view <Camera size={16} />
                </button>
              </div>
            </div>
          )}
          {menu && (
            <div className={"destinations " + (room ? "" : "mapDialog")}>
              <div>
                <button
                  autoFocus
                  aria-label="Close locations"
                  onClick={() => show(false)}
                >
                  <X />
                </button>
                <UniversityLogo />
                <h2>Campus map</h2>
                <p>
                  {room
                    ? "Choose another room or return to the grounds."
                    : "Choose a stop to jump there, or select Route to follow the teal trail."}
                </p>
                {!room && <div className="planPanel">{plan(true)}</div>}
                <div className="placeList">
                  <input
                    placeholder="Find a block or room"
                    aria-label="Search 3D locations"
                    value={filter}
                    onChange={(e) => search(e.target.value)}
                  />
                  {!stops.some((s) => match(s.title + " " + s.name)) &&
                    !rooms.some(match) && (
                      <p>
                        No matches in 3D. Check the campus directory for
                        official views.
                      </p>
                    )}
                  {stops.some((s) => match(s.title + " " + s.name)) && (
                    <h3>Campus grounds</h3>
                  )}
                  {stops.map(
                    (s, i) =>
                      match(s.title + " " + s.name) && (
                        <div className="routeRow" key={s.title}>
                          <button onClick={() => travel(i)}>
                            <MapPin size={16} />
                            {s.title}
                          </button>
                          {!room && (
                            <button
                              aria-label={"Guide to " + s.title}
                              onClick={() => {
                                guide(i);
                                show(false);
                              }}
                            >
                              <Navigation size={14} /> Route
                            </button>
                          )}
                        </div>
                      ),
                  )}
                  {rooms.some(match) && <h3>Spaces to explore</h3>}
                  {rooms
                    .filter(match)
                    .sort()
                    .map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          if (r === room) jump.current(index);
                          cameraMode(0);
                          guide(-1);
                          enter(r);
                          show(false);
                        }}
                      >
                        <Footprints size={16} />
                        {r}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
