import { CampusPlan } from "./CampusPlan";
import { useRef, useState, useEffect } from "react";
import { Plus, Minus, RotateCcw, MapPin, Search } from "lucide-react";
import {
  survey,
  localPoint,
  loadArea,
  project,
  type Feature,
  type Point,
} from "./geo";
export function Credits({ local = false }: { local?: boolean }) {
  return (
    <div className="credit">
      <a href="https://www.openstreetmap.org/copyright" target="_blank">
        © OpenStreetMap contributors
      </a>{" "}
      ·{" "}
      {local ? (
        <a
          href="https://github.com/microsoft/GlobalMLBuildingFootprints"
          target="_blank"
        >
          Microsoft ML · CDLA 2.0
        </a>
      ) : (
        <a href="https://docs.overturemaps.org/attribution/" target="_blank">
          Overture Maps
        </a>
      )}{" "}
      ·{" "}
      <a download href={local ? "./roads.geojson" : "./area.geojson"}>
        ODbL data
      </a>
    </div>
  );
}
export default function Area({
  details,
  directory,
  walk,
}: {
  walk: (name: string) => void;
  details: (s: string) => void;
  directory: () => void;
}) {
  const [local, toggle] = useState(false);
  const convert = local ? localPoint : project;
  const [features, set] = useState<Feature[]>([]),
    [message, msg] = useState("Loading map…"),
    [zoom, scale] = useState(1),
    [offset, pan] = useState<Point>([0, 0]),
    [selected, pick] = useState<Feature>();
  const drag = useRef<Point>([0, 0]);
  useEffect(() => {
    loadArea()
      .then((a) => {
        set(a);
        msg("");
      })
      .catch(() => msg("Map unavailable. Reload to retry."));
  }, []);
  function change(factor: number) {
    const next = Math.max(0.65, Math.min(7, zoom * factor));
    scale(next);
    pan([(offset[0] * next) / zoom, (offset[1] * next) / zoom]);
  }
  function reset() {
    scale(1);
    pan([0, 0]);
    pick(undefined);
  }
  const transform = "translate(" + offset.join(" ") + ") scale(" + zoom + ")";
  return (
    <>
      <svg
        className="map"
        tabIndex={0}
        aria-label="Gota area map. Arrow keys pan. Plus and minus zoom."
        style={{ background: "#e8eade", cursor: "grab" }}
        viewBox="-230 -145 460 340"
        preserveAspectRatio="xMidYMid slice"
        onWheel={(e) => change(e.deltaY < 0 ? 1.15 : 1 / 1.15)}
        onKeyDown={(e) => {
          let [x, y] = offset;
          if (e.key === "+" || e.key === "=") change(1.2);
          else if (e.key === "-") change(0.83);
          else
            pan([
              x + ({ ArrowRight: -15, ArrowLeft: 15 }[e.key] || 0),
              y + ({ ArrowUp: 15, ArrowDown: -15 }[e.key] || 0),
            ]);
        }}
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY];
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.buttons) return;
          let d = Math.max(
            e.currentTarget.clientWidth / 460,
            e.currentTarget.clientHeight / 340,
          );
          pan([
            offset[0] + (e.clientX - drag.current[0]) / d,
            offset[1] + (e.clientY - drag.current[1]) / d,
          ]);
          drag.current = [e.clientX, e.clientY];
        }}
      >
        <g transform={transform}>
          {(local ? survey : features).map((f) => {
            let g = f.geometry;
            if (g.type === "Polygon")
              return (
                <path
                  key={f.id}
                  d={(g.coordinates as Point[][])
                    .map((path) => "M" + path.map(convert).join("L") + "Z")
                    .join(" ")}
                  fillRule="evenodd"
                  fill={selected === f ? "#ef8966" : "#c9c7bc"}
                  stroke="#aaa99d"
                  strokeWidth=".5"
                  style={{ cursor: "pointer" }}
                  onClick={() => pick(f)}
                />
              );
            const d = "M" + (g.coordinates as Point[]).map(convert).join("L"),
              w = f.properties.road === "tertiary" ? 12 : 5;
            return (
              <g key={f.id} fill="none">
                <path d={d} stroke="#d4d1c7" strokeWidth={w + 1} />
                <path
                  id={f.id}
                  d={d}
                  stroke={
                    f.properties.access === "private" ? "#c48863" : "white"
                  }
                  strokeWidth={w}
                />
                {f.properties.name && (
                  <text fontSize="5" fill="#625d55" textAnchor="middle">
                    <textPath href={"#" + f.id} startOffset="40%">
                      {f.properties.name}
                    </textPath>
                  </text>
                )}
              </g>
            );
          })}
          {/* Labelled campus over the open data */}
          <CampusPlan
            full
            onBlock={(id) =>
              walk(id === "Hostel" ? "Hostel entrance" : "Block " + id)
            }
          />
          <g
            transform={"translate(-82 -30) scale(" + 1 / zoom + ")"}
            onClick={() => details("Silver Oak University")}
            style={{ cursor: "pointer" }}
          >
            <rect x="-41" y="-10" width="82" height="15" rx="6" fill="white" />
            <text fontWeight="700" textAnchor="middle" y="0" fontSize="6.5">
              Silver Oak University
            </text>
          </g>
        </g>
      </svg>
      <button
        className="legend"
        onClick={() => details("Silver Oak University")}
      >
        <MapPin size={17} />
        Campus plan · Select a block to walk there
      </button>
      {message && <div className="load">{message}</div>}
      <div className="controls">
        <button aria-label="Find resources" onClick={directory}>
          <Search />
        </button>
        <button aria-label="Zoom in" onClick={() => change(1.25)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => change(0.8)}>
          <Minus />
        </button>
        <button aria-label="Reset map" onClick={reset}>
          <RotateCcw />
        </button>
      </div>
      {selected && (
        <button
          className="hint"
          style={{ bottom: 36 }}
          onClick={() => pick(undefined)}
        >
          {selected.properties.dataset} · Unverified building use ×
        </button>
      )}
      <button
        className="mapLayer"
        aria-label="Switch building dataset"
        aria-pressed={local}
        onClick={() => {
          reset();
          toggle(!local);
        }}
      >
        {local ? "Microsoft · Tan roads are private" : "Overture"} ⇄
      </button>
      <Credits local={local} />
    </>
  );
}
