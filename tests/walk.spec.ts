import { route } from "../src/guidance";
import { test, expect } from "@playwright/test";
import { rooms, stops } from "../src/stops";
import { scenes, sceneURL } from "../src/directory";
import { buildCampus } from "../src/campus";
test("all ground stops and room spawns allow movement", async () => {
  // Geometry only. Font textures are checked separately in Chromium.
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement: () => ({
        getContext: () => ({
          fillRect() {},
          fillText() {},
          createRadialGradient() {
            return { addColorStop() {} };
          },
        }),
      }),
    },
  });
  try {
    const area = buildCampus("");
    const actual = scenes.map((s) => s.name);
    for (const name of [...rooms, ...stops.map((s) => s.name)]) {
      expect(decodeURIComponent(sceneURL(name).split("#media-name=")[1])).toBe(
        name,
      );
    }
    const names = [
      ...new Set([
        ...stops.map((s) => s.name),
        ...rooms,
        "Main Drone View",
        "Silver Oak",
      ]),
    ];
    expect(names.sort()).toEqual(actual.sort());
    for (const s of stops) {
      expect.soft(area.pass(s.x, s.z), s.title).toBe(true);
      for (const other of stops)
        expect
          .soft(
            Number.isFinite(route(s, other, area.pass).length),
            s.title + " to " + other.title,
          )
          .toBe(true);
    }
    for (let z = 7; z >= -96; z -= 0.25)
      expect.soft(area.pass(0, z), "central path " + z).toBe(true);
    for (const name of rooms) {
      const { pass, world } = buildCampus(name);
      const outdoor = [
        "Basketball & Skating",
        "Swimming Pool",
        "Tennis",
        "Pickleball",
        "Cricket",
      ].includes(name);
      let z = outdoor ? 6.5 : 3.9;
      expect.soft(pass(0, z), name).toBe(true);
      expect
        .soft([pass(0, z - 1), pass(1, z), pass(-1, z)].some(Boolean), name)
        .toBe(true);
      expect
        .soft(
          world.children.reduce(
            (n, o) => n + ("count" in o ? Number(o.count) : 1),
            0,
          ),
          name,
        )
        .toBeGreaterThan(70);
    }
    expect(area.pass(3.1, 0)).toBe(false);
    expect(area.pass(10, -24)).toBe(false);
    expect(area.pass(-16, -24)).toBe(false);
  } finally {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: previous,
    });
  }
});
test("walk, run, change camera, reset and compare a room", async ({ page }) => {
  await page.route("https://virtualtour.silveroakuni.ac.in/**", (r) =>
    r.fulfill({ body: "test" }),
  );
  await page.goto("/");
  await page.getByText("Explore Campus").click();
  const c = page.locator(".walk canvas");
  await expect(c).toHaveAttribute("data-position", "0.00,7.00", {
    timeout: 20000,
  });
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await expect
    .poll(
      async () =>
        Number((await c.getAttribute("data-position"))?.split(",")[1]),
      { timeout: 22000 },
    )
    .toBeLessThan(0);
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  await page.keyboard.press("r");
  await expect(c).toHaveAttribute("data-position", "0.00,7.00");
  const first = await c.screenshot();
  await page.getByLabel("Change camera").click();
  expect((await c.screenshot()).equals(first)).toBe(false);
  await page.getByText("Locations", { exact: true }).click();
  await page.getByLabel("Search 3D locations").fill("library");
  await page
    .locator(".destinations")
    .getByText("Library", { exact: true })
    .click();
  await expect(c).toHaveAttribute("data-location", "Library");
  await page.getByText("Official view", { exact: true }).click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    sceneURL("Library"),
  );
});
test("touch joystick moves the avatar and resets", async ({ browser }) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await p.goto("/");
  await p.getByText("Explore Campus").tap();
  const canvas = p.locator(".walk canvas");
  await expect(canvas).toHaveAttribute("data-position", "0.00,7.00", {
    timeout: 20000,
  });
  const b = (await p.locator(".stick").boundingBox())!;
  const session = await p.context().newCDPSession(p);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: b.x + 50, y: b.y + 13 }],
  });
  await expect
    .poll(
      async () =>
        Number((await canvas.getAttribute("data-position"))?.split(",")[1]),
      { timeout: 15000 },
    )
    .toBeLessThan(6);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await p.getByLabel("Reset position").tap();
  await expect(canvas).toHaveAttribute("data-position", "0.00,7.00");
  await p.close();
});

test("jump, guide, inspect, pause and switch lighting", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Explore Campus").click();
  const c = page.locator(".walk canvas");
  await expect(c).toHaveAttribute("data-position", "0.00,7.00", {
    timeout: 25000,
  });
  await page.keyboard.press("Space");
  await expect
    .poll(async () => Number(await c.getAttribute("data-height")))
    .toBeGreaterThan(0);
  await page.keyboard.press("c");
  await expect(c).toHaveAttribute("data-camera", "First person");
  await page.keyboard.press("c");
  await expect(c).toHaveAttribute("data-camera", "Aerial");
  await page.keyboard.press("m");
  await expect(page.locator(".mapDialog .universityLogo")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.keyboard.press("m");
  await page.getByLabel("Guide to Block D", { exact: true }).click();
  await expect(page.locator(".radar .trail")).toHaveAttribute(
    "points",
    /0,7.*0,-91/,
  );
  await expect(page.locator(".guiding")).toContainText("98 m");
  await page.keyboard.press("e");
  await expect(page.getByLabel("Close information")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Paused", { exact: true })).toBeVisible();
  await page.getByLabel("Outdoor lighting").selectOption("Night");
  await page.getByLabel("Graphics").selectOption("Low");
  await page.getByRole("button", { name: "Resume" }).click();
  await page.keyboard.press("c");
  await expect(c).toHaveAttribute("data-camera", "Third person");
});
