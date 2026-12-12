import { chromiumForTests } from "./resolve-browser.mjs";
import { checkUILibrary } from "./ui-library.browser.mjs";
const browser = await chromiumForTests().launch({ headless: true });
try { console.log(JSON.stringify(await checkUILibrary(browser, process.argv[2] ?? "https://ui.samhc.us", "/"))); }
finally { await browser.close(); }
