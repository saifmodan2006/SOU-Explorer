import { UniversityLogo } from "./UniversityLogo";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Camera,
  MapPin,
  ArrowUpRight,
  ArrowRight,
  Box,
  Footprints,
  Map as MapIcon,
  Search,
  X,
  ChevronRight,
  Maximize,
  Minimize,
  Menu,
  ChevronLeft,
  Info,
  Settings2,
} from "lucide-react";
import {
  site,
  tour,
  scenes,
  sceneURL,
  prospectus,
  entries,
  entry,
  type Entry,
  groupOf,
  whereIs,
} from "./directory";
import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
import "./landing.css";
import { rooms, stops } from "./stops";
import Area from "./Area";
const World = lazy(() =>
  import("./World").catch(() => ({
    default: ({ fallback }: any) => {
      useEffect(fallback, []);
      return <></>;
    },
  })),
);
const Walk = lazy(() =>
  import("./Walk").catch(() => ({
    default: ({ fallback }: any) => {
      useEffect(fallback, []);
      return <></>;
    },
  })),
);
const modes = ["3D Overview", "360° Tour", "2D Map", "Walk"];
const icons = [Box, Camera, MapIcon, Footprints];
const desc = [
  "Orbit the university model",
  "See the official campus views",
  "View buildings and nearby roads",
  "Walk the 3D campus",
];
const supportDismissedKey = "sou-explorer:support-dismissed";

function External({
  url,
  children,
}: {
  url: string;
  children: React.ReactNode;
}) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={17} />
    </a>
  );
}
function Panorama({ name, ready }: { name: string; ready: () => void }) {
  const el = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const frame = el.current!,
      parent = frame.parentElement!;
    const resize = () => {
      const scale = Math.min(1, parent.clientWidth / 990);
      frame.style.width = 100 / scale + "%";
      frame.style.height = 100 / scale + "%";
      frame.style.transform = "scale(" + scale + ")";
    };
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    resize();
    return () => observer.disconnect();
  }, []);
  return (
    <iframe
      ref={el}
      title="Silver Oak University official virtual tour"
      src={sceneURL(name)}
      allowFullScreen
      onLoad={ready}
    />
  );
}
// Landing search: type a place, or start from a popular one.
const places = [...stops.map((s) => s.title), ...rooms];
const popular = ["Block E", "Library", "Aircraft courtyard", "Food court"];
function Finder({ open }: { open: (name: string) => void }) {
  const [text, type] = useState("");
  const term = text.trim().toLowerCase(),
    found = term
      ? places.filter((p) => p.toLowerCase().includes(term)).slice(0, 5)
      : [];
  return (
    <form
      className="finder"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (found[0]) open(found[0]);
      }}
    >
      <label>
        <Search size={20} />
        <input
          value={text}
          onChange={(e) => type(e.target.value)}
          placeholder="Where do you need to go?"
          aria-label="Find a place on campus"
        />
      </label>
      {term ? (
        <div className="found">
          {found.map((name) => (
            <button type="button" key={name} onClick={() => open(name)}>
              <span>{name}</span>
              <small>{siteOf(name)}</small>
            </button>
          ))}
          {!found.length && <p>No match. Try a block, lab or office.</p>}
        </div>
      ) : (
        <div className="popular">
          {popular.map((name) => (
            <button type="button" key={name} onClick={() => open(name)}>
              {name}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
function siteOf(name: string) {
  if (!rooms.includes(name)) return "On the grounds";
  const group = groupOf(name);
  return group.length === 1
    ? "Block " + group + ", " + whereIs(name).toLowerCase()
    : group;
}
function App() {
  // Links such as #walk=Block%20D open the walkthrough at that place.
  const linked = decodeURIComponent(
    /^#walk=(.+)/.exec(location.hash)?.[1] ?? "",
  );
  const [mode, setMode] = useState(linked ? 3 : -1),
    [panel, open] = useState(""),
    [item, select] = useState<Entry>(),
    [query, search] = useState(""),
    [filter, setFilter] = useState("All"),
    [error, setError] = useState(false),
    [full, setFull] = useState(false);
  const [supportVisible, setSupportVisible] = useState(() => {
    try {
      return localStorage.getItem(supportDismissedKey) !== "true";
    } catch {
      return true;
    }
  });
  const exploreButton = useRef<HTMLButtonElement>(null);
  function dismissSupport() {
    setSupportVisible(false);
    exploreButton.current?.focus({ preventScroll: true });
    try {
      localStorage.setItem(supportDismissedKey, "true");
    } catch {
      // The panel still closes when browser storage is unavailable.
    }
  }
  const [epoch, restart] = useState(0);
  const [scene, setScene] = useState(0),
    [loading, busy] = useState(true);
  function visit(name: string) {
    if (mode === 3) choose(name);
    const i = scenes.findIndex((e) => e.name === name);
    if (i === scene) restart((v) => v + 1);
    busy(true);
    setScene(i);
    go(1);
  }
  function step(d: number) {
    visit(scenes[(scene + d + scenes.length) % scenes.length].name);
  }
  useEffect(() => {
    function move(e: KeyboardEvent) {
      if (mode !== 1 || panel || e.repeat || e.ctrlKey || e.metaKey || e.altKey)
        return;
      const k = e.key.toLowerCase();
      if (["w", "d", "arrowright", "arrowup"].includes(k)) step(1);
      if (["s", "a", "arrowleft", "arrowdown"].includes(k)) step(-1);
    }
    window.addEventListener("keydown", move);
    return () => window.removeEventListener("keydown", move);
  });
  const dialog = useRef<HTMLDialogElement>(null);
  function go(i: number) {
    if (i === -1) {
      choose("");
      setScene(0);
      if (scene !== 0 || mode > 1 || mode === 0) busy(true);
    }
    if (i === 1 && mode !== 1 && mode !== -1) busy(true);
    open("");
    setMode(i);
    setError(false);
    if (i === -1 && document.fullscreenElement) document.exitFullscreen();
  }
  function details(name: string) {
    select(entry(name));
    open("details");
  }
  function directory() {
    search("");
    setFilter("All");
    open("Directory");
  }
  function fallback() {
    setMode(2);
    setError(true);
  }
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    const change = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  const results = entries.filter(
    (e) =>
      (filter === "All" || e.category === filter) &&
      (e.name + " " + e.category + " " + e.info)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const [start, choose] = useState(linked),
    [unsupported, disable] = useState(false);
  const home = mode === -1;
  const [quality, setQuality] = useState("Auto"),
    [light, setLight] = useState("Day"),
    [sound, setSound] = useState(false);
  useEffect(() => {
    if (!sound || mode !== 3 || panel) return;
    const audio = new AudioContext();
    const buffer = audio.createBuffer(
      1,
      audio.sampleRate * 3,
      audio.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() - 0.5;
    const wind = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain();
    wind.buffer = buffer;
    wind.loop = true;
    filter.frequency.value = 580;
    gain.gain.value = 0.085;
    wind.connect(filter).connect(gain).connect(audio.destination);
    wind.start();
    return () => {
      void audio.close();
    };
  }, [sound, mode, panel]);
  return (
    <div className={home ? "landing" : "explorer"}>
      {((home && !unsupported) || mode === 3) && (
        <Suspense fallback={<div className="load">Preparing the campus…</div>}>
          <Walk
            key={start}
            start={start}
            preview={home}
            quality={quality}
            light={light}
            settings={() => open("Settings")}
            paused={!!panel}
            visit={visit}
            fallback={() => {
              disable(true);
              if (!home) fallback();
            }}
          />
        </Suspense>
      )}
      <header>
        <button
          className="brand"
          aria-label="Silver Oak University home"
          onClick={() => go(-1)}
        >
          <UniversityLogo />
        </button>
        {home ? (
          <>
            <nav>
              <button onClick={directory}>Campus Directory</button>
              <button onClick={() => open("Settings")}>
                <Settings2 size={17} /> Controls
              </button>
              <External url={site}>University Website</External>
            </nav>
            <button
              className="mobile"
              aria-label="Menu"
              onClick={() => open("Menu")}
            >
              <Menu />
            </button>
          </>
        ) : (
          <>
            <div className="switch">
              {modes.map((name, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={name}
                    aria-pressed={mode === i}
                    onClick={() => go(i)}
                  >
                    <Icon size={18} />
                    {name}
                  </button>
                );
              })}
            </div>
            <div className="tools">
              <button aria-label="Settings" onClick={() => open("Settings")}>
                <Settings2 size={19} />
              </button>
              <button aria-label="Search directory" onClick={directory}>
                <Search />
              </button>
              {document.fullscreenEnabled && (
                <button
                  aria-label="Fullscreen"
                  onClick={() =>
                    full
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen()
                  }
                >
                  {full ? <Minimize /> : <Maximize />}
                </button>
              )}
              <button aria-label="Exit explorer" onClick={() => go(-1)}>
                <X />
              </button>
            </div>
          </>
        )}
      </header>
      <main className={home ? "" : "expanded"} hidden={!home && mode !== 1}>
        {home && (
          <>
            <div className="copy">
              <div className="eyebrow">
                <MapPin size={17} />
                Ahmedabad, Gujarat
              </div>
              <h1>
                Silver Oak
                <br />
                Campus <span>3D</span>
              </h1>
              <p>
                Find your block, see what is on each floor and step inside the
                labs, library and hostel before you arrive.
              </p>
              <Finder
                open={(name) => {
                  choose(name);
                  if (unsupported) fallback();
                  else go(3);
                }}
              />
              <button
                className="cta"
                ref={exploreButton}
                onClick={() => (unsupported ? fallback() : go(3))}
              >
                Explore Campus <ArrowRight size={21} />
              </button>
              {supportVisible && (
                <section
                  className="support-panel"
                  aria-labelledby="support-title"
                >
                  <div className="support-heading">
                    <h2 id="support-title">Support the project</h2>
                    <button
                      type="button"
                      aria-label="Close support options"
                      onClick={dismissSupport}
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="support-links">
                    <External url="https://buymeacoffee.com/devbysaif">
                      Buy Me a Coffee
                    </External>
                    <External url="https://www.buymeachai.in/saifmodan000">
                      Buy Me a Chai
                    </External>
                  </div>
                </section>
              )}
            </div>
          </>
        )}
        {(mode === 1 || (home && unsupported)) && (
          <div className="viewer">
            <div className="frame">
              {loading && (
                <div className="load">Connecting to the university…</div>
              )}
              <Panorama
                key={scene + "-" + epoch}
                name={scenes[scene].name}
                ready={() => busy(false)}
              />
            </div>
            <div className="bar">
              <button
                aria-label={
                  "Choose starting view, currently " + scenes[scene].name
                }
                title="Choose starting view"
                onClick={() => open("Views")}
              >
                <MapPin size={18} />
                <span>{scenes[scene].name}</span>
              </button>
              <div>
                <External url={sceneURL(scenes[scene].name)}>
                  {home ? "Official tour" : "Open original"}
                </External>
                {home ? (
                  <button aria-label="Expand tour" onClick={() => go(1)}>
                    <Maximize size={18} />
                  </button>
                ) : (
                  <>
                    <button
                      aria-label="Previous panorama"
                      onClick={() => step(-1)}
                    >
                      <ChevronLeft />
                    </button>
                    <button aria-label="Next panorama" onClick={() => step(1)}>
                      <ChevronRight />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      {home ? (
        <>
          <div className="choices">
            {modes.slice(0, 3).map((name, i) => {
              const Icon = icons[i];
              return (
                <button key={name} onClick={() => go(i)}>
                  <i>
                    <Icon />
                  </i>
                  <span>
                    <strong>{name}</strong>
                    <small>{desc[i]}</small>
                  </span>
                  <ArrowUpRight className="arr" size={21} />
                </button>
              );
            })}
          </div>
          <footer>
            <span>
              <Info size={15} />
              Unofficial 3D campus simulation. Approximate layout.
            </span>
            <button onClick={() => open("About")}>
              Sources & credits <ArrowUpRight size={15} />
            </button>
          </footer>
        </>
      ) : mode === 1 || mode === 3 ? null : (
        <section className="stage">
          {mode === 2 ? (
            <Area
              details={details}
              directory={directory}
              walk={(name) => {
                choose(name);
                go(3);
              }}
            />
          ) : (
            <Suspense fallback={<div className="load">Loading 3D engine…</div>}>
              <World
                walk={(name) => {
                  choose(name);
                  go(3);
                }}
                key={mode}
                visit={() => visit("Main Gate")}
                fallback={fallback}
              />
            </Suspense>
          )}
          {error && (
            <button className="warning" onClick={() => setError(false)}>
              3D unavailable. Showing the 2D map. <X size={16} />
            </button>
          )}
        </section>
      )}
      <dialog
        aria-label={panel || "Information"}
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <article>
          <UniversityLogo />
          <button className="close" aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
          {panel === "Settings" ? (
            <div className="preferences">
              <h2>{mode === 3 ? "Paused" : "Controls & settings"}</h2>
              <p>
                WASD or arrows to walk. Drag to look, hold Shift to run and
                press Space to jump. C cycles cameras, M opens the map, E opens
                location details and R resets. Esc pauses or resumes.
              </p>
              <p>
                On touchscreens, use the joystick and swipe to look. Select a
                destination in Locations to follow the teal dots.
              </p>
              <label>
                Graphics
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                >
                  {["Auto", "Low", "High"].map((q) => (
                    <option key={q}>{q}</option>
                  ))}
                </select>
              </label>
              <label>
                Outdoor lighting
                <select
                  value={light}
                  onChange={(e) => setLight(e.target.value)}
                >
                  {["Day", "Night", "Cycle"].map((q) => (
                    <option key={q}>{q}</option>
                  ))}
                </select>
              </label>
              <label>
                Wind ambience
                <input
                  type="checkbox"
                  checked={sound}
                  onChange={(e) => setSound(e.target.checked)}
                />
              </label>
              <button className="cta" onClick={() => open("")}>
                {mode === 3 ? "Resume" : "Done"}
              </button>
            </div>
          ) : panel === "Views" ? (
            <>
              <h2>Choose a starting view</h2>
              <div className="results" style={{ height: "65dvh" }}>
                {scenes.map((s) => (
                  <button key={s.name} onClick={() => visit(s.name)}>
                    <span>
                      {s.name}
                      <small>{s.category}</small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            </>
          ) : panel === "Menu" ? (
            <>
              <h2>Silver Oak Campus 3D</h2>
              <button onClick={directory}>Campus Directory</button>
              <button onClick={() => open("Settings")}>
                <Settings2 size={17} /> Controls
              </button>
              <External url={site}>University Website</External>
            </>
          ) : panel === "About" ? (
            <>
              <h2>About Silver Oak Campus 3D</h2>
              <p>
                An independent student project exploring Silver Oak University
                in Gota Gam, Ahmedabad, Gujarat 382481. It is not endorsed by
                the university.
              </p>
              <p>
                The grounds follow open building footprints and the mapped
                service road. Block names, heights and facades are interpreted
                from the official tour, so treat distances as approximate.
                Department lists come from the floor boards, the NAAC report and
                university pages, checked on 1 January 2027. Use Locations to
                switch spaces, drag to look and press V to change camera. The
                live tour runs on university servers. Its controls, cookies and
                media are managed by Silver Oak. The selector shows the starting
                view. It cannot track movement inside the university viewer. Use
                W/D or S/A outside the viewer to cycle views. Map outlines are
                machine-detected and incomplete. The model uses a symbolic 8 m
                height for missing data. For real visits, check with the
                university.
              </p>
              <p>
                Area data © OpenStreetMap contributors (ODbL), Microsoft Global
                ML Building Footprints (CDLA Permissive 2.0) and Overture Maps.
                Sculpture studies based on June 2026 photographs by Udaysou
                (CC0). Surface textures and sky from Poly Haven (CC0).
              </p>
              <External url={site}>
                Silver Oak University · Logo and wordmark
              </External>
              <External url={tour}>Official 360° tour</External>
              <External url={site + "infrastructure"}>
                Campus photographs
              </External>
              <External url={site + "galleries"}>University galleries</External>
              <External url={site + "reels"}>Campus reels</External>
              <External url={site + "contact"}>Contact and directions</External>
              <External url={prospectus}>Prospectus</External>
              <h3>Map credits</h3>
              <p>
                Google Open Buildings and Microsoft Global ML Building
                Footprints via Overture Maps. Area data is available under the
                Open Database License.
              </p>
              <External url="https://www.openstreetmap.org/copyright">
                © OpenStreetMap contributors · ODbL
              </External>
              <External url="https://docs.overturemaps.org/attribution/">
                Overture Maps · Google Open Buildings and Microsoft
              </External>
              <a href="./area.geojson" download>
                Download area GeoJSON
              </a>
              <a href="./NOTICE.txt" target="_blank">
                Software and font licences
              </a>
            </>
          ) : panel === "Directory" ? (
            <>
              <h2>Campus Directory</h2>
              <label>
                <Search size={19} />
                <input
                  autoFocus
                  aria-label="Search the directory"
                  placeholder="Search the directory"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="filters">
                {["All", ...new Set(entries.map((e) => e.category))].map(
                  (c) => (
                    <button
                      key={c}
                      aria-pressed={c === filter}
                      onClick={() => setFilter(c)}
                    >
                      {c}
                    </button>
                  ),
                )}
              </div>
              <div className="results">
                {results.length === 0 && (
                  <p>No matches. Try a different term or category.</p>
                )}
                {results.map((e) => (
                  <button key={e.name} onClick={() => details(e.name)}>
                    <span>
                      {e.name}
                      <small>
                        {["On campus", "At a glance"].includes(e.category)
                          ? e.info
                          : e.category}
                      </small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            item && (
              <>
                <div className="eyebrow">{item.category}</div>
                <h2>{item.name}</h2>
                <p>{item.info}</p>
                {item.url === tour ? (
                  <>
                    {["Main Drone View", "Silver Oak"].includes(item.name) && (
                      <button onClick={() => go(0)}>
                        3D Overview <Box />
                      </button>
                    )}
                    {(rooms.includes(item.name) ||
                      stops.some((s) => s.name === item.name)) && (
                      <button
                        onClick={() => {
                          choose(item.name);
                          go(3);
                        }}
                      >
                        Explore in 3D <Footprints />
                      </button>
                    )}
                    <button onClick={() => visit(item.name)}>
                      Visit in 360° <ArrowRight />
                    </button>
                    <External url={sceneURL(item.name)}>
                      Official panorama
                    </External>
                  </>
                ) : (
                  <External url={item.url}>University source</External>
                )}
                {item.category === "Colleges" && (
                  <External url={prospectus}>Academic prospectus</External>
                )}
                <p className="note">
                  Individual room positions are unavailable on the area map.
                </p>
                <button onClick={() => open("Directory")}>
                  Campus Directory <ChevronRight size={18} />
                </button>
              </>
            )
          )}
        </article>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
