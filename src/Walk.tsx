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
} from "lucide-react";
import { stops, rooms } from "./stops";
import { buildCampus } from "./campus";
import { student } from "./student";
import "./walk.css";
type Props = {
  start: string;
  preview: boolean;
  paused: boolean;
  visit: (name: string) => void;
  fallback: () => void;
};
const colors = ["#bb2a30", "#216b91", "#f4ae33", "#24574a", "#503a76"];
export default function Walk({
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
    [first, eye] = useState(false),
    [menu, show] = useState(false),
    [look, style] = useState(0),
    [ready, setReady] = useState(false),
    [room, enter] = useState(rooms.includes(start) ? start : "");
  const state = useRef({ preview, paused, first, look }),
    move = useRef({ x: 0, y: 0 }),
    jump = useRef((i: number) => {}),
    position = useRef(
      Math.max(
        0,
        stops.findIndex((s) => s.name === start || s.title === start),
      ),
    );
  state.current = { preview, paused: paused || menu, first, look };
  useEffect(() => {
    const canvas = el.current!;
    let renderer: T.WebGLRenderer;
    try {
      const context = canvas.getContext("webgl2", { antialias: true });
      if (!context) throw Error();
      renderer = new T.WebGLRenderer({ canvas, context });
    } catch {
      fallback();
      return;
    }
    let destroyed = false,
      lastPreview = state.current.preview;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(56, 1, 0.055, 220);
    const { world, pass, details } = buildCampus(room);
    const actor = student();
    scene.add(world, actor.root);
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
    scene.fog = new T.Fog(inside ? "#ede8da" : "#e8ede6", 30, 110);
    const sun = new T.DirectionalLight(0xffefdb, inside ? 1 : 2.35);
    sun.castShadow = !inside;
    sun.shadow.mapSize.set(1024, 1024);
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
      pitch = 0.045;
      actor.root.rotation.y = yaw;
      velX = velZ = 0;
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
      ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(1250000 / (w * h)));
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      dirty = true;
    };
    const watch = new ResizeObserver(resize);
    watch.observe(canvas);
    resize();
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show(false);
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
      if (e.repeat) return;
      if (e.code === "KeyV") eye((v) => !v);
      if (e.code === "KeyR") reset(room ? position.current : 0);
      if (e.code === "KeyM") {
        search("");
        show(true);
      }
      if (e.code === "KeyE") visit(room || stops[sceneIndex].name);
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
      const { preview, paused, first, look } = state.current;
      if (lastPreview !== preview) {
        lastPreview = preview;
        reset(0);
      }
      const current = [preview, paused, first, look].join();
      if (prev !== current) {
        if (paused || preview) blur();
        dirty = true;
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
      if (!dirty) return;
      dirty = false;
      actor.animate(dt, Math.hypot(velX, velZ));
      actor.coat.color.set(colors[look]);
      actor.root.visible = !first || preview;
      const target = new T.Vector3(pos.x, 1.55, pos.z);
      if (preview) {
        actor.root.position.z = camera.aspect < 1 ? 7 : 2.75;
        const portrait = camera.aspect < 1;
        camera.fov = portrait ? 60 : 48;
        camera.position.set(
          portrait ? 0.85 : 1.25,
          portrait ? 2.05 : 1.85,
          portrait ? 14 : 15.3,
        );
        camera.lookAt(portrait ? 0 : -5, portrait ? 3.55 : 2.94, 0);
      } else {
        camera.fov = first ? 72 : 61;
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
        camera.rotation.set(-pitch, yaw, 0, "YXZ");
        actor.root.visible = length > 0.74;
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
      if (dot.current) {
        dot.current.style.left = 50 + pos.x * 2.15 + "%";
        dot.current.style.top = 11 - pos.z * 0.83 + "%";
        dot.current.style.transform =
          "translate(-50%,-50%) rotate(" + -yaw + "rad)";
      }
      canvas.dataset.location = room || stops[sceneIndex].title;
      canvas.dataset.position = pos.x.toFixed(2) + "," + pos.z.toFixed(2);
      if (!preview && dt > 0) {
        elapsed += dt;
        frames++;
        if (frames === 12) {
          if (elapsed > 0.57 && ratio > 0.72) {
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
        if (o instanceof T.Mesh) {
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
    name.toLowerCase().includes(filter.toLowerCase());
  return (
    <div className={"walk " + (preview ? "preview" : "")}>
      <canvas
        ref={el}
        tabIndex={preview ? -1 : 0}
        aria-label="Silver Oak 3D campus walk"
      />
      {!ready && <div className="load">Building campus…</div>}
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
            <small>Approximate 3D study</small>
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
              <svg
                viewBox="0 0 110 172"
                width="110"
                height="172"
                aria-hidden="true"
              >
                <path
                  d="M55 4V158 M36 56H83 M34 86H90 M47 110H79 M34 135H76"
                  stroke="#fff"
                  strokeWidth="9"
                  fill="none"
                />
                {[
                  [24, 56, "E"],
                  [24, 88, "B"],
                  [86, 109, "A"],
                  [24, 132, "C"],
                  [55, 159, "D"],
                ].map(([x, y, t]) => (
                  <g key={t} transform={"translate(" + x + " " + y + ")"}>
                    <rect
                      fill="#727a67"
                      x="-11"
                      y="-10"
                      width="22"
                      height="20"
                      rx="4"
                    />
                    <text
                      x="0"
                      y="4"
                      fill="#fff"
                      fontSize="11"
                      textAnchor="middle"
                    >
                      {t}
                    </text>
                  </g>
                ))}
                <path d="M41 16H69" stroke="#b0272c" strokeWidth="4" />
              </svg>
              <b ref={dot} />
            </button>
          )}
          <div className="walkTools">
            <button
              title="Change view (V)"
              aria-label="Change camera"
              onClick={() => eye((v) => !v)}
            >
              {first ? <Footprints /> : <Eye />}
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
              onClick={() => jump.current(room ? index : 0)}
            >
              <RotateCcw />
            </button>
          </div>
          <div className="walkBar">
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
          <div className="help">
            WASD / arrows to walk · Drag to look · Shift to run · V camera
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
          {menu && (
            <div
              className="destinations"
              onKeyDown={(e) => {
                if (e.key === "Escape") show(false);
              }}
            >
              <div>
                <button
                  autoFocus
                  aria-label="Close locations"
                  onClick={() => show(false)}
                >
                  <X />
                </button>
                <h2>Choose a location</h2>
                <p>
                  Choose a starting point. Distances and connections are
                  illustrative.
                </p>
                <input
                  placeholder="Search 3D locations"
                  aria-label="Search 3D locations"
                  value={filter}
                  onChange={(e) => search(e.target.value)}
                />
                {!stops.some((s) => match(s.title)) && !rooms.some(match) && (
                  <p>
                    No matches in 3D. Check the campus directory for official
                    views.
                  </p>
                )}
                {stops.some((s) => match(s.title)) && <h3>Campus grounds</h3>}
                {stops.map(
                  (s, i) =>
                    match(s.title) && (
                      <button key={s.title} onClick={() => travel(i)}>
                        <MapPin size={16} />
                        {s.title}
                      </button>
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
          )}
        </>
      )}
    </div>
  );
}
