import { test, expect } from "@playwright/test";
import { scenes } from "../src/directory";
test.skip(!process.env.LIVE, "Opt in to university network requests");
test("tour still publishes every indexed scene", async ({ page }) => {
  const labels = page.waitForResponse(
    (r) => r.url().includes("locale/en.txt") && r.ok(),
  );
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^360° Tour/ }).click();
  const list = (await (await labels).text())
    .split("\n")
    .filter((l) => /^(panorama|video).*label/i.test(l))
    .map((l) => l.split("=")[1].trim());
  expect(scenes.map((s) => s.name).sort()).toEqual(list.sort());
  await expect(
    page.frameLocator("iframe").getByText("Academics", { exact: true }).first(),
  ).toBeVisible({ timeout: 25000 });
});
