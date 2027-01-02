import { test, expect } from "@playwright/test";
import { scenes, entries } from "../src/directory";
test.beforeEach(async ({ page }) => {
  await page.route("https://virtualtour.silveroakuni.ac.in/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "Official tour test frame",
    }),
  );
  page.on("pageerror", (e) => {
    throw e;
  });
});
test("published scene index", () => {
  expect(scenes).toHaveLength(78);
  expect(new Set(entries.map((e) => e.name)).size).toBe(entries.length);
});
test("directory and tour keyboard controls", async ({ page }) => {
  await page.goto("/");
  const logo = page.locator("header .universityLogo");
  await expect(logo).toHaveAttribute("src", "./silver-oak.svg");
  await expect(logo).toHaveJSProperty("complete", true);
  expect(
    await logo.evaluate((image: HTMLImageElement) => image.naturalWidth),
  ).toBeGreaterThan(0);
  await page.getByText("360° Tour").click();
  await expect(logo).toBeVisible();
  const frame = page.locator("iframe");
  await expect(frame).toHaveAttribute("src", /Main%20Gate$/);
  await page.keyboard.press("w");
  await expect(frame).toHaveAttribute("src", /Central%20Area%2FBlock%20E/);
  await page.getByLabel("Search directory").click();
  await expect(page.locator("dialog .universityLogo")).toHaveAttribute(
    "src",
    "./silver-oak.svg",
  );
  await page.getByRole("button", { name: "Resources", exact: true }).click();
  await page.getByPlaceholder("Search the directory").fill("Library");
  await page.locator(".results button").last().click();
  await page.getByText("Visit in 360°").click();
  await expect(frame).toHaveAttribute("src", /Library$/);
  await page.getByLabel("Exit explorer").click();
  await expect(page.locator("h1")).toBeVisible();
});
test("3D, zoom and map", async ({ page }) => {
  await page.goto("/");
  await page.getByText("3D Overview").click();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });
  await expect(page.locator(".load")).toHaveCount(0, { timeout: 20000 });
  const c = page.locator("canvas"),
    first = await c.screenshot();
  await page.getByLabel("Zoom in").click();
  expect((await c.screenshot()).equals(first)).toBe(false);
  await page.getByLabel("Reset camera").click();
  const stats = await page.evaluate(async () => {
    let t = performance.now();
    for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
    return {
      ms20frames: performance.now() - t,
      heapMB: (performance as any).memory?.usedJSHeapSize / 1048576,
    };
  });
  console.log(stats);
  await page.getByText("2D Map").click();
  await expect(page.locator(".map path")).toHaveCount(187);
  await page.getByLabel("Switch building dataset").click();
  await expect(page.locator(".map path")).toHaveCount(144);
  await expect(page.locator(".map path[id^=osm-]")).toHaveCount(15);
  await expect(page.locator(".map path[stroke='#c48863']")).toHaveCount(5);
  await page.getByLabel("Zoom in").click();
  await expect(page.locator(".map>g")).toHaveAttribute("transform", /1.25/);
  await page.getByLabel("Reset map").click();
});
test("no WebGL and touch", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await page.route("https://virtualtour.silveroakuni.ac.in/**", (r) =>
    r.fulfill({ body: "tour" }),
  );
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    }),
  );
  await page.goto("/");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  const support = page.getByRole("region", { name: "Support the project" });
  await expect(
    support.getByRole("link", { name: "Buy Me a Coffee" }),
  ).toHaveAttribute("href", "https://buymeacoffee.com/devbysaif");
  await expect(
    support.getByRole("link", { name: "Buy Me a Chai" }),
  ).toHaveAttribute("href", "https://www.buymeachai.in/saifmodan000");
  await support.getByRole("button", { name: "Close support options" }).tap();
  await expect(support).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Explore Campus" }),
  ).toBeFocused();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Explore Campus" }),
  ).toBeVisible();
  await expect(support).toHaveCount(0);
  await page.getByText("3D Overview").tap();
  await expect(page.locator(".warning")).toBeVisible();
  await page.getByLabel("Zoom in").tap();
  await expect(page.locator(".map>g")).toHaveAttribute("transform", /1.25/);
  await page.getByText("360° Tour").tap();
  await page.getByLabel("Next panorama").tap();
  await expect(page.locator("iframe")).toHaveAttribute("src", /Block%20E/);
  await page.close();
});
