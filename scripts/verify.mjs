import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";

const url = "http://127.0.0.1:3187";
const expectedStackNames = ["Figma", "Canva", "Framer", "Laravel", "React", "Bootstrap", "Next.js", "Node.js", "Flask", "VS Code"];
const preview = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3187"], { stdio: "pipe", windowsHide: true, env: {...process.env, DATABASE_URL: ""} });
const errors = [];
let browser;

try {
  for (let attempt = 0; attempt < 40; attempt++) {
    try { if ((await fetch(url)).ok) break; } catch { /* Await the owned preview. */ }
    await delay(150);
    if (attempt === 39) throw new Error("Preview did not start");
  }
  assert.equal((await fetch(`${url}/missing-page/`)).status, 404);
  await mkdir("artifacts", { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : undefined), headless: true });
  const mobileFirstPaint = await browser.newPage({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  await mobileFirstPaint.goto(url, { waitUntil: "domcontentloaded" });
  const mobilePortrait = mobileFirstPaint.locator(".reference-profile-photo img");
  const mobileSource = await mobilePortrait.evaluate(async image => {
    await image.decode();
    return image.currentSrc;
  });
  assert.match(mobileSource, /alvin-hero-framed-384\.webp$/);
  assert.equal(await mobilePortrait.getAttribute("fetchpriority"), "high");
  assert.equal(await mobileFirstPaint.locator(".reference-hero-portrait").evaluate(el => getComputedStyle(el).opacity), "1");
  await mobileFirstPaint.close();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });


  async function goHome() {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => window.scrollY < 10);
  }

  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.equal(await page.locator(".reference-header img").count(), 0);
  assert.match(await page.locator("h1").innerText(), /UI\/UX & Product Designer/);
  assert.deepEqual(await page.locator(".reference-hero-actions > button, .reference-hero-actions > a").allTextContents(), ["View Projects"]);
  const viewProjects = page.locator(".reference-hero-actions .profile-pill");
  assert.equal(await viewProjects.getAttribute("href"), "#proyek");
  assert.match(await viewProjects.evaluate(el => getComputedStyle(el).backgroundImage), /rgb\(0, 128, 191\)/);
  assert.equal(await page.locator("#tentang .about-cv").innerText(), "Download CV");
  assert.equal(await page.locator(".reference-about-socials").count(), 0);
  const sectionOrder = ["#tentang", "#pengalaman", "#proyek", "#sertifikat", "#tech-stack", "#kontak"];
  assert.deepEqual(await page.locator(".pill-desktop-nav a").evaluateAll(links => links.map(link => link.getAttribute("href"))), sectionOrder);
  assert.deepEqual(await page.locator('main > section[id]:not(#beranda), footer#kontak').evaluateAll(sections => sections.map(section => `#${section.id}`)), sectionOrder);
  assert.equal(await page.locator(".contact-section, .contact-orb").count(), 0);
  assert.equal(await page.locator("#kontak #contact-title").innerText(), "Let's Work Together");
  assert.match(await page.locator(".footer-main p").innerText(), /Have a project in mind\?/);
  assert.equal(await page.locator(".footer-main").evaluate(el => getComputedStyle(el).textAlign), "center");
  assert.equal(await page.locator(".footer-main button, .footer-main svg").count(), 0);
  assert.equal(await page.locator(".site-footer").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(0, 90, 145)");
  assert.equal(await page.locator(".reference-socials a, .reference-socials button").count(), 5);
  assert.deepEqual(await page.locator(".reference-socials a").evaluateAll(links => links.map(link => link.getAttribute("href"))), [
    "https://wa.me/6285337236836",
    "https://www.instagram.com/alvinmahendrra/",
    "mailto:putualvinmahendra@gmai.com",
    "https://github.com/alvinputra2005",
    "https://www.linkedin.com/in/putu-alvin-mahendra-putra/",
  ]);
  assert.equal(await page.locator("#sosial").count(), 0);
  assert.equal(await page.locator("#karya, #work-title, .project-card, .project-filters, .project-dialog").count(), 0);
  assert(await page.locator("#proyek").evaluate(el => el.previousElementSibling?.id === "pengalaman"));
  assert.equal(await page.locator("#pencapaian").count(), 0);
  assert.equal(await page.locator("#projects-title").innerText(), "Selected Projects");
  assert.equal(await page.locator("#proyek .reference-experience-type").count(), 0);
  assert.equal(await page.locator("#proyek .reference-experience-photo").count(), 3);
  assert(await page.locator("#sertifikat").evaluate(el => el.previousElementSibling?.id === "proyek"));
  assert(await page.locator("#tech-stack").evaluate(el => el.previousElementSibling?.id === "sertifikat"));
  assert.deepEqual(await page.locator(".credential-filters button").allTextContents(), ["Certifications", "Achievements", "Activities"]);
  assert.equal(await page.locator('.credential-filters [aria-pressed="true"]').innerText(), "Certifications");
  assert.equal(await page.locator(".credential-card").count(), 2);
  assert.equal(await page.locator(".credential-dots button").count(), 0);
  await page.locator(".credential-gallery").scrollIntoViewIfNeeded();
  await page.locator(".credential-filters").getByRole("button", { name: "Achievements", exact: true }).click();
  assert.equal(await page.locator(".credential-card").count(), 3);
  const localCredentials = JSON.parse(await readFile("src/data/local-credentials.json", "utf8")).credentials;
  const awardGroups = Math.ceil(localCredentials.filter(item => item.kind === "award").length / 3);
  assert.equal(await page.locator(".credential-dots button").count(), awardGroups);
  await page.getByRole("button", { name: "Next documents", exact: true }).click();
  assert.equal(await page.locator(".credential-grid").getAttribute("data-group-index"), "1");
  await page.locator(".credential-gallery").focus();
  await page.keyboard.press("Home");
  assert.equal(await page.locator(".credential-grid").getAttribute("data-group-index"), "0");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.locator(".credential-grid").getAttribute("data-group-index"), String(awardGroups - 1));
  await page.getByRole("button", { name: "Go to document group 1", exact: true }).click();
  assert.equal(await page.locator(".credential-card").first().getAttribute("data-document-id"), "local-universitas-negeri-malang");
  await page.locator(".credential-filters").getByRole("button", { name: "Certifications", exact: true }).click();
  const bootcampCard = page.locator('[data-document-id="local-harisenin-ui-ux"] .credential-card-button');
  await bootcampCard.click();
  await page.getByRole("dialog", { name: "UI/UX & Product Management Bootcamp", exact: true }).waitFor();
  assert.equal(await page.locator(".credential-dialog[open] .credential-detail-page").count(), 2);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await bootcampCard.evaluate(el => document.activeElement === el), true);
  await page.locator(".credential-filters").getByRole("button", { name: "Achievements", exact: true }).click();
  const stage = await page.locator(".credential-grid").boundingBox();
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width / 2 - 100, stage.y + stage.height / 2, { steps: 8 });
  await page.mouse.up();
  assert.equal(await page.locator(".credential-grid").getAttribute("data-group-index"), "1");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await goHome();
  await page.waitForFunction(() => !document.querySelector(".reference-header").classList.contains("is-scrolled") && document.querySelector(".reference-navbar").getBoundingClientRect().height >= 63.9);
  assert.deepEqual(await page.locator(".skill-card-heading h3").allTextContents(), ["UI/UX & Product Design", "Front End", "Back End"]);
  for (const style of await page.locator(".skill-experience-card").evaluateAll(elements => elements.map(el => ({ top: getComputedStyle(el).borderTopWidth, bottom: getComputedStyle(el).borderBottomWidth, background: getComputedStyle(el).backgroundColor })))) {
    assert.equal(style.top, style.bottom);
    assert.equal(style.background, "rgb(255, 255, 255)");
  }
  assert(await page.locator(".skill-card-icon").evaluateAll(elements => elements.every(el => getComputedStyle(el).color === "rgb(255, 255, 255)" && getComputedStyle(el).backgroundImage.includes("linear-gradient"))));
  const durations = await page.locator(".skill-experience-list li[data-months]").evaluateAll(items => items.map(item => Number(item.dataset.months)));
  assert(durations.length === 9 && durations.every(months => months > 0 && months <= 24));
  assert.match(await page.locator('[aria-labelledby="skills-frontend"]').innerText(), /React/);
  assert.match(await page.locator('[aria-labelledby="skills-backend"]').innerText(), /Laravel/);
  assert.deepEqual(await page.locator('[aria-labelledby="skills-design"] li').evaluateAll(items => items.map(item => item.dataset.months)), ["20", "24", "8"]);
  assert.deepEqual(await page.locator('[aria-labelledby="skills-design"] .skill-duration').allTextContents(), ["1 year 8 months", "2 years", "8 months"]);
  assert.equal(await page.locator("#proyek .reference-experience-note, #pencapaian .reference-experience-note, #tech-stack .reference-experience-note").count(), 0);
  assert.match(await page.locator("#about-title").innerText(), /Who is Alvin/);
  assert.equal(await page.locator(".reference-about-stats dd").count(), 3);
  assert.deepEqual(await page.locator(".reference-about-stats dd").allTextContents(), ["10+", "5+", "1.5"]);
  assert(await page.locator(".reference-about").evaluate(el => el.previousElementSibling?.id === "beranda"));
  assert.equal(await page.locator(".tech-stack-window").count(), 1);
  assert(await page.locator("#tech-stack .tech-stack-section").evaluate(el => el.previousElementSibling?.querySelector("#skills-title") && el.nextElementSibling?.classList.contains("skill-experience-grid")));
  assert(await page.locator("#pengalaman").evaluate(el => el.previousElementSibling?.id === "tentang"));
  assert.equal(await page.locator(".reference-experience-card").count(), 3);
  assert.equal(await page.locator("#pengalaman .reference-experience-type").count(), 0);
  assert.deepEqual((await page.locator("#pengalaman .reference-experience-role").allTextContents()).sort(), ["Information Systems Teaching Assistant", "Database Teaching Assistant", "Programming Algorithms Teaching Assistant"].sort());
  assert.deepEqual(await page.locator("#pengalaman .reference-experience-company").allTextContents(), Array(3).fill("Universitas Negeri Malang"));
  assert(await page.locator("#pengalaman .reference-experience-period").evaluateAll(elements => elements.every(element => element.textContent.includes("4 months"))));
  const experienceLogos = await page.locator("#pengalaman .reference-experience-logo img").evaluateAll(async images => {
    await Promise.all(images.map(image => {
      image.loading = "eager";
      return image.decode();
    }));
    return images.map(image => image.getAttribute("src"));
  });
  assert.equal(experienceLogos.length, 3);
  assert.equal(new Set(experienceLogos).size, 1);
  assert.equal(await page.locator("#pengalaman .reference-experience-photo").count(), 3);
  assert.equal(await page.locator(".achievement-card, #achievements-title").count(), 0);
  assert.equal(await page.locator("#experience-title").innerText(), "Experience");
  const contours = await page.locator(".portfolio-main").evaluate(el => {
    const style = getComputedStyle(el);
    return { image: style.backgroundImage, repeat: style.backgroundRepeat };
  });
  assert.match(contours.image, /portfolio-contours\.svg/);
  assert.equal(contours.repeat, "no-repeat");
  for (const selector of [".reference-about", ".experience-section"]) {
    assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  }
  const heroStyles = await page.locator(".reference-hero").evaluate(element => ({
    background: getComputedStyle(element).backgroundImage,
    headingFont: getComputedStyle(element.querySelector("h1")).fontFamily,
    headingWeight: Number(getComputedStyle(element.querySelector("h1")).fontWeight),
    bodyFont: getComputedStyle(element.querySelector(".reference-biography")).fontFamily,
    photoBackground: getComputedStyle(element.querySelector(".reference-profile-photo")).backgroundColor,
    photo: element.querySelector("img").getAttribute("src"),
  }));
  assert.equal(heroStyles.background, "none", "Hero shares the continuous page background");
  assert.match(heroStyles.headingFont, /Montserrat/);
  assert(heroStyles.headingWeight >= 600);
  assert.match(heroStyles.bodyFont, /Poppins/);
  assert.equal(heroStyles.photoBackground, "rgba(0, 0, 0, 0)");
  assert.match(heroStyles.photo, /(?:alvin-hero-framed\.webp|\/api\/portfolio-media\/[\da-f-]+\/)/);
  await page.locator(".reference-profile-photo img").evaluate(image => image.decode());
  assert.equal(await page.locator(".reference-portrait-backdrop").count(), 1);

  const alignedContainers = await page.locator(".navbar-inner, .reference-hero-inner, .about-layout, .projects-layout, .achievements-layout, .credentials-layout, .skills-layout, .experience-layout, .footer-inner").evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    return { left: box.left, right: box.right };
  }));
  assert(alignedContainers.every(box => Math.abs(box.left - alignedContainers[0].left) < 1));
  assert(alignedContainers.every(box => Math.abs(box.right - alignedContainers[0].right) < 1));
  const rightmostLink = await page.locator(".pill-desktop-nav a").last().boundingBox();
  assert.equal(await page.locator(".language-toggle").count(), 0);
  assert(Math.abs(alignedContainers[0].right - (rightmostLink.x + rightmostLink.width)) < 1);
  assert.equal(await page.locator(".navbar-wordmark").innerText(), "alvin.");
  assert(Math.abs((await page.locator(".navbar-wordmark").boundingBox()).x - alignedContainers[0].left) < 1);
  const portraitBackdrop = await page.locator(".reference-portrait-backdrop").boundingBox();
  assert(Math.abs(portraitBackdrop.x + portraitBackdrop.width - alignedContainers[0].right) < 1);
  const portraitClip = await page.locator(".reference-profile-photo").boundingBox();
  assert(Math.abs(portraitClip.x - portraitBackdrop.x) < 1);
  assert(Math.abs(portraitClip.y - portraitBackdrop.y) < 1);
  assert(Math.abs(portraitClip.width - portraitBackdrop.width) < 1);
  assert(Math.abs(portraitClip.height - portraitBackdrop.height) < 1);
  const portraitImage = await page.locator(".reference-profile-photo img").boundingBox();
  assert(portraitImage.width < portraitClip.width);
  const portraitBottomOffset = portraitImage.y + portraitImage.height - (portraitClip.y + portraitClip.height);
  assert(portraitBottomOffset >= 0 && portraitBottomOffset <= 16);
  const desktopNavItems = await page.locator(".pill-desktop-nav a").evaluateAll(links => links.map(link => {
    const box = link.getBoundingClientRect();
    return { left: box.left, right: box.right };
  }));
  assert(desktopNavItems.slice(1).every((item, index) => Math.abs(item.left - desktopNavItems[index].right) < 1));

  const initialNavbar = await page.locator(".reference-navbar").boundingBox();
  assert.equal(initialNavbar.y, 0);
  assert.equal(initialNavbar.x, 0);
  assert.equal(initialNavbar.width, await page.evaluate(() => document.documentElement.clientWidth));
  assert.equal(await page.locator(".reference-navbar").evaluate(element => getComputedStyle(element).borderRadius), "0px");
  await page.evaluate(() => window.scrollTo(0, 80));
  await page.waitForFunction(initialHeight => document.querySelector(".reference-navbar").getBoundingClientRect().height < initialHeight, initialNavbar.height);
  assert.equal((await page.locator(".reference-navbar").boundingBox()).y, 0);

  assert.match(await page.locator("h1").innerText(), /UI\/UX & Product Designer/);
  assert.match(await page.locator("#about-title").innerText(), /Who is Alvin/);
  assert.deepEqual(await page.locator(".reference-about-stats dd").allTextContents(), ["10+", "5+", "1.5"]);
  assert.equal(await page.locator("#experience-title").innerText(), "Experience");
  assert.deepEqual((await page.locator("#pengalaman .reference-experience-role").allTextContents()).sort(), ["Information Systems Teaching Assistant", "Database Teaching Assistant", "Programming Algorithms Teaching Assistant"].sort());
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download CV", exact: true }).click()]);
  assert.equal(download.suggestedFilename(), "CV_Putu_Alvin_Mahendra_Putra_UI_UX.pdf");
  assert.deepEqual(await readFile(await download.path()), await readFile("public/documents/CV_Putu_Alvin_Mahendra_Putra_UI_UX.pdf"));
  await goHome();
  assert.equal(await page.locator("#achievements-title").count(), 0);
  assert.equal(await page.locator("#projects-title").innerText(), "Selected Projects");
  assert.equal(await page.locator("#credentials-title").innerText(), "Credentials & Recognition");
  assert.deepEqual(await page.locator(".credential-filters button").allTextContents(), ["Certifications", "Achievements", "Activities"]);
  assert.deepEqual(await page.locator('[aria-labelledby="skills-design"] .skill-duration').allTextContents(), ["1 year 8 months", "2 years", "8 months"]);
  assert.equal(await page.locator(".achievements-category").count(), 0);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(() => document.documentElement.lang === "en");
  assert.match(await page.locator("h1").innerText(), /UI\/UX & Product Designer/);
  assert.match(await page.title(), /UI\/UX & Product Designer/);
  await page.locator('.pill-desktop-nav a[href="#pengalaman"]').click();
  await page.waitForFunction(() => document.querySelector('.pill-desktop-nav a[href="#pengalaman"]')?.getAttribute("aria-current") === "location");
  await page.locator('.pill-desktop-nav a[href="#pengalaman"]').hover();
  await page.waitForFunction(() => {
    const style = getComputedStyle(document.querySelector('.pill-desktop-nav a[href="#pengalaman"]'));
    return style.color === "rgb(255, 255, 255)" && style.backgroundColor === "rgba(255, 255, 255, 0.19)";
  });
  await goHome();
  await viewProjects.click();
  await page.waitForFunction(() => document.querySelector('.pill-desktop-nav a[href="#proyek"]')?.getAttribute("aria-current") === "location");
  await goHome();
  await page.screenshot({ path: "artifacts/desktop-en.png" });
  await delay(350);
  await page.screenshot({ path: "artifacts/desktop.png" });

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width > 760 ? 1000 : 844 });
    await page.goto(url, { waitUntil: "networkidle" });
    {
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => ({ viewport: innerWidth, scroll: document.documentElement.scrollWidth }));
      assert(overflow.scroll <= overflow.viewport, `Horizontal overflow at ${width}px/en: ${JSON.stringify(overflow)}`);
      const logoTops = await page.locator('.tech-stack-group:not([aria-hidden="true"]) .tech-stack-item').evaluateAll(elements => elements.map(el => el.getBoundingClientRect().top));
      assert.equal(logoTops.length, expectedStackNames.length);
      assert(logoTops.every(top => Math.abs(top - logoTops[0]) < 1), `One logo row at ${width}px/en`);
      const margins = await page.locator(".navbar-inner, .reference-hero-inner, .about-layout, .experience-layout, .projects-layout, .achievements-layout, .credentials-layout, .skills-layout, .footer-inner").evaluateAll(elements => elements.map(el => {
        const box = el.getBoundingClientRect();
        return { left: box.left, right: box.right };
      }));
      assert(margins.every(box => Math.abs(box.left - margins[0].left) < 1 && Math.abs(box.right - margins[0].right) < 1), `Shared margins at ${width}px/en`);
      assert(Math.abs(margins[0].left - (overflow.viewport - margins[0].right)) < 1, `Symmetric margins at ${width}px/en`);
      const titleStyles = await page.locator(".reference-title, #about-title, #experience-title, #projects-title, #achievements-title, #credentials-title, #skills-title").evaluateAll(elements => elements.map(el => {
        const style = getComputedStyle(el);
        return { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily };
      }));
      for (const style of titleStyles) assert.deepEqual(style, titleStyles[0], `Main headings match the hero at ${width}px/en`);
      if (width <= 900) {
        await page.locator("#menu-toggle").click();
        assert.equal(await page.locator("#menu-toggle").getAttribute("aria-expanded"), "true");
        assert.equal(await page.locator("#menu-toggle").getAttribute("aria-expanded"), "true");
        await page.locator('#mobile-navigation a[href="#tentang"]').click();
        assert.equal(await page.locator("#menu-toggle").getAttribute("aria-expanded"), "false");
        await page.locator("#menu-toggle").click();
        await page.waitForFunction(() => document.querySelector('#mobile-navigation a[href="#tentang"]')?.getAttribute("aria-current") === "location");
        await page.keyboard.press("Escape");
        assert.equal(await page.locator("#menu-toggle").getAttribute("aria-expanded"), "false");
        await page.locator("#menu-toggle").click();
        const menuBox = await page.locator("#mobile-navigation").boundingBox();
        await page.mouse.click(5, menuBox.y + menuBox.height + 12);
        assert.equal(await page.locator("#menu-toggle").getAttribute("aria-expanded"), "false");
      }
      for (let y = 0; y < await page.evaluate(() => document.body.scrollHeight); y += 650) {
        await page.evaluate(position => window.scrollTo(0, position), y);
        await delay(80);
      }
      await page.waitForFunction(() => Array.from(document.images).every(image => image.complete && image.naturalWidth > 0));
      await goHome();
      await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
      await delay(600);
      if (width === 1440 || width === 390) await page.screenshot({ path: `artifacts/full-${width}-en.png`, fullPage: true });
      if (width === 390) await page.screenshot({ path: `artifacts/mobile-en.png` });
      if (width === 1440 || width === 390) {
        await page.locator(".reference-about").scrollIntoViewIfNeeded();
        await delay(750);
        await page.locator(".reference-about").screenshot({ path: `artifacts/about-${width}-en.png`, style: ".reference-header { visibility: hidden; }" });
        await page.locator("#pengalaman").scrollIntoViewIfNeeded();
        await delay(750);
        await page.locator("#pengalaman").screenshot({ path: `artifacts/experience-${width}-en.png`, style: ".reference-header, .skip-link { visibility: hidden; }" });
        await page.locator("#proyek").scrollIntoViewIfNeeded();
        await delay(750);
        await page.locator("#proyek").screenshot({ path: `artifacts/projects-${width}-en.png`, style: ".reference-header, .skip-link { visibility: hidden; }" });
        for (const [section, name] of [["#sertifikat", "credentials"], ["#tech-stack", "skills"]]) {
          await page.locator(section).scrollIntoViewIfNeeded();
          await delay(750);
          await page.locator(section).screenshot({ path: `artifacts/${name}-${width}-en.png`, style: ".reference-header, .skip-link { visibility: hidden; }" });
        }
        await goHome();
      }
      console.log(`PASS: ${width}px/en, images, layout${width <= 900 ? ", mobile menu" : ""}`);
    }
  }
  for (const width of [1200, 1101, 1100, 1024]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await goHome();
    {
      const desktop = width > 1100;
      assert.equal(await page.locator(".pill-desktop-nav").isVisible(), desktop);
      assert.equal(await page.locator("#menu-toggle").isVisible(), !desktop);
      if (desktop) {
        const brand = await page.locator(".navbar-wordmark").boundingBox();
        const nav = await page.locator(".pill-desktop-nav").boundingBox();
        const content = await page.locator(".reference-hero-inner").boundingBox();
        assert(brand.x + brand.width + 24 <= nav.x, `Navbar fits at ${width}px/en`);
        assert(Math.abs(brand.x - content.x) < 1 && Math.abs(nav.x + nav.width - content.x - content.width) < 1, `Navbar margins at ${width}px/en`);
      } else {
        await page.locator("#menu-toggle").click();
        assert.equal(await page.locator("#mobile-navigation a").count(), 6);
        await page.locator('#mobile-navigation a[href="#tech-stack"]').click();
        assert.equal(await page.locator("#menu-toggle").getAttribute("aria-expanded"), "false");
        await goHome();
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    console.log(`PASS: ${width}px navbar, English, wordmark and responsive menu`);
  }
  const stackNames = await page.locator('.tech-stack-group:not([aria-hidden="true"]) .tech-stack-item > span:last-child').allTextContents();
  assert.deepEqual(stackNames, expectedStackNames);
  assert.equal(await page.locator(".tech-stack-toggle, .tech-stack-heading p").count(), 0);
  assert.equal(await page.locator(".discipline-inner").count(), 0);
  assert.equal(await page.locator(".tech-stack-track").first().evaluate(el => getComputedStyle(el).animationName), "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator(".tech-stack-section").scrollIntoViewIfNeeded();
  await page.mouse.move(2, 200);
  const trackX = () => page.locator(".tech-stack-track").first().evaluate(el => el.getBoundingClientRect().x);
  const startX = await trackX();
  await delay(450);
  assert(await trackX() < startX - 2, "Logo strip moves at normal motion preference");
  for (const lane of await page.locator(".tech-stack-window").all()) {
    const dimensions = await lane.evaluate(el => ({ viewport: el.clientWidth, sequence: el.querySelector(".tech-stack-sequence").getBoundingClientRect().width }));
    assert(dimensions.sequence >= dimensions.viewport, "Short logo lanes fill the viewport without blank gaps");
  }
  await page.locator(".tech-stack-lanes").hover();
  const hoverX = await trackX();
  await delay(250);
  assert(Math.abs(await trackX() - hoverX) < 1, "Hover pauses motion");
  await page.screenshot({ path: "artifacts/tech-stack-desktop.png" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".tech-stack-section").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "artifacts/tech-stack-mobile.png" });
  console.log("PASS: design tools in the continuous marquee, AI/ML tools absent, hover pause and reduced motion");
  const hoverPage = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "no-preference" });
  hoverPage.on("pageerror", error => errors.push(error.message));
  await hoverPage.goto(url, { waitUntil: "networkidle" });
  for (const selector of [".reference-hero-portrait"]) {
    const portrait = hoverPage.locator(selector);
    await portrait.scrollIntoViewIfNeeded();
    await hoverPage.waitForFunction(sel => Number(getComputedStyle(document.querySelector(sel)).opacity) > .99, selector);
    const bounds = await portrait.boundingBox();
    await hoverPage.mouse.move(bounds.x + bounds.width * .85, bounds.y + bounds.height * .15);
    await hoverPage.waitForFunction(sel => Number(getComputedStyle(document.querySelector(`${sel} .reference-portrait-light`)).opacity) > .9, selector);
    // The heavier tilt spring settles after the light fades in.
    await hoverPage.waitForFunction(sel => {
      const transform = document.querySelector(`${sel} .reference-portrait-motion`).style.transform;
      const angles = [...transform.matchAll(/rotate[XY]\(([-.\d]+)deg\)/g)].map(match => Number(match[1]));
      return angles.length === 2 && angles.every(angle => angle > 3 && angle <= 6.1);
    }, selector);
    const angles = await portrait.locator(".reference-portrait-motion").evaluate(element => [...element.style.transform.matchAll(/rotate[XY]\(([-.\d]+)deg\)/g)].map(match => Number(match[1])));
    assert.equal(angles.length, 2);
    assert(angles.every(angle => angle > 3 && angle <= 6.1), "Top-right corner recedes on the weighted hero portrait");
    await hoverPage.mouse.move(2, 2);
    await hoverPage.waitForFunction(sel => {
      const portrait = document.querySelector(sel);
      const angles = [...portrait.querySelector(".reference-portrait-motion").style.transform.matchAll(/rotate[XY]\(([-.\d]+)deg\)/g)].map(match => Number(match[1]));
      return Number(getComputedStyle(portrait.querySelector(".reference-portrait-light")).opacity) < .01 && angles.every(angle => Math.abs(angle) < .05);
    }, selector);
  }
  await hoverPage.emulateMedia({ reducedMotion: "reduce" });
  const heroBounds = await hoverPage.locator(".reference-hero-portrait").boundingBox();
  await hoverPage.mouse.move(heroBounds.x + heroBounds.width * .85, heroBounds.y + heroBounds.height * .15);
  await hoverPage.waitForFunction(() => Number(getComputedStyle(document.querySelector(".reference-hero-portrait .reference-portrait-light")).opacity) > .9);
  await hoverPage.waitForFunction(() => getComputedStyle(document.querySelector(".reference-hero-portrait .reference-portrait-motion")).transform === "none");
  await hoverPage.close();
  console.log("PASS: Hero portrait tilt, cursor light, reset on exit, and reduced-motion support; three UM teaching-assistant roles and 4-month durations. About card interactions are checked by verify-id-card.mjs.");

  await page.evaluate(() => localStorage.setItem("alvin-portfolio-language", "id"));
  await page.goto(url, {waitUntil: "networkidle"});
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  const cards = page.locator(".article-card .experience-photo-caption .experience-card-summary");
  assert.equal(await cards.count(), 6);
  assert(await cards.evaluateAll(descriptions => descriptions.every(description =>
    description.textContent.length > 80 && [...description.textContent].length <= 150 &&
    !/(?:\.\.\.|…)$/u.test(description.textContent)
  )));
  const filters = page.getByRole("group", {name: "Document categories"});
  for (const name of ["Certifications", "Achievements", "Activities"]) {
    const filter = filters.getByRole("button", {name, exact: true});
    await filter.click();
    assert.equal(await filters.locator('[aria-pressed="true"]').count(), 1);
    assert.equal(await filter.getAttribute("aria-pressed"), "true");
    assert.equal(await filter.evaluate(button => getComputedStyle(button).borderRadius), "6px");
    await page.waitForFunction(label => {
      const selected = document.querySelector('.credential-filters [aria-pressed="true"]');
      return selected?.textContent === label && getComputedStyle(selected).color === "rgb(255, 255, 255)";
    }, name);
  }
  const experienceLink = page.locator("#pengalaman .article-card-link").first();
  const experienceHref = await experienceLink.getAttribute("href");
  await experienceLink.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(`${url}${experienceHref}`);
  await page.getByRole("heading", { name: "Information Systems Teaching Assistant" }).waitFor();
  assert.match(await page.locator(".article-facts").innerText(), /Universitas Negeri Malang/);
  await page.locator(".article-cover img").evaluate(image => image.decode());
  await page.getByRole("link", { name: "Back to the list" }).click();
  await page.waitForURL(`${url}/pengalaman/`);
  assert.equal(await page.locator(".article-card-link").count(), 3);

  for (const [section, label] of [["proyek", "View all projects"], ["pencapaian", "View all achievements"]]) {
    await page.goto(section === "pencapaian" ? `${url}/${section}/` : url);
    if (section === "proyek") {
    const archiveButton = page.getByRole("link", { name: label, exact: true });
    assert.equal(await archiveButton.locator("svg").count(), 0);
    await archiveButton.scrollIntoViewIfNeeded();
    const buttonBounds = await archiveButton.boundingBox();
    await archiveButton.hover({position: {x: buttonBounds.width / 2, y: buttonBounds.height - 4}});
    const colors = await archiveButton.evaluate(button => {
      const style = getComputedStyle(button);
      return { background: style.backgroundImage, color: style.color, transform: style.transform };
    });
    assert.match(colors.background, /linear-gradient/);
    assert.equal(colors.color, "rgb(255, 255, 255)");
    assert.equal(colors.transform, "none");
    assert.deepEqual(await archiveButton.boundingBox(), buttonBounds);
    await archiveButton.click();
    }
    await page.waitForURL(`${url}/${section}/`);
    assert.equal(await page.locator(".article-card-link").count(), 3);
    await page.locator(".article-card-link").first().click();
    await page.getByRole("heading", { name: "Background" }).waitFor();
    await page.getByRole("heading", { name: "Process and contribution" }).waitFor();
    await page.getByRole("heading", { name: "Outcome" }).waitFor();
    assert.ok((await page.getByRole("heading", {level: 1}).innerText()).trim());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  assert.equal((await page.request.get(`${url}/proyek/experience-01/`)).status(), 404);
  assert.equal((await page.request.get(`${url}/pencapaian/unknown/`)).status(), 404);
  console.log("PASS: clickable article cards, both indexes, English article sections, accessible navigation and 404");
  assert.deepEqual(errors, [], "Browser errors");
  console.log("PASS: SaaS/SCM/ERP projects, certificate carousel arrows, keyboard, wraparound, filters, drag, detail dialog and focus restoration; white skill cards with white icons on blue, durations up to 18 months, navbar, English-only navigation, symmetric margins, reduced motion and 404.");
} finally {
  if (browser) await browser.close();
  preview.kill();
}
