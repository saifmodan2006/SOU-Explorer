import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    // GPU=1 uses this PC's graphics driver. The default renders in software, as CI does.
    launchOptions: {
      args: process.env.GPU
        ? ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=gl-egl"]
        : ["--enable-unsafe-swiftshader"],
    },
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
