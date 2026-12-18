// Optional Playwright verification, against local HTTP or a published Pages URL.
// Usage: node tests/browser-smoke.mjs http://localhost:8000/
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.argv[2] || "http://localhost:8000/");
if (!base.pathname.endsWith("/")) base.pathname += "/";
const browser = await chromium.launch({ headless: true });
const pages = ["index.html","veyra/index.html",
  "forma/index.html", "forma/catalog.html", "forma/cart.html",
  "orbita/index.html", "orbita/objects.html", "orbita/visit.html"];
let checks = 0;
const errors = [];
try {
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => {
      if (response.status() >= 400 && response.url().startsWith(base.origin)) errors.push(response.status() + " " + response.url());
    });
    for (const path of pages) {
      const response = await page.goto(new URL(path, base).href);
      assert.ok(response?.ok(), path);
      assert.ok(await page.locator("h1").first().isVisible(), path);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Overflow " + path + " " + width);
      assert.deepEqual(await page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.getAttribute("src")).map(i => i.src)), []);
      checks++;
    }
    await page.goto(new URL("veyra/index.html", base).href);
    await page.locator('[data-material=metal]').click();
    assert.equal(await page.locator('.material-view').getAttribute('data-focused'), 'metal');
    await page.locator('.light-choice[data-light=cool]').click();
    assert.equal(await page.locator('.stage').getAttribute('data-light'), 'cool');
    await page.locator('#reset').click();
    assert.equal(await page.locator('.stage').getAttribute('data-light'), 'warm');
    await page.goto(new URL("forma/catalog.html", base).href);
    await page.locator("[data-add=arc]").click();
    await page.goto(new URL("forma/cart.html", base).href);
    assert.notEqual((await page.locator("#total").textContent()).trim(), "0 ₸");
    await page.locator('[data-action="remove"]').first().click();
    assert.equal((await page.locator("#total").textContent()).trim(), "0 ₸");
    await page.goto(new URL("orbita/index.html", base).href);
    await page.locator("button[data-mode=sphere]").click();
    assert.equal(await page.locator("button[data-mode=sphere]").getAttribute("aria-pressed"), "true");
    await context.close();
    console.log("PASS", width, "all pages and functional checks");
  }
  assert.deepEqual(errors, []);
  console.log("PASS " + checks + " responsive page checks");
} finally {
  await browser.close();
}
