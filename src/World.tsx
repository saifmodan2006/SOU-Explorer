import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Plus, Minus, RotateCcw } from "lucide-react";
import { survey, conflicts } from "./geo";
import { areaModel } from "./model";
import { buildCampus } from "./campus";
import { Credits } from "./Area";
import { outdoorSky, grade, softwareGL, sunDirection } from "./sky";
export default function World({
  fallback,
  visit,
  walk,
}: {
  fallback: () => void;
  walk: (s: string) => void;
  visit: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    nav = useRef<(d: number) => void>(() => {});
  const [area, switchArea] = useState(false);
  const pins = useRef<HTMLDivElement>(null);
  const points: [string, string, number, number, number][] = [
    ["Main Gate", "Main Gate", 2, 9, 104],
    ["Block E", "Central Area/Block E", -7, 40, 46],
    ["Aircraft", "Aircraft courtyard", 20, 6, 6],
    ["Block B", "Block B", 36, 24, -50],
    ["Block A", "Block A", -14, 25, -71],
    ["Block D", "Block D", -15, 28, -11],
    [
      "Block C",
      "Block C - Enfield - Fronius - Food court connecting",
      -14,
      21,
      -43,
    ],
    ["Food court", "Canteen", 25, 7, -87],
    ["Slope", "Slope to the plaza", 25, 1, 40],
    ["Sculpture", "Silver Oak sculpture", 4, 8, 22],
    ["Temple", "Temple approach", 2, 7, 80],
    ["Hostel", "Hostel entrance", -30, 25, 95],
    ["Parking", "Parking forecourt", -24, 3, 121],
    ["Workshops", "Workshop lane", 7, 15, -40],
  ];
  const label = useRef<HTMLButtonElement>(null);
  const [status, set] = useState("Loading building footprints…"),
    [picked, pick] = useState("");
  useEffect(() => {
    const el = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      const context = el.getContext("webgl2", { antialias: !softwareGL() });
      if (!context) throw Error();
      renderer = new T.WebGLRenderer({ canvas: el, context });
    } catch {
      fallback();
      return;
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(42, 1, 0.8, 1800),
      control = new OrbitControls(camera, el);
    grade(renderer);
    scene.background = new T.Color(area ? "#f3f2ea" : "#b9cfdf");
    if (!area) {
      scene.fog = new T.Fog("#c3d3df", 260, 900);
      outdoorSky(scene, () => {
        dirty = true;
      });
      scene.environmentIntensity = 0.95;
      scene.add(new T.HemisphereLight(0xe3ebf5, 0xd8bd94, 0.95));
    }
    renderer.shadowMap.enabled = !softwareGL();
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const sun = new T.DirectionalLight(0xfff5e2, 2.1);
    sun.position.set(-180, 240, 135);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -310,
      right: 310,
      top: 310,
      bottom: -310,
      far: 850,
    });
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.normalBias = 0.16;
    if (!area) {
      sun.position.copy(sunDirection).multiplyScalar(300);
      sun.intensity = 3.4;
      sun.shadow.mapSize.setScalar(softwareGL() ? 1024 : 4096);
      Object.assign(sun.shadow.camera, {
        left: -150,
        right: 150,
        top: 150,
        bottom: -150,
      });
    }
    scene.add(sun);
    if (area) scene.add(new T.HemisphereLight(0xf2f8ff, 0xe5d4b9, 2.6));
    let stopped = false,
      frame = 0,
      dirty = true;
    const resize = () => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          Math.sqrt(
            (softwareGL() ? 400000 : 2200000) /
              (el.clientWidth * el.clientHeight),
          ),
          1.65,
        ),
      );
      renderer.setSize(el.clientWidth, el.clientHeight, false);
      dirty = true;
    };
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    resize();
    control.minDistance = 28;
    control.maxDistance = 780;
    control.maxPolarAngle = Math.PI * 0.47;
    control.enableDamping = !matchMedia("(prefers-reduced-motion: reduce)")
      .matches;
    control.screenSpacePanning = false;
    control.listenToKeyEvents(el);
    control.addEventListener("change", () => (dirty = true));
    nav.current = (d) => {
      if (d) {
        const v = camera.position.clone().sub(control.target);
        camera.position.copy(control.target).add(v.multiplyScalar(d));
      } else {
        if (area) {
          camera.position.set(-124, 210, 250);
          control.target.set(0, 0, 0);
        } else {
          const k = camera.aspect < 1 ? 1.26 : 1;
          camera.position.set(20 + 112 * k, 92 * k, 8 - 108 * k);
          control.target.set(10, 4, 8);
        }
        pick("");
      }
      control.update();
      dirty = true;
    };
    nav.current(0);
    const mouse = new T.Vector2(),
      ray = new T.Raycaster();
    let start = 0,
      sy = 0;
    el.onpointerdown = (e) => {
      start = e.clientX;
      sy = e.clientY;
    };
    function render() {
      if (stopped) return;
      control.update();
      if (dirty) {
        renderer.render(scene, camera);
        dirty = false;
        const p = new T.Vector3(0, 16, 0).project(camera);
        if (pins.current) {
          const occupied: number[][] = [];
          Array.from(pins.current.children).forEach((element, i) => {
            const [, , x, y, z] = points[i],
              v = new T.Vector3(x, y, z).project(camera);
            const px = ((1 + v.x) * el.clientWidth) / 2,
              py = ((1 - v.y) * el.clientHeight) / 2;
            const button = element as HTMLButtonElement;
            button.hidden =
              v.z > 1 ||
              py < 50 ||
              occupied.some(
                ([a, b]) => Math.abs(a - px) < 83 && Math.abs(b - py) < 36,
              );
            if (!button.hidden) {
              button.style.left = px + "px";
              button.style.top = py + "px";
              occupied.push([px, py]);
            }
          });
        }
        if (label.current) {
          label.current.hidden =
            p.z > 1 || Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.98;
          label.current.style.left = (p.x + 1) * 50 + "%";
          label.current.style.top = (1 - p.y) * 50 + "%";
        }
      }
      frame = requestAnimationFrame(render);
    }
    if (!area) {
      const { world } = buildCampus("", () => {
        dirty = true;
      });
      scene.add(world);
      renderer.shadowMap.needsUpdate = true;
      render();
      set("");
    } else
      Promise.resolve(survey.filter((f) => !conflicts.has(f.id)))
        .then((features) => {
          if (stopped) return;
          const group = areaModel(features, true);
          scene.add(group);
          renderer.shadowMap.needsUpdate = true;
          const marker = new T.Mesh(
            new T.SphereGeometry(3),
            new T.MeshBasicMaterial({ color: 0xb0272c }),
          );
          marker.position.y = 10;
          scene.add(marker);
          const stem = new T.Mesh(
            new T.CylinderGeometry(0.65, 0.65, 10),
            marker.material,
          );
          stem.position.y = 5;
          scene.add(stem);
          el.onclick = (e) => {
            if (Math.hypot(start - e.clientX, sy - e.clientY) > 6) return;
            const rect = el.getBoundingClientRect();
            mouse.set(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              1 - ((e.clientY - rect.top) / rect.height) * 2,
            );
            ray.setFromCamera(mouse, camera);
            const hit = ray.intersectObjects(scene.children, true)[0];
            pick(
              hit?.object === marker || hit?.object === stem
                ? "Silver Oak University · approximate centre"
                : hit?.object.userData.kind === "building"
                  ? "Microsoft building outline · Use and height unverified"
                  : hit?.object.userData.kind === "road"
                    ? "OpenStreetMap road"
                    : "",
            );
          };
          render();
          set("");
        })
        .catch(() => {
          if (!stopped) fallback();
        });
    const lost = (e: Event) => {
      e.preventDefault();
      fallback();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      control.dispose();
      sun.shadow.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      el.removeEventListener("webglcontextlost", lost);
      el.onclick = null;
      el.onpointerdown = null;
      renderer.dispose();
    };
  }, [area]);
  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="3D area. Drag to orbit, right drag to pan, scroll to zoom."
        onKeyDown={(e) => {
          if (e.key === "+" || e.key === "=") nav.current(0.8);
          if (e.key === "-") nav.current(1.25);
          if (e.key === "Home") nav.current(0);
        }}
      />
      <div className="legend">
        <button
          onClick={() => {
            pick("");
            switchArea(!area);
          }}
        >
          {area
            ? "Mapped area · Symbolic heights → Campus"
            : "Campus model · Approximate → Area map"}
        </button>
      </div>
      {area ? (
        <button className="marker" ref={label} onClick={visit}>
          Silver Oak University · 360° ↗
        </button>
      ) : (
        <div ref={pins}>
          {points.map(([title, key]) => (
            <button className="marker" key={title} onClick={() => walk(key)}>
              {title}
            </button>
          ))}
        </div>
      )}
      {status && <div className="load">{status}</div>}
      <div className="controls">
        {[0.8, 1.25, 0].map((d, i) => {
          const Icon = [Plus, Minus, RotateCcw][i];
          return (
            <button
              key={d}
              aria-label={["Zoom in", "Zoom out", "Reset camera"][i]}
              onClick={() => nav.current(d)}
            >
              <Icon />
            </button>
          );
        })}
      </div>
      <div className="hint" style={{ bottom: 32 }}>
        {picked || "Drag to orbit · Right-drag or use two fingers to pan"}
      </div>
      {area && <Credits local />}
    </>
  );
}
