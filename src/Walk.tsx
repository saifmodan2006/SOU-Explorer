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
import { stops, rooms, blockAt } from "./stops";
import { buildCampus } from "./campus";
import { student } from "./student";
import "./walk.css";
import { guidance } from "./guidance";
import { viewInfo, services, university, spacesIn } from "./directory";
import {
  outdoorSky,
  indoorLight,
  grade,
  softwareGL,
  sunDirection,
} from "./sky";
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
const colors = ["#7f2a33", "#216b91", "#f4ae33", "#24574a", "#503a76"];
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
    [mode, cameraMode] = useState(1),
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
    const software = softwareGL();
    try {
      const context = canvas.getContext("webgl2", {
        antialias: !software,
        powerPreference: "high-performance",
      });
      if (!context) throw Error();
      renderer = new T.WebGLRenderer({ canvas, context });
    } catch {
      fallback();
      return;
    }
    grade(renderer);
    let destroyed = false,
      lastPreview = state.current.preview;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(56, 1, 0.08, 900);
    const {
      world,
      pass,
      blocked,
      details,
      night,
      time: wind,
    } = buildCampus(room, () => {
      dirty = true;
    });
    const actor = student();
    const path = guidance(pass);
    scene.add(world, actor.root, path.markers);
    // Students stroll along the mapped paths.
    const shirts = [
      "#356a82",
      "#c9a35a",
      "#485447",
      "#a8b6c4",
      "#23304e",
      "#8d3b46",
      "#dfdcd2",
      "#5b7f5a",
      "#23304e",
      "#b5707c",
    ];
    const students = room
      ? []
      : shirts.slice(0, software ? 4 : 10).map((color, i) => {
          const npc = student(i + 1);
          npc.coat.color.set(color);
          npc.root.scale.setScalar(0.93 + (i % 4) * 0.025);
          scene.add(npc.root);
          const [a, b] = layout.edges[(i * 2 + 1) % layout.edges.length].map(
            (n) => layout.nodes[n as keyof typeof layout.nodes],
          );
          return { ...npc, a, b, shift: ((i % 3) - 1) * 1.1 };
        });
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
    const lamps: T.PointLight[] = [];
    if (!room)
      for (const [x, y, z] of [
        [2, 5, 100],
        [20, 5, 66],
        [-9, 14, 14],
        [2.5, 5, -42],
        [12, 14, -66],
        [26, 5, -86],
      ]) {
        const lamp = new T.PointLight(0xffc98a, 0, 46, 1.5);
        lamp.position.set(x, y, z);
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
    scene.background = new T.Color(inside ? "#e9e6df" : "#a9cbe6");
    if (inside) indoorLight(scene, renderer);
    else
      outdoorSky(scene, () => {
        dirty = true;
      });
    const haze = new T.Color("#c3d3df"),
      dusk = new T.Color("#0b1120");
    scene.fog = new T.Fog(inside ? "#e9e6df" : "#c3d3df", 70, 620);
    const sun = new T.DirectionalLight(0xfff0d8, inside ? 1.1 : 3.4);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(software ? 1024 : 2048);
    Object.assign(sun.shadow.camera, {
      left: -48,
      right: 48,
      top: 48,
      bottom: -48,
      near: 1,
      far: 230,
    });
    if (inside) {
      // The light sits just under the ceiling, so only furniture casts shadows.
      Object.assign(sun.shadow.camera, {
        left: -9,
        right: 9,
        top: 11,
        bottom: -11,
        near: 0.02,
        far: 9,
      });
      sun.position.set(0.5, 3.35, 0.6);
    }
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.05;
    sun.shadow.radius = inside ? 5 : 2;
    // Sunlit paving throws warm light back into shaded walls.
    const bounce = new T.HemisphereLight(0xe3ebf5, 0xd8bd94, inside ? 0 : 0.95);
    scene.add(sun, sun.target, bounce);
    if (inside) {
      scene.environmentIntensity = 0.55;
      scene.add(new T.HemisphereLight(0xffffff, 0xd8d2c8, 0.9));
      for (const z of [-5, 3]) {
        const light = new T.PointLight(0xfff6e8, 16, 11, 1.5);
        light.position.set(0, 3.5, z);
        scene.add(light);
      }
    }
    renderer.shadowMap.enabled = true;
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
    students.forEach((n) => n.root.traverse((m) => (m.castShadow = false)));
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    const shadowAt = new T.Vector2(Infinity, Infinity);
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
                ? 240000
                : 1800000) /
            (w * h),
        ),
      );
      renderer.shadowMap.enabled = q !== "Low" && (!software || q === "High");
      renderer.shadowMap.needsUpdate = true;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      const detail = software ? 1024 : q === "High" ? 4096 : 2048;
      if (sun.shadow.mapSize.x !== detail) {
        sun.shadow.mapSize.setScalar(detail);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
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
        cameraMode(1);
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
          (software ? 1500 : preview ? 42 : quality === "Low" ? 125 : 50)
        )
          return;
      }
      lastDraw = now;
      if (!inside) {
        const dark =
          light === "Night"
            ? 1
            : light === "Cycle"
              ? (1 - Math.cos((time * Math.PI) / 60)) / 2
              : 0;
        scene.backgroundIntensity = 1 - dark * 0.95;
        scene.environmentIntensity = 0.95 - dark * 0.87;
        bounce.intensity = 0.95 - dark * 0.88;
        scene.fog!.color.copy(haze).lerp(dusk, dark);
        sun.intensity = 3.4 * (1 - dark) + 0.12 * dark;
        night.value = dark;
        wind.value = reduced || software ? 0 : time;
        lamps.forEach((l) => {
          l.visible = light !== "Day" && quality !== "Low";
          l.intensity = dark * 130;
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
          const span = Math.hypot(npc.b[0] - npc.a[0], npc.b[1] - npc.a[1]),
            lap = ((reduced ? 0 : time) * 1.15 + i * 9) % (span * 2),
            back = lap > span,
            t = (back ? span * 2 - lap : lap) / span,
            ux = (npc.b[0] - npc.a[0]) / span,
            uz = (npc.b[1] - npc.a[1]) / span;
          npc.root.position.set(
            npc.a[0] + ux * span * t - uz * npc.shift,
            0,
            npc.a[1] + uz * span * t + ux * npc.shift,
          );
          npc.root.rotation.y = back
            ? Math.atan2(ux, uz)
            : Math.atan2(-ux, -uz);
          npc.root.visible =
            quality !== "Low" &&
            npc.root.position.distanceTo(camera.position) < 70 &&
            !blocked(npc.root.position.x, npc.root.position.z, 0.2);
          if (!paused && !reduced) npc.animate(dt, 1.3);
        });
      }
      dirty = false;
      actor.animate(dt, Math.hypot(velX, velZ));
      actor.coat.color.set(colors[look]);
      actor.root.visible = !first || preview;
      const target = new T.Vector3(pos.x, 1.55 + pos.y, pos.z);
      if (preview) {
        // Slow drift across the plaza toward Block E and the sculpture.
        actor.root.visible = false;
        const portrait = camera.aspect < 1;
        camera.fov = portrait ? 66 : 54;
        const t = reduced ? 0 : (1 - Math.cos(time * 0.07)) * 0.5;
        camera.position.set(9.5 - t * 7, 1.9 + t * 3.2, 2 - t * 7);
        camera.lookAt(portrait ? 2 : 13 - t * 3, 8.6, 34);
      } else if (drone) {
        camera.fov = 54;
        actor.root.visible = true;
        const altitude = 62 + pitch * 10;
        camera.position.set(pos.x + sin * 42, altitude, pos.z + cos * 42);
        camera.lookAt(target);
      } else {
        camera.fov = first ? 66 : camera.aspect < 0.7 ? 76 : 61;
        const radius = first ? 0 : 4.35;
        const dir = new T.Vector3(
          sin * Math.cos(pitch),
          Math.sin(pitch),
          cos * Math.cos(pitch),
        );
        let length = radius;
        for (let i = 0.15; i < radius; i += 0.13) {
          if (
            (room
              ? !pass(pos.x + dir.x * i, pos.z + dir.z * i, 0.1)
              : blocked(pos.x + dir.x * i, pos.z + dir.z * i, 0.1)) ||
            1.55 + dir.y * i < 0.32 ||
            (inside && 1.55 + dir.y * i > 3.45)
          ) {
            length = i - 0.14;
            break;
          }
        }
        camera.position.copy(target).addScaledVector(dir, length);
        camera.rotation.set(-pitch, yaw, 0, "YXZ");
        actor.root.visible = !first && length > 0.74;
      }
      if (transition < 1) {
        transition = Math.min(1, transition + dt * 2.6);
        const blend = (1 - transition) ** 3;
        camera.position.lerp(prior, blend);
        camera.quaternion.slerp(orientation, blend);
      }
      camera.updateProjectionMatrix();
      shadow.position.set(pos.x, room && !inside ? 0.096 : 0.019, pos.z);
      shadow.visible = actor.root.visible;
      const fx = preview ? 4 : pos.x,
        fz = preview ? 16 : pos.z;
      if (!inside && Math.hypot(fx - shadowAt.x, fz - shadowAt.y) > 9) {
        shadowAt.set(fx, fz);
        sun.target.position.set(fx, 0, fz);
        sun.position
          .copy(sunDirection)
          .multiplyScalar(110)
          .add(sun.target.position);
        renderer.shadowMap.needsUpdate = true;
      }
      details.forEach((m) => {
        if (!m.boundingSphere) m.computeBoundingSphere();
        m.visible = m.boundingSphere!.center.distanceTo(camera.position) < 75;
      });
      renderer.render(scene, camera);
      canvas.dataset.camera = ["Third person", "First person", "Aerial"][mode];
      canvas.dataset.height = pos.y.toFixed(2);
      if (pin.current) {
        pin.current.setAttribute("cx", String(pos.x));
        pin.current.setAttribute("cy", String(pos.z));
      }
      if (dot.current) {
        dot.current.style.left = ((pos.x + 74) * 100) / 168 + "%";
        dot.current.style.top = ((pos.z + 114) * 100) / 266 + "%";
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
          for (const m of [o.material].flat()) {
            m.map?.dispose();
            m.normalMap?.dispose();
            m.dispose();
          }
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      scene.environment?.dispose();
      if (scene.background instanceof T.Texture) scene.background.dispose();
      renderer.dispose();
    };
  }, [room]);
  useEffect(() => {
    if (!preview)
      history.replaceState(
        null,
        "",
        "#walk=" + encodeURIComponent(room || stops[index].title),
      );
  }, [room, index, preview]);
  useEffect(() => () => history.replaceState(null, "", location.pathname), []);
  function travel(i: number) {
    guide(-1);
    cameraMode((m) => (m === 2 ? 1 : m));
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
  const stop = stops[index],
    block = blockAt[stop.title];
  function step(name: string) {
    inspect(false);
    guide(-1);
    cameraMode(1);
    enter(name);
  }
  const match = (name: string) =>
    name.toLowerCase().includes(filter.trim().toLowerCase());
  function plan(large = false) {
    return (
      <svg
        className={large ? "routeMap" : ""}
        viewBox="-74 -114 168 266"
        width="110"
        height="174"
        aria-label="Campus plan"
      >
        {layout.walkable.map((ring, i) => (
          <polygon key={i} points={ring.join(" ")} fill="#fff" />
        ))}
        {layout.buildings.map((b) => (
          <g key={b.id} transform={"translate(" + b.position.join(" ") + ")"}>
            <rect
              transform={"rotate(" + -b.rotation + ")"}
              x={-b.dimensions[0] / 2}
              y={-b.dimensions[1]}
              width={b.dimensions[0]}
              height={b.dimensions[1]}
              rx="1"
              fill={b.label ? "#717f69" : "#a9b29c"}
            />
            {(b.label || b.id === "Hostel") && (
              <text
                textAnchor="middle"
                fontSize={b.label ? 11 : 7}
                fontWeight="700"
                fill="white"
                x={
                  (-b.dimensions[1] / 2) *
                  Math.sin((b.rotation * Math.PI) / 180)
                }
                y={
                  3 -
                  (b.dimensions[1] / 2) * Math.cos((b.rotation * Math.PI) / 180)
                }
              >
                {b.id}
              </text>
            )}
          </g>
        ))}
        <rect x="3" y="-92" width="44" height="15" rx="2" fill="#c9a566" />
        <text
          x="25"
          y="-82"
          textAnchor="middle"
          fontSize="7"
          fontWeight="700"
          fill="#4b3512"
        >
          FOOD COURT
        </text>
        <rect x="14.2" y="-2" width="11.6" height="16" rx="2" fill="#8fa9b8" />
        <path d="M-2 102L6 106" stroke="#8c243a" strokeWidth="3" />
        <text
          x="24"
          y="110"
          textAnchor="middle"
          fontSize="8"
          fontWeight="700"
          fill="#632631"
        >
          GATE
        </text>
        <g transform="translate(82 -96) scale(2)" fill="#40533e">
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
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
        {stops.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.z}
            r={destination === i ? 4.4 : large ? 2.8 : 0}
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
            r="3.4"
            fill="#ab2639"
            stroke="#fff"
            strokeWidth="1"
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
                cameraMode(1);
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
              {!room && block && <span>Block {block} floors</span>}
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
                    : viewInfo(room || stop.name, stop.title)}
                </p>
                {!room && block && (
                  <div className="floors">
                    {(
                      university.blocks[block].floors as [string, string[]][]
                    ).map(([floor, items]) => (
                      <section key={floor}>
                        <b>{floor === "Ground" ? "G" : floor}</b>
                        <div>
                          <span>{items.join(" · ")}</span>
                          {spacesIn(block, floor).map((r) => (
                            <button key={r} onClick={() => step(r)}>
                              <Footprints size={14} /> {r}
                            </button>
                          ))}
                        </div>
                      </section>
                    ))}
                    {spacesIn(block, "").length > 0 && (
                      <section>
                        <b>+</b>
                        <div>
                          <span>Also in this block, floor not published</span>
                          {spacesIn(block, "").map((r) => (
                            <button key={r} onClick={() => step(r)}>
                              <Footprints size={14} /> {r}
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                )}
                {!room &&
                  services
                    .filter(
                      (v) =>
                        (block === "D" && v.info.includes("Block D")) ||
                        (block === "E" && /E[AB]/.test(v.info)),
                    )
                    .map((v) => (
                      <a
                        key={v.name}
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {v.name} · {v.info} ↗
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
                          cameraMode((m) => (m === 2 ? 1 : m));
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
