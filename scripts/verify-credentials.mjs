import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const origin = process.env.PORTFOLIO_URL || "http://127.0.0.1:3000";
const manifest = JSON.parse(await readFile(new URL("../src/data/local-credentials.json", import.meta.url), "utf8"));
const expectedOrder = ["local-harisenin-ui-ux","local-dunia-coding-ui-ux","local-universitas-negeri-malang","local-iiice-2026-gold","local-garuda-hacks-7","local-international-student-summit","local-lintas-ormawa-lkti","local-lintas-ormawa-lkti-2","local-fesmaro-2025","local-1000x-innovation","local-geophoria-undiksha","local-techpioneers-2024","local-workshop-school-1","local-workshop-school-2","local-workshop-school-4","local-workshop-school-5","local-workshop-school-6","local-workshop-ai","local-workshop-game-development","local-workshop-robotics"];
const categories = [["Certifications", "certificate"], ["Achievements", "award"], ["Activities", "activity"]];
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : undefined), headless: true });
const errors = [];
await mkdir("artifacts", { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  const filters = page.locator(".credential-filters");
  const gallery = page.locator(".credential-gallery");
  const grid = page.locator(".credential-grid");
  const cards = page.locator(".credential-card");
  const dialog = page.locator(".credential-dialog[open]");
  const groupIndex = () => grid.getAttribute("data-group-index").then(Number);
  assert.deepEqual(await filters.locator("button").allTextContents(), categories.map(([label]) => label));
  assert.equal(await filters.locator('[aria-pressed="true"]').innerText(), "Certifications");
  assert.equal(await cards.count(), 2, "Two certification documents, without splitting the two-page PDF");

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [label, kind] of categories) {
      await filters.getByRole("button", { name: label, exact: true }).click();
      assert.equal(await groupIndex(), 0);
      const expected = manifest.credentials.filter(item => item.kind === kind).sort((a, b) => expectedOrder.indexOf(a.id) - expectedOrder.indexOf(b.id));
      const perGroup = 3;
      const groupCount = Math.ceil(expected.length / perGroup);
      const seen = [];
      for (let group = 0; group < groupCount; group++) {
        if (group > 0) await page.getByRole("button", { name: `Go to document group ${group + 1}`, exact: true }).click();
        assert((await cards.count()) <= perGroup, "At most three document cards per group");
        const groupIds = await cards.evaluateAll(elements => elements.map(element => element.dataset.documentId));
        seen.push(...groupIds);
        const boxes = await cards.evaluateAll(elements => elements.map(element => ({ x: element.getBoundingClientRect().x, y: element.getBoundingClientRect().y, width: element.getBoundingClientRect().width })));
        if (width === 1440 && boxes.length === perGroup) {
          assert(boxes.every(box => Math.abs(box.y - boxes[0].y) < 1), "Equally sized cards in one row");
          assert(boxes.every(box => Math.abs(box.width - boxes[0].width) < 1));
        }
        await cards.locator("img").evaluateAll(images => Promise.all(images.map(image => { image.loading = "eager"; return image.decode(); })));
        assert(await cards.locator(".credential-card-preview img").evaluateAll(images => images.every(image => getComputedStyle(image).objectFit === "contain")), "Covers are never cropped");

        if (width === 1440) {
          for (let n = 0; n < groupIds.length; n++) {
            const entry = expected.find(item => item.id === groupIds[n]);
            const button = cards.nth(n).getByRole("button");
            await button.click();
            await dialog.waitFor();
            const modal = await dialog.boundingBox();
            assert(modal.width <= 720 && Math.abs(modal.x + modal.width / 2 - width / 2) < 1, "Compact dialog is horizontally centered");
            assert(Math.abs(modal.y + modal.height / 2 - 500) < 1, "Dialog is vertically centered");
            assert.equal(await dialog.locator(".credential-detail-page").count(), entry.photos.length, "All PDF pages stay together in one detail dialog");
            assert.equal(await dialog.getByRole("link", { name: "Open original document" }).getAttribute("href"), entry.document);
            await dialog.locator("img").evaluateAll(images => Promise.all(images.map(async image => {
              image.loading = "eager";
              await image.decode();
              const box = image.getBoundingClientRect();
              if (Math.abs(box.width / box.height - image.naturalWidth / image.naturalHeight) > .02) throw new Error("Detail image is distorted");
            })));
            await page.keyboard.press("Escape");
            assert.equal(await button.evaluate(element => document.activeElement === element), true, "Focus returns to the document card");
          }
        }
      }
      assert.deepEqual(seen, expected.map(item => item.id), "Every document appears once, with no duplicate page cards");
      await gallery.focus();
      await page.keyboard.press("Home");
      assert.equal(await groupIndex(), 0);
      await page.keyboard.press("ArrowLeft");
      assert.equal(await groupIndex(), groupCount - 1);
      await page.keyboard.press("ArrowRight");
      assert.equal(await groupIndex(), 0);
      await page.keyboard.press("End");
      assert.equal(await groupIndex(), groupCount - 1);
      await page.keyboard.press("Home");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px: no overflow`);
      await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
      await page.locator("#sertifikat").screenshot({ path: `artifacts/credential-cards-${kind}-${width}.png`, style: ".reference-header, .skip-link { visibility: hidden; }" });
    }
    console.log(`PASS ${width}px: three-card groups, all 20 documents, filters, keyboard and full covers`);
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await filters.getByRole("button", { name: "Achievements", exact: true }).click();
  await page.getByRole("button", { name: "Next documents", exact: true }).click();
  assert.equal(await groupIndex(), 1);
  await page.getByRole("button", { name: "Previous documents", exact: true }).click();
  assert.equal(await groupIndex(), 0);
  await grid.scrollIntoViewIfNeeded();
  const box = await grid.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  assert.equal(await groupIndex(), 1);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  console.log("PASS arrows, mouse drag, all 21 detail pages, original links and focus restoration");

  const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  touch.on("pageerror", error => errors.push(error.message));
  await touch.goto(origin, { waitUntil: "networkidle" });
  await touch.locator(".credential-filters").getByRole("button", { name: "Achievements", exact: true }).click();
  await touch.locator(".credential-card-preview").first().scrollIntoViewIfNeeded();
  const cdp = await touch.context().newCDPSession(touch);
  const swipe = async direction => {
    const touchBox = await touch.locator(".credential-card-preview").first().boundingBox();
    const x = touchBox.x + touchBox.width / 2 + direction * 60;
    const y = touchBox.y + touchBox.height / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let step = 1; step <= 8; step++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - direction * step * 15, y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await swipe(1);
  await touch.waitForFunction(() => document.querySelector(".credential-grid")?.getAttribute("data-group-index") === "1");
  await swipe(-1);
  await touch.waitForFunction(() => document.querySelector(".credential-grid")?.getAttribute("data-group-index") === "0");
  assert.equal(await touch.locator("dialog[open]").count(), 0);
  console.log("PASS real touch swipes in both directions without accidental detail opening");
  assert.deepEqual(errors, [], "Browser errors");
} finally {
  await browser.close();
}
