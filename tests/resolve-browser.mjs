import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(import.meta.url);
export function chromiumForTests() {
  const candidates = process.env.PLAYWRIGHT_MODULE ? [process.env.PLAYWRIGHT_MODULE] : ["playwright", "@playwright/test", "playwright-core", path.resolve(path.dirname(process.execPath), "../lib/node_modules/@playwright/cli/node_modules/playwright-core")];
  for (const candidate of candidates) { try { return require(candidate).chromium; } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; } }
  throw new Error("Set PLAYWRIGHT_MODULE to an installed Playwright module.");
}
