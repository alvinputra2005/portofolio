import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const url = process.env.PREVIEW_URL || "http://127.0.0.1:3196";
const preview = process.env.PREVIEW_URL ? null : spawn(process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3196"],
  { stdio: "ignore", windowsHide: true });
const stageSelector = "#tentang figure";
let browser;

try {
  for (let attempt = 0; attempt < 40; attempt++) {
    try { if ((await fetch(url)).ok) break; } catch { /* Wait for the owned preview. */ }
    if (attempt === 39) throw new Error("Physics preview did not start");
    await delay(150);
  }
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_PATH || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : undefined),
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(url, { waitUntil: "networkidle" });
  const stage = page.locator(stageSelector);
  const card = stage.locator("button");
  assert.equal(await stage.locator("canvas").count(), 0, "The 3D renderer is deferred until About");
  const frames = await stage.evaluate(element => {
    const card = element.querySelector("button");
    const anchor = card.previousElementSibling;
    const samples = [];
    const start = performance.now();
    let ready;
    element.scrollIntoView({ block: "center", behavior: "instant" });
    return new Promise(resolve => requestAnimationFrame(function sample(time) {
      if (element.dataset.lanyardRenderer === "physics") {
        ready ??= time;
        const transform = new DOMMatrixReadOnly(getComputedStyle(card).transform);
        const hook = anchor.getBoundingClientRect();
        const bounds = element.getBoundingClientRect();
        samples.push({ y: transform.f, pitch: transform.m22, hookX: hook.left - bounds.left, hookY: hook.top - bounds.top });
      }
      if (time - start < 16000 && (ready === undefined || time - ready < 3400)) requestAnimationFrame(sample);
      else resolve(samples);
    }));
  });
  assert(frames.length > 12, "Rapier and WebGL start in the About section");
  assert(frames.some(frame => frame.y < -100 && frame.pitch < -.5), "The card starts inverted above the hook");
  assert(frames.some(frame => frame.y > -35 && frame.pitch > .65), "The card drops and rotates upright");
  assert(frames.every(frame => Math.abs(frame.hookX - frames[0].hookX) < .5 && Math.abs(frame.hookY - frames[0].hookY) < .5), "The hook remains fixed");
  assert.equal(await stage.locator("canvas").count(), 1);
  assert.equal(await stage.locator("svg").count(), 0, "Only the 3D straps are drawn");
  console.log("PASS: deferred WebGL, inverted drop, upright card and fixed hook");

  const bounds = await card.boundingBox();
  const point = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 46, point.y + 42, { steps: 12 });
  await page.waitForFunction(({ sel, x, y }) => {
    const box = document.querySelector(sel + " button").getBoundingClientRect();
    return box.x > x + 20 && box.y > y + 16;
  }, { sel: stageSelector, x: bounds.x, y: bounds.y });
  const held = await card.boundingBox();
  await page.mouse.up();
  await page.waitForFunction(({ sel, y }) => Math.abs(document.querySelector(sel + " button").getBoundingClientRect().y - y) > 10, { sel: stageSelector, y: held.y });
  await card.focus();
  await page.keyboard.press("Escape");
  await page.waitForFunction(sel => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(document.querySelector(sel + " button")).transform);
    return Math.abs(matrix.e) < 5 && Math.abs(matrix.f) < 6;
  }, stageSelector);
  assert.deepEqual(errors, []);
  console.log("PASS: pointer-controlled rigid body, release to physics and keyboard reset");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(sel => {
    const stage = document.querySelector(sel);
    return stage.dataset.lanyardRenderer === "2d" && getComputedStyle(stage.querySelector("button")).opacity === "1";
  }, stageSelector);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(sel => document.querySelector(sel).dataset.lanyardRenderer === "physics", stageSelector);
  const resumed = await card.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).f);
  assert(Math.abs(resumed) < 10, "Changing motion preferences does not replay the drop");

  const resting = await card.boundingBox();
  const grip = { x: resting.x + resting.width / 2, y: resting.y + resting.height / 2 };
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  await page.mouse.move(grip.x + 230, grip.y + 240, { steps: 12 });
  await page.waitForFunction(sel => document.querySelector(sel + " button").dataset.dragging === "true", stageSelector);
  await delay(1200);
  const stageBounds = await stage.boundingBox();
  const strapClip = { x: Math.round(stageBounds.x + stageBounds.width / 2 - 92), y: Math.round(stageBounds.y), width: 184, height: 138 };
  async function strapPixels() {
    return sharp(await page.screenshot({ clip: strapClip })).greyscale().raw().toBuffer();
  }
  const atLimit = await card.boundingBox();
  const firstStrap = await strapPixels();
  await page.mouse.move(grip.x + 255, grip.y + 265, { steps: 5 });
  await delay(180);
  const lastStrap = await strapPixels();
  const beyondLimit = await card.boundingBox();
  assert(Math.hypot(atLimit.x - beyondLimit.x, atLimit.y - beyondLimit.y) < .7, "Card stays steady at maximum tension");
  const shiftedPixels = firstStrap.reduce((count, value, i) => count + Number(Math.abs(value - lastStrap[i]) > 18), 0);
  assert(shiftedPixels < 100, `Strap stays stable at maximum tension (${shiftedPixels} shifting pixels)`);
  await page.mouse.up();
  console.log("PASS: maximum drag stays stable on both the card and the rendered strap");

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await mobile.goto(url, { waitUntil: "networkidle" });
  const mobileStage = mobile.locator(stageSelector);
  await mobileStage.scrollIntoViewIfNeeded();
  await mobile.waitForFunction(sel => document.querySelector(sel).dataset.lanyardRenderer === "physics", stageSelector, { timeout: 18000 });
  await mobile.waitForFunction(sel => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(document.querySelector(sel + " button")).transform);
    return matrix.f > -25 && matrix.m22 > .9;
  }, stageSelector);
  const mobileBounds = await mobileStage.locator("button").boundingBox();
  const touch = { x: mobileBounds.x + mobileBounds.width / 2, y: mobileBounds.y + mobileBounds.height / 2 };
  const scroll = await mobile.evaluate(() => scrollY);
  const client = await mobile.context().newCDPSession(mobile);
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touch] });
  for (let step = 1; step <= 9; step++) {
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: touch.x + step * 2, y: touch.y + step * 5 }] });
  }
  await mobile.waitForFunction(({ sel, y }) => document.querySelector(sel + " button").getBoundingClientRect().y > y + 18, { sel: stageSelector, y: mobileBounds.y });
  assert(Math.abs(await mobile.evaluate(() => scrollY) - scroll) < 2);
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert.equal(await mobileStage.locator("button").getAttribute("data-dragging"), "false");
  console.log("PASS: touch moves the simulated card without scrolling the page");
} finally {
  if (browser) await browser.close();
  preview?.kill();
}
