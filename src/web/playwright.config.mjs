import { defineConfig } from "@playwright/test";
const url = "http://127.0.0.1:3187";
export default defineConfig({
  testMatch: "**/*.spec.mjs",
  use: { baseURL: url, channel: "chrome" },
  webServer: { command: "npm run start -- -H 127.0.0.1 -p 3187", url },
});
