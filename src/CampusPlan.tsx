import layout from "../data/campus-layout.json" with { type: "json" };
import { survey, type Point } from "./geo";
import { edge, fromIncline, fromLane, terrace } from "./terrain";

// The labelled campus plan in model metres, shared by the mini-map, the
// locations map and the 2D map.
const join = (points: number[][]) => points.map((p) => p.join()).join(" ");
const slope = [
  fromIncline(edge.top, edge.m),
  fromIncline(edge.foot, edge.m),
  fromIncline(edge.foot + 2, -8),
  fromIncline(edge.top, -10),
];
const walls = [
  [fromIncline(edge.top, edge.m), fromIncline(edge.foot, edge.m)],
  [fromLane(73.4, edge.r), fromLane(117, edge.r)],
];
const trees = [
  ...[9, 17, 25, 33, 41, 49].map((t) => fromLane(t, 7)),
  ...[70, 77, 84, 91, 98, 105, 112, 119, 126].map((t) => fromLane(t, 7)),
  [70, -32],
  [75, -42],
  [79, -51],
  [-14, 21],
  [-20, 19.5],
  [31, 31],
  [45, -12.5],
  [51, -12.8],
  [-12, 118],
  [14, 119],
  [27, 121],
  [-28, 116],
  [-42, 111],
  [-20, -93],
  [72, -84],
];
const own = new Set(["ms-000", "ms-099", "ms-110", "ms-020", "ms-103"]);
type Label = [text: string, x: number, y: number, size?: number, turn?: number];
const labels: Label[] = [
  ["Entrance lane", 15.5, 77, 4, -63],
  ["Service road", 53.2, 3.5, 4, -63],
  ["Plaza", -13, 15.5, 4.6],
  ["Steps", -16, 7.6, 3.6],
  ["Workshop lane", 3.3, -38, 3.4, -90],
  ["Royal Enfield", 11.2, -38, 3.8, -90],
  ["and Fronius", 15.8, -38, 3.8, -90],
  ["Parking", -33, 128, 4.6, -18],
  ["Public road", 42, 157, 4.6, 20],
];
export const centre = (b: (typeof layout.buildings)[number]) => {
  const a = (b.rotation * Math.PI) / 180;
  return [
    b.position[0] - (b.dimensions[1] / 2) * Math.sin(a),
    b.position[1] - (b.dimensions[1] / 2) * Math.cos(a),
  ];
};
const names: Record<string, string> = {
  North: "North wing",
  Hostel: "Hostel",
};

export function CampusPlan({
  full = false,
  context = false,
  active = "",
  onBlock,
}: {
  full?: boolean;
  context?: boolean;
  active?: string;
  onBlock?: (id: string) => void;
}) {
  const text = (
    [t, x, y, size = 4, turn = 0]: Label,
    fill = "#5b5a4c",
    weight = 650,
  ) => (
    <text
      key={t + x}
      transform={`translate(${x} ${y}) rotate(${turn})`}
      textAnchor="middle"
      fontSize={size}
      fontWeight={weight}
      fill={fill}
    >
      {t}
    </text>
  );
  return (
    <g className="campusPlan">
      {context &&
        survey.map((f) =>
          f.geometry.type === "Polygon" ? (
            !own.has(f.id) && (
              <polygon
                key={f.id}
                points={join((f.geometry.coordinates as Point[][])[0])}
                fill="#cdd1c0"
              />
            )
          ) : f.properties.access === "private" ? null : (
            <polyline
              key={f.id}
              points={join(f.geometry.coordinates as Point[])}
              fill="none"
              stroke="#fff"
              strokeWidth="9"
              strokeLinejoin="round"
            />
          ),
        )}
      {layout.walkable.map((ring, i) => (
        <polygon key={i} points={join(ring)} fill="#fbf7ec" />
      ))}
      <polygon points={join(slope)} fill="#e9c98d" />
      {full && (
        <>
          <polygon points="17.2,36.6 21.4,34.1 21.8,39" fill="#8a5a12" />
          {text(["Slope", 26.5, 42.4, 4, 34], "#6d470e", 750)}
          <rect
            x={terrace.x0}
            y={terrace.z0}
            width={terrace.x1 - terrace.x0}
            height={terrace.z1 - terrace.z0}
            fill="#c5c9c6"
          />
          {trees.map(([x, y]) => (
            <circle key={x + "," + y} cx={x} cy={y} r="2.6" fill="#8fb27c" />
          ))}
        </>
      )}
      {walls.map((w, i) => (
        <polyline
          key={i}
          points={join(w)}
          stroke="#8b8d8c"
          strokeWidth="1"
          fill="none"
        />
      ))}
      {layout.buildings.map((b) => {
        const [x, y] = centre(b),
          pick = b.label || b.id === "Hostel" ? b.id : "";
        return (
          <g
            key={b.id}
            onClick={pick && onBlock ? () => onBlock(pick) : undefined}
            style={{ cursor: pick && onBlock ? "pointer" : undefined }}
          >
            <rect
              transform={`translate(${b.position}) rotate(${-b.rotation})`}
              x={-b.dimensions[0] / 2}
              y={-b.dimensions[1]}
              width={b.dimensions[0]}
              height={b.dimensions[1]}
              rx="1"
              fill={active === b.id ? "#921e25" : pick ? "#5f6e58" : "#98a38b"}
            />
            {(full || b.label) &&
              (b.id === "Workshops" ? "" : (names[b.id] ?? b.id))
                .split("|")
                .map((line, i, all) => (
                  <text
                    key={line}
                    x={x}
                    y={
                      y + (b.label ? 4 : 1.4) + (i - (all.length - 1) / 2) * 4.4
                    }
                    textAnchor="middle"
                    fontSize={b.label ? 11 : 4.8}
                    fontWeight="750"
                    fill="#fff"
                  >
                    {line}
                  </text>
                ))}
          </g>
        );
      })}
      <rect x="3" y="-92" width="44" height="15" rx="2" fill="#c9a566" />
      {text(["Food court", 25, -82.4, full ? 5.5 : 7], "#4b3512", 750)}
      {/* Aircraft on its plinth */}
      <rect x="14.2" y="-2" width="11.6" height="16" rx="1.5" fill="#8fa9b8" />
      <polygon
        points="20,-1 21,3.5 25,7.5 25,8.8 21,7.6 20.8,10.6 22.6,12.3 17.4,12.3 19.2,10.6 19,7.6 15,8.8 15,7.5 19,3.5"
        fill="#fff"
      />
      <polygon
        points={join([
          [-2, 101],
          [6, 105],
          [5.4, 107],
          [-2.6, 103],
        ])}
        fill="#8c243a"
      />
      {text(["Gate", 13, 102.6, full ? 5.2 : 8], "#8c243a", 750)}
      {full && (
        <>
          {text(["Aircraft", 20, 18.4, 4], "#355263", 700)}
          <rect
            transform="translate(4 22) rotate(-163)"
            x="-4.1"
            y="-1.45"
            width="8.2"
            height="2.9"
            fill="#3d4147"
          />
          {text(["Sculpture", 3.4, 29.4, 3.8], "#3d4147", 700)}
          <rect
            transform="translate(4.5 80) rotate(-117.5)"
            x="-5.5"
            y="-8"
            width="11"
            height="8"
            rx="1"
            fill="#c98b3c"
          />
          {text(["Temple", -9.2, 82, 4.4], "#8a5a12", 750)}
          <rect x="16.5" y="107" width="9" height="5" fill="#1f8b6a" />
          {text(["Tea stall", 33.6, 111.4, 4.2], "#15634b", 700)}
          <rect
            transform="translate(-27 122) rotate(18.5)"
            x="-16"
            y="-3.5"
            width="32"
            height="5"
            rx="1"
            fill="#b9c3c9"
          />
          {labels.map((l) => text(l))}
        </>
      )}
    </g>
  );
}
