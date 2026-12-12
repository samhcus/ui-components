import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromiumForTests } from "./resolve-browser.mjs";
const origin = process.argv[2] ?? "https://ui.samhc.us";
const browser = await chromiumForTests().launch({ headless: true });
try {
  for (const [name, width, dark] of [["desktop",1440,false],["phone",390,false],["narrow",320,false],["dark",390,true]]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    try {
      const page = await context.newPage(); const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const response = await context.request.get(`${origin}/api/site-template/manifest`); assert.equal(response.status(),200);
      const manifest = await response.json();
      assert.equal(manifest.source.commit,"247c600bb163d3275cead23e6629cb25ccf78335");
      await page.goto(`${origin}/templates/personal-site`, { waitUntil:"domcontentloaded" });
      await page.locator(".template-code-region pre").waitFor();
      if (dark) await page.getByRole("button", {name:"Toggle library theme"}).click();
      const iframe = page.locator('iframe[title="Complete personal site interactive preview"]');
      const previewOrigin = new URL(await iframe.getAttribute("src")).origin;
      assert.notEqual(previewOrigin, new URL(origin).origin, "Full site must have a distinct origin");
      const frame = page.frameLocator('iframe[title="Complete personal site interactive preview"]');
      await frame.locator("#mh-page").waitFor();
      await frame.getByRole("button", { name:"Toggle light and dark mode", exact:true }).waitFor();
      const actualFrame = page.frames().find(item => item.url().startsWith(previewOrigin));
      assert(await actualFrame.evaluate(() => { try { void parent.document; return false; } catch (error) { return error.name === "SecurityError"; } }), "Origin policy isolates parent document");
      await iframe.evaluate(el => el.scrollIntoView({ block: "center" }));
      const before = await page.evaluate(() => document.documentElement.className);
      await frame.getByRole("button", {name:"Toggle light and dark mode", exact:true}).click();
      assert.equal(await page.evaluate(() => document.documentElement.className),before);
      await frame.locator('#writing a[href="/writing/human-in-the-loop"]').click();
      await frame.locator("[data-human-post] h1").waitFor();
      await actualFrame.locator("[data-human-ink][data-ready]").waitFor();
      await actualFrame.locator('[data-overlay="close"]').evaluate(el => el.scrollTop = 800);
      assert(await actualFrame.locator('[data-overlay="close"]').evaluate(el => el.scrollTop) > 500);
      await actualFrame.locator('[data-overlay="close"]').press("Escape");
      await frame.locator("[data-human-post]").waitFor({state:"detached"});
      await page.getByRole("button",{name:"Reload preview",exact:true}).click();
      await frame.locator("#writing").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.className),before);
      const search = page.getByRole("textbox",{name:"Search site components"});
      await search.fill("no such component 82379"); await page.getByText("No matching components.").waitFor();
      await page.getByRole("button",{name:"Clear search",exact:true}).click();
      assert.equal(await page.locator(".template-inventory li").count(),manifest.componentCount);
      await page.locator('.template-inventory button').filter({hasText:"ui/button.tsx"}).click();
      await page.locator(".template-code-region pre").filter({hasText:'@base-ui/react'}).waitFor();
      const displayed = await page.locator(".template-code-region code").textContent();
      await page.getByRole("button",{name:"Copy file",exact:true}).click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()),displayed);
      const zip = await context.request.get(`${origin}/api/site-template/download?component=ui--button`);
      assert.equal(zip.status(),200); const bytes = await zip.body(); assert.equal(bytes.readUInt32LE(0),0x04034b50);
      assert(bytes.length < 1048576, "Simple button packages must not contain unrelated site videos");
      const select = page.getByRole("combobox",{name:"Source file"});
      await select.selectOption("public/oneko.png"); await page.locator('.template-binary img').waitFor();
      assert(await page.getByRole("button",{name:"Copy file",exact:true}).isDisabled());
      await page.goBack(); await page.locator(".template-code-region pre").waitFor();
      assert.equal(await select.inputValue(),"components/ui/button.tsx");
      const geometry = await page.locator('.template-setup p').evaluateAll(els => els.map(el => ({width:el.getBoundingClientRect().width,right:el.getBoundingClientRect().right,host:el.closest('.site-template').getBoundingClientRect().right})));
      assert(geometry.every(item => item.right <= item.host + 1), "Setup prose must wrap inside the actual page");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors,[]);
      if (name === "desktop") {
        for (const path of ["../package.json",".env","/etc/passwd","public/writing/crisis-governance/crisis-governance.pdf"]) assert.equal((await context.request.get(`${origin}/api/site-template/file?path=${encodeURIComponent(path)}`)).status(),404);
        if (process.argv.includes("--full-download")) {
          const full = await context.request.get(new URL(manifest.archive.path,origin).href);assert.equal(full.status(),200);
          assert.equal(createHash("sha256").update(await full.body()).digest("hex"),manifest.archive.sha256);
        }
      }
      console.log(`${name}: PASS — isolated full site, reading, source/copy, component ZIP, assets, navigation and responsive setup`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
