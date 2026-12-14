// Integration fixture binds to loopback and uses an in-memory PostgreSQL database.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {PGlite} from "@electric-sql/pglite";
import {PGLiteSocketServer} from "@electric-sql/pglite-socket";
import {chromium} from "@playwright/test";
import sharp from "sharp";
import {initialPublications} from "../src/lib/cms/initial";
import {hashPassword} from "../src/lib/admin/password";
import type {ContentEntry,Publication} from "../src/lib/cms/model";

const origin = "http://127.0.0.1:3195";

async function main() {
const db = await PGlite.create();
const fixture = new PGLiteSocketServer({host: "127.0.0.1", port: 4319, db, maxConnections: 12});
await db.exec(await readFile("neon/schema.sql", "utf8"));
for (const row of initialPublications()) {
  await db.query("insert into public.content_entries (id,kind,position,draft) values ($1,$2,$3,$4)",
    [row.id,row.kind,row.position,row.payload]);
  await db.query("insert into public.content_publications (id,kind,position,payload) values ($1,$2,$3,$4)",
    [row.id,row.kind,row.position,row.payload]);
}
await db.query("insert into public.portfolio_admins (email,password_hash) values ($1,$2)",
  ["owner@example.test", await hashPassword("test-password")]);

const entries = async () => (await db.query<ContentEntry>("select *, updated_at::text as updated_at from public.content_entries")).rows.map(
  row => ({...row, updated_at: row.updated_at.replace(" ", "T").replace(/(?:\.(\d+))?\+00$/, (_, fraction = "") => `.${fraction.padEnd(6, "0")}Z`)}));
const publications = async () => (await db.query<Publication>("select * from public.content_publications")).rows;
const designs = async () => (await db.query<{id: string; project_id: string; design: unknown}>("select * from public.mockup_designs")).rows;
const media = async () => (await db.query<{id: string; name: string}>("select id,name from public.portfolio_media")).rows;

await fixture.start();
const server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3195"],{
  stdio:"ignore", windowsHide:true, env:{...process.env,
    DATABASE_URL:"postgresql://postgres@127.0.0.1:4319/postgres",
    DATABASE_URL_UNPOOLED:"postgresql://postgres@127.0.0.1:4319/postgres",
    LOCAL_ADMIN_NO_AUTH:"false", GEMINI_API_KEY:""},
});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch(origin)).ok)break;}catch{}if(i===79)throw new Error("Next preview did not start");await delay(150);}
await mkdir("artifacts",{recursive:true});browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--enable-unsafe-swiftshader"]});
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:"reduce",acceptDownloads:true});const page=await context.newPage();const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
 assert.equal((await context.request.get(`${origin}/api/alvin-ganteng/entries`)).status(),401);
 assert.equal((await context.request.post(`${origin}/api/alvin-ganteng/entries`,{data:{},headers:{Origin:"https://evil.example"}})).status(),403);
 await page.goto(`${origin}/alvin-ganteng`);await page.waitForURL(/\/login\/?$/);
 async function login(email:string){await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill("test-password");await page.getByRole("button",{name:"Sign in"}).click();}
 await login("visitor@example.test");await page.locator(".admin-login-card .admin-error").waitFor();assert.match(await page.locator(".admin-login-card .admin-error").innerText(),/Incorrect email or password/);
 const slowRoute=(url:URL)=>url.pathname==="/alvin-ganteng/konten/experience/"&&url.searchParams.has("_rsc");
 let releaseNavigation!:()=>void;const heldNavigation=new Promise<void>(resolve=>{releaseNavigation=resolve;});
 await page.route(slowRoute,async route=>{await heldNavigation;await delay(850);await route.continue();});
 await login("owner@example.test");await page.waitForURL(/\/alvin-ganteng\/konten\/profile\/?$/);await page.getByRole("heading",{name:"Profile",exact:true}).waitFor();
 await page.goto(`${origin}/alvin-ganteng`);await page.waitForURL(/\/alvin-ganteng\/konten\/profile\/?$/);await page.getByRole("heading",{name:"Profile",exact:true}).waitFor();
 assert.equal(await page.getByRole("heading",{name:"Ruang untuk karya berikutnya.",exact:true}).count(),0);assert.equal(await page.locator(".admin-stats,.admin-cards").count(),0);
 await page.screenshot({path:"artifacts/admin-profile-default.png"});
 assert(!(await page.content()).includes("postgresql://postgres@127.0.0.1:4319"));console.log("PASS simulated: anonymous rejected, cross-origin rejected, non-admin rejected, login and admin root open Profile directly");
 // Retired management must reject direct API access while keeping stored rows intact.
 const legacyBefore=await db.query<{id:string;draft:unknown}>("select * from public.content_entries where kind='achievement' order by id");
 const legacyPublishedBefore=await db.query("select * from public.content_publications where kind='achievement' order by id");
 assert(legacyBefore.rows.length>0);
 assert.equal(await page.locator('.admin-sidebar a[href*="/konten/achievement"]').count(),0);
 const listed=await(await context.request.get(origin+"/api/alvin-ganteng/entries")).json();
 assert(!listed.entries.some((entry:{kind:string})=>entry.kind==="achievement"));
 assert.equal((await context.request.get(origin+"/api/alvin-ganteng/entries?kind=achievement")).status(),400);
 const retired=legacyBefore.rows[0];
 const headers={Origin:origin};
 assert.equal((await context.request.post(origin+"/api/alvin-ganteng/entries",{headers,data:{kind:"achievement",draft:retired.draft}})).status(),400);
 const retiredUrl=origin+"/api/alvin-ganteng/entries/"+retired.id;
 assert.equal((await context.request.patch(retiredUrl,{headers,data:{draft:retired.draft,expected:"legacy"}})).status(),404);
 for(const action of ["publish","unpublish"])assert.equal((await context.request.post(retiredUrl,{headers,data:{action,expected:"legacy"}})).status(),404);
 assert.equal((await context.request.delete(retiredUrl,{headers})).status(),404);
 assert.equal((await context.request.post(origin+"/api/alvin-ganteng/order",{headers,data:{kind:"achievement",ids:[retired.id],publish:true}})).status(),400);
 assert.deepEqual((await db.query("select * from public.content_entries where kind='achievement' order by id")).rows,legacyBefore.rows);
 assert.deepEqual((await db.query("select * from public.content_publications where kind='achievement' order by id")).rows,legacyPublishedBefore.rows);
 console.log("PASS retired Achievements menu, list and all write APIs blocked; stored drafts and publications unchanged");
 if(process.env.VERIFY_RETIRED_ONLY==="true")return;
 // Hold the navigation response to prove feedback does not wait for database-backed RSC.
 await page.evaluate(()=>{(window as unknown as {sidebar:Element|null;clickStarted:number}).sidebar=document.querySelector(".admin-sidebar");});
 const experienceLink=page.getByRole("navigation",{name:"Studio navigation"}).getByRole("link",{name:"Experience",exact:true});
 await experienceLink.hover();
 await page.evaluate(()=>{(window as unknown as {clickStarted:number}).clickStarted=performance.now();});
 await experienceLink.click();
 await page.locator('.admin-link-pending[data-pending=true],.admin-loading').first().waitFor({state:"visible",timeout:600});
 const feedbackMs=await page.evaluate(()=>performance.now()-(window as unknown as {clickStarted:number}).clickStarted);assert(feedbackMs<600);
 releaseNavigation();
 await page.getByRole("heading",{name:"Experience",exact:true}).waitFor();
 assert(await page.evaluate(()=>(window as unknown as {sidebar:Element|null}).sidebar===document.querySelector(".admin-sidebar")));
 await page.unroute(slowRoute);console.log(`PASS simulated: click feedback ${Math.round(feedbackMs)}ms with 850ms network delay; sidebar DOM preserved`);
 const experienceCard=page.locator(".admin-content-list article").filter({hasText:"Information Systems Teaching Assistant"});
 await experienceCard.getByRole("button",{name:"Edit",exact:true}).click();
 const captionInput=page.getByLabel("Photo hover caption",{exact:true});
 const captionLimit=page.getByLabel("Caption character limit",{exact:true});
 assert.match(await captionInput.inputValue(),/Guiding students/);
 await captionLimit.fill("12");
 await page.locator(".admin-caption-count[data-over-limit=true]").waitFor();
 assert.match(await captionInput.inputValue(),/Guiding students/);
 await page.waitForFunction(()=>document.querySelector<HTMLTextAreaElement>('textarea[aria-invalid="true"]')?.validity.customError);
 await captionLimit.fill("40");
 const newCaption="Teaching information systems.";
 await captionInput.fill(newCaption);
 assert.equal(await page.locator(".admin-caption-count").innerText(),`${newCaption.length} / 40 characters`);
 await page.getByRole("button",{name:"Publish",exact:true}).click();
 await page.getByRole("status").filter({hasText:"published"}).waitFor();
 await page.reload();
 await experienceCard.getByRole("button",{name:"Edit",exact:true}).click();
 assert.equal(await captionInput.inputValue(),newCaption);
 assert.equal(await captionLimit.inputValue(),"40");
 const publicPage=await context.newPage();
 await publicPage.goto(`${origin}/pengalaman/experience-01/`);
 const experiencePhoto=publicPage.locator(".article-cover-image");
 await experiencePhoto.hover();
 const visibleCaption=experiencePhoto.locator(".experience-photo-caption");
 await publicPage.waitForFunction(()=>getComputedStyle(document.querySelector(".article-cover-image[data-hovered=true] .experience-photo-caption")!).opacity==="1");
 assert.equal(await visibleCaption.innerText(),newCaption);
 await publicPage.close();
 console.log("PASS simulated: caption counter, character limit, publication, reload and photo hover");

 await page.goto(`${origin}/alvin-ganteng/konten/project`);await page.getByRole("button",{name:"Add content"}).click();
 const englishFields=page.locator(".admin-content-fields");
 assert.equal(await page.getByLabel("Application name").count(),1);
 assert.equal(await page.getByText("Bahasa Indonesia",{exact:true}).count(),0);
 await englishFields.getByLabel("Application name").fill("Test Project");await englishFields.getByLabel("Year").fill("2026");await englishFields.getByLabel("Role").fill("Developer");await englishFields.getByLabel("Description").fill("Private project draft.");
 await englishFields.getByLabel("Article detail — Background", {exact: true}).fill("Initial project goals.");
 await page.getByRole("button",{name:"Publish",exact:true}).click();await page.getByRole("status").filter({hasText:"published"}).waitFor();const created=(await entries()).find(e=>e.draft.id.title==="Test Project")!;assert(created);
 const publicArchive=`${origin}/proyek/`, publicDetail=`${publicArchive}${created.id}/`;
 let html=await(await context.request.get(publicArchive)).text();assert(html.includes("Test Project"));
 assert((await(await context.request.get(publicDetail)).text()).includes("Initial project goals."));
 assert.deepEqual(await page.locator(".admin-form-actions button").allTextContents(),["Publish","Delete"]);assert.equal(await page.locator(".admin-form-actions a").count(),0);
 const revisionPayload=structuredClone(created.draft);revisionPayload.en.title="Private Revision";revisionPayload.en.detailContext="Private draft details.";
 assert.equal((await context.request.patch(`${origin}/api/alvin-ganteng/entries/${created.id}`,{headers:{Origin:origin},data:{draft:revisionPayload,expected:created.updated_at}})).status(),200);
 html=await(await context.request.get(publicDetail)).text();
 assert(html.includes("Test Project"));assert(!html.includes("Private Revision"));assert(!html.includes("Private draft details."));
 await page.screenshot({path:"artifacts/admin-project-form.png"});console.log("PASS simulated: one-click publish creates public content, only Publish/Delete actions, API draft revision leaves public snapshot unchanged");
 await page.reload();await page.locator(".admin-content-list article").filter({hasText:"Private Revision"}).getByRole("button",{name:"Edit",exact:true}).click();
 assert.equal(await englishFields.getByLabel("Application name").inputValue(),"Private Revision");
 await englishFields.getByLabel("Application name").fill("Revised Test Project");
 const writes:string[]=[];const trackWrite=(request:import("@playwright/test").Request)=>{if(request.url().includes("/api/alvin-ganteng/entries"))writes.push(`${request.method()} ${new URL(request.url()).pathname}`);};page.on("request",trackWrite);
 await page.getByRole("button",{name:"Publish",exact:true}).click();await page.getByRole("status").filter({hasText:"published"}).waitFor();page.off("request",trackWrite);
 assert.deepEqual(writes,[`POST /api/alvin-ganteng/entries/${created.id}/`]);
 const savedEnglish=(await entries()).find(entry=>entry.id===created.id)!;
 assert.equal(savedEnglish.draft.id.title,created.draft.id.title);
 assert.equal(savedEnglish.draft.en.title,"Revised Test Project");
 assert((await(await context.request.get(publicArchive)).text()).includes("Revised Test Project"));
 assert((await(await context.request.get(publicDetail)).text()).includes("Private draft details."));
 console.log("PASS simulated: article draft stays private and detail updates after publication");
 await page.getByRole("navigation",{name:"Studio navigation"}).getByRole("link",{name:"Achievements",exact:true}).click();await page.getByRole("heading",{name:"Achievements",exact:true}).waitFor();
 await page.getByRole("navigation",{name:"Studio navigation"}).getByRole("link",{name:"Projects",exact:true}).click();await page.locator(".admin-content-list article").filter({hasText:"Revised Test Project"}).waitFor();console.log("PASS simulated: published revision remains fresh after navigating away and back through prefetched menus");
 await db.exec(`
  create sequence test_media_attempt;
  create function test_media_interruption() returns trigger language plpgsql as $$
  begin
    if nextval('test_media_attempt') = 1 then
      raise exception 'Simulated transient database interruption' using errcode = '57P03';
    end if;
    return new;
  end $$;
  create trigger test_media_interruption before insert on public.portfolio_media_objects
    for each row execute function test_media_interruption();
 `);
 const uploaded=await page.evaluate(async()=>{const canvas=document.createElement("canvas");canvas.width=1440;canvas.height=2880;const ctx=canvas.getContext("2d")!;ctx.fillStyle="#1267c8";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#fff";ctx.font="72px sans-serif";ctx.fillText("SCREENSHOT ASLI",100,220);ctx.font="36px sans-serif";for(let row=0;row<32;row++)ctx.fillText(`Detail layar ${row+1} · Kalender dan ruang`,100,400+row*64);const blob=await new Promise<Blob>(r=>canvas.toBlob(v=>r(v!),"image/png"));const form=new FormData();form.set("file",new File([blob],"screenshot-uji.png",{type:"image/png"}));const response=await fetch("/api/alvin-ganteng/media",{method:"POST",body:form});return response.json();});assert(uploaded.ref);
 assert.equal(Number((await db.query<{last_value:string}>("select last_value from test_media_attempt")).rows[0].last_value),2);
 assert.equal((await media()).filter(item=>item.name==="screenshot-uji.png").length,1);
 await db.exec("drop trigger test_media_interruption on public.portfolio_media_objects; drop function test_media_interruption(); drop sequence test_media_attempt;");
 console.log("PASS simulated: transient Neon failure retries the upload without creating a duplicate");
 const badFile=await context.request.post(`${origin}/api/alvin-ganteng/media`,{headers:{Origin:origin},multipart:{file:{name:"bad.png",mimeType:"image/png",buffer:Buffer.from("not an image")}}});assert.equal(badFile.status(),400);
 const thumbnail=await context.request.get(`${origin}/api/alvin-ganteng/media/${uploaded.id}/?thumbnail=1`);assert.equal(thumbnail.status(),200);assert.match(thumbnail.headers()["content-type"],/image\/webp/);const thumbnailSize=await sharp(await thumbnail.body()).metadata();assert(thumbnailSize.width!<=256&&thumbnailSize.height!<=180);
 const original=await context.request.get(`${origin}/api/alvin-ganteng/media/${uploaded.id}/`);assert.equal((await sharp(await original.body()).metadata()).width,1440);
 const certificatePage=await context.newPage();
 await certificatePage.goto(`${origin}/alvin-ganteng/konten/credential/`);
 const certificate=certificatePage.locator(".admin-content-list article").filter({hasText:"Certificate or training name"});
 await certificate.getByRole("button",{name:"Edit",exact:true}).click();
 await certificatePage.getByLabel("Upload photo slot 2",{exact:true}).setInputFiles({name:"certificate-test.png",mimeType:"image/png",buffer:await original.body()});
 await certificatePage.locator(".admin-gallery-fields").getByRole("img",{name:"photo slot 2"}).waitFor();
 await certificatePage.getByRole("button",{name:"Publish",exact:true}).click();
 await certificatePage.getByRole("status").filter({hasText:"published"}).waitFor();
 await certificatePage.goto(origin);
 await certificatePage.getByRole("button",{name:"Certificates",exact:true}).click();
 const certificateSlide=certificatePage.locator('.credential-slide[data-position="0"]');
 await certificateSlide.locator("img").evaluate(image=>(image as HTMLImageElement).decode());
 assert.equal(await certificatePage.locator(".credential-slide").count(),1);
 assert.equal(await certificateSlide.locator("svg, .credential-document-title").count(),0);
 assert.equal(await certificateSlide.locator("img").evaluate(image=>getComputedStyle(image).objectFit),"contain");
 await certificatePage.close();
 console.log("PASS simulated: uploaded certificate displays directly, with empty photo slots omitted");
 const current=(await entries()).find(e=>e.id===created.id)!;const payload=structuredClone(current.draft);payload.id.photos=[uploaded.ref];await context.request.patch(`${origin}/api/alvin-ganteng/entries/${created.id}`,{headers:{Origin:origin},data:{draft:payload,expected:current.updated_at}});
 await page.goto(`${origin}/alvin-ganteng/konten/project`);await page.locator(".admin-content-list article").filter({hasText:"Revised Test Project"}).getByRole("button",{name:"Edit",exact:true}).click();
 assert.equal(await page.getByRole("tablist",{name:"Project editor"}).count(),0);assert.equal(await page.locator(".admin-mockup-entry").count(),1);assert.equal(await page.locator(".admin-gallery-fields").count(),0);assert.equal(await page.locator(".admin-kicker").count(),0);
 const adminNavigation=page.getByRole("navigation",{name:"Studio navigation"});assert.equal(await adminNavigation.getByRole("link",{name:"Ringkasan",exact:true}).count(),0);
 assert.deepEqual(await adminNavigation.locator('[aria-current="page"]').evaluate(element=>({background:getComputedStyle(element).backgroundColor,color:getComputedStyle(element).color})),{background:"rgb(0, 106, 165)",color:"rgb(255, 255, 255)"});
 assert.equal(await page.locator(".admin-sidebar .admin-brand").evaluate(element=>getComputedStyle(element).textAlign),"center");assert.equal(await page.getByText("Mode lokal · langsung masuk",{exact:true}).count(),0);
 await page.getByRole("button",{name:/Open mockup editor/}).scrollIntoViewIfNeeded();await page.screenshot({path:"artifacts/admin-documentation-card.png"});
 await englishFields.getByLabel("Description").fill("Unpublished project notes.");const formUrl=page.url();
 await page.getByRole("button",{name:/Open mockup editor/}).click();await page.locator(".konvajs-content canvas").waitFor();assert.equal(page.url(),formUrl);
 assert.equal(await page.getByRole("heading",{name:"Editor mockup",exact:true}).count(),0);
 assert.equal(await page.getByRole("button",{name:"Close form",exact:true}).count(),0);
 assert.equal(await page.locator(".admin-mockup-stage .admin-help").count(),0);
 assert.equal(await page.getByRole("heading",{name:"Bantu susun dengan Gemini",exact:true}).count(),0);assert.equal(await page.getByLabel("Arahan Gemini",{exact:true}).count(),0);assert.equal(await page.locator(".admin-ai-panel,.admin-ai-review").count(),0);
 for(const name of ["Simpan desain","Simpan salinan","Unduh PNG","Ambil warna logo","Tambah screenshot","Minta usulan"]){assert.equal(await page.getByRole("button",{name,exact:true}).count(),0);}
 for(const label of ["Gaya template","Headline penutup","Tagline tulisan tangan","Slot galeri proyek"]){assert.equal(await page.getByLabel(label,{exact:true}).count(),0);}
 assert.equal(await page.locator(".admin-screenshot-card").count(),2);assert.equal(await page.locator('.admin-mockup-properties select[aria-label^="Isi gambar"]').count(),0);
 const properties=page.locator(".admin-mockup-properties");
 async function attachEmbedded(){
  await page.getByRole("button",{name:"Attach to project",exact:true}).click();
  await page.getByRole("button",{name:"Publish",exact:true}).waitFor({state:"visible"});
  await page.getByRole("status").filter({hasText:"Mockup attached to the project cover"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Publish",exact:true}).isVisible(),true);
  await page.getByRole("button",{name:/Open mockup editor/}).click();
 }
 async function openSettings(name:string){const toggle=properties.getByRole("button",{name,exact:true});await toggle.waitFor({state:"visible"});await page.waitForFunction(()=>!document.querySelector<HTMLFieldSetElement>(".admin-mockup-controls")?.disabled);if(await toggle.getAttribute("aria-expanded")!=="true")await toggle.click();assert.equal(await properties.locator(".admin-settings-panel:visible").count(),1);assert.equal(await toggle.getAttribute("aria-expanded"),"true");}
 assert.equal(await properties.getByRole("button",{name:"Project identity",exact:true}).getAttribute("aria-expanded"),"true");assert.equal(await properties.getByRole("button",{name:"Mockup template",exact:true}).getAttribute("aria-expanded"),"false");assert.equal(await properties.getByRole("button",{name:"Overlay",exact:true}).getAttribute("aria-expanded"),"false");
 await page.setViewportSize({width:1440,height:640});
 const scrollPanel=properties.locator(".admin-settings-panel:visible"),templateToggle=properties.getByRole("button",{name:"Mockup template",exact:true});
 await page.waitForFunction(()=>{const panel=document.querySelector(".admin-settings-panel:not([hidden])");return panel&&panel.scrollHeight>panel.clientHeight;});
 const templateBefore=await templateToggle.evaluate(element=>element.getBoundingClientRect().top-element.closest(".admin-mockup-properties")!.getBoundingClientRect().top);
 await scrollPanel.evaluate(element=>{element.scrollTop=element.scrollHeight;});
 const templateAfter=await templateToggle.evaluate(element=>element.getBoundingClientRect().top-element.closest(".admin-mockup-properties")!.getBoundingClientRect().top);assert.equal(templateAfter,templateBefore);
 assert.equal(await properties.evaluate(element=>getComputedStyle(element).overflowY),"visible");
 await page.screenshot({path:"artifacts/admin-independent-scroll.png"});await page.setViewportSize({width:1440,height:1000});
 await properties.getByLabel("Title",{exact:true}).fill("Cover Persegi");assert.equal(await properties.getByLabel("Subtitle",{exact:true}).count(),0);await properties.getByLabel("Description",{exact:true}).fill("Description hanya di bawah kedua mockup.");
 await openSettings("Mockup template");assert.equal(await properties.getByLabel("Title",{exact:true}).isVisible(),false);
 assert.equal(await properties.getByLabel("Tampilkan kartu pop-up",{exact:true}).count(),0);
 const firstScreen=page.locator('[data-screen-id="screen-0"]');assert.equal(await properties.getByLabel(/^Name mockup/).count(),0);assert.equal(await properties.getByLabel(/^Device /).count(),0);
 assert.equal(await properties.getByLabel("Background",{exact:true}).count(),0);
 assert.equal(await properties.getByLabel("Lock mockup",{exact:true}).count(),0);
 assert.equal(await firstScreen.getByRole("img").count(),0);
 assert.equal(await page.locator(".admin-screenshot-card").count(),2);
 const screenshot=await original.body();
 await firstScreen.getByLabel("Upload Mockup 1",{exact:true}).setInputFiles({name:"foto-mockup-1.png",mimeType:"image/png",buffer:screenshot});
 await firstScreen.getByRole("img",{name:"Mockup 1",exact:true}).waitFor();
 const secondScreen=page.locator('[data-screen-id="screen-1"]');await secondScreen.locator("summary").click();
 const photo=await sharp({create:{width:1440,height:2880,channels:3,background:"#1267c8"}}).png().toBuffer();
 assert.equal(await secondScreen.getByRole("img").count(),0);
 await secondScreen.getByLabel("Upload Mockup 2",{exact:true}).setInputFiles({name:"foto-mockup-2.png",mimeType:"image/png",buffer:photo});
 await secondScreen.getByRole("img",{name:"Mockup 2",exact:true}).waitFor();
 await page.screenshot({path:"artifacts/admin-mockup-photo-import.png"});
 await page.getByRole("combobox",{name:"Mockup template",exact:true}).selectOption("browser");
 await page.waitForFunction(()=>document.querySelector('.admin-canvas-wrap [data-device-engine]')?.getAttribute("data-device-engine")==="three");
 const raster=(await page.locator('.admin-canvas-wrap [data-device-resolution]').getAttribute("data-device-resolution"))!.split("x").map(Number);assert(raster[0]>=3072);
 await page.getByRole("combobox",{name:"Mockup template",exact:true}).selectOption("phone");
 await page.getByText("QR links (optional)",{exact:true}).click();await page.getByLabel("QR Prototype",{exact:true}).fill("https://example.test/prototype");await page.getByLabel("QR Case study",{exact:true}).fill("https://example.test/case-study");
 await openSettings("Overlay");assert.equal(await firstScreen.isVisible(),false);assert.equal(await page.getByLabel("City photo opacity",{exact:true}).inputValue(),"10");assert.equal(await page.getByLabel("City photo position",{exact:true}).inputValue(),"70");
 await openSettings("Project identity");assert.equal(await properties.getByLabel("Title",{exact:true}).inputValue(),"Cover Persegi");assert.equal(await page.getByLabel("City photo opacity",{exact:true}).isVisible(),false);
 const overlayToggle=properties.getByRole("button",{name:"Overlay",exact:true});await overlayToggle.focus();await page.keyboard.press("Enter");assert.equal(await properties.locator(".admin-settings-panel:visible").count(),1);assert.equal(await properties.getByLabel("Title",{exact:true}).isVisible(),false);await page.keyboard.press("Space");assert.equal(await properties.locator(".admin-settings-panel:visible").count(),0);await openSettings("Project identity");
 console.log("PASS simulated: blue settings accordions open exclusively, support keyboard, and retain inputs when collapsed");
 await page.getByRole("button",{name:"Back to project details",exact:true}).click();assert.equal(await englishFields.getByLabel("Description").inputValue(),"Unpublished project notes.");
 await page.getByRole("button",{name:/Open mockup editor/}).click();assert.equal(await properties.getByLabel("Description",{exact:true}).inputValue(),"Description hanya di bawah kedua mockup.");
 assert(await page.locator(".admin-mockup-actions").evaluate(element=>Boolean(document.querySelector(".admin-mockup-workspace")!.compareDocumentPosition(element)&Node.DOCUMENT_POSITION_FOLLOWING)));
 await attachEmbedded();assert.equal((await designs()).length,1);
  async function coverBytes(projectId: string) {
  const project = (await entries()).find(entry => entry.id === projectId)!;
  const ref = (project.draft.id.photos as string[])[0];
  const {rows: [file]} = await db.query<{body: Uint8Array}>(`
    select f.body from public.portfolio_media_objects f
    join public.portfolio_media m on m.private_path = f.path
    where m.id = $1 and f.bucket = 'portfolio-media'`, [ref.slice(6)]);
  assert(file);
  return Buffer.from(file.body);
 }
 const exported=await coverBytes(created.id);const metadata=await sharp(exported).metadata();assert.equal(metadata.width,4800);assert.equal(metadata.height,4800);assert(exported.length<10*1024*1024);await writeFile("artifacts/mockup-high-resolution.png",exported);
 const region=(bytes:Buffer,left:number,top:number,width=1,height=1)=>sharp(bytes).extract({left:left*4,top:top*4,width:width*4,height:height*4});
 const configured=(await designs())[0].design as {nodes:{type:string;label?:string;asset:string;width:number}[];showcase:{footer:string;headline?:string;tagline?:string;popups:boolean};cityPhoto:{opacity:number}};
 const importedPhoto=(await media()).find(item=>item.name==="foto-mockup-2.png");assert(importedPhoto);assert.equal(configured.nodes.filter(node=>node.type==="screenshot")[1].asset,`media:${importedPhoto.id}`);
 assert.equal(configured.nodes.filter(node=>node.type==="screenshot").length,2);assert.equal(configured.showcase.footer,"Description hanya di bawah kedua mockup.");assert(!("headline"in configured.showcase));assert(!("tagline"in configured.showcase));assert.equal(configured.cityPhoto.opacity,.1);
 assert.equal(configured.showcase.popups,false);assert(configured.nodes.filter(node=>node.type==="screenshot").every(node=>node.width<300));
 const attached=(await entries()).find(entry=>entry.id===created.id)!;assert.equal(attached.draft.en.description,"Unpublished project notes.");assert.notEqual((await publications()).find(entry=>entry.id===created.id)!.payload.en.description,attached.draft.en.description);
 await page.waitForFunction(()=>document.querySelector('.admin-canvas-wrap [data-device-engine]')?.getAttribute("data-device-engine")==="vector");
 assert(await page.locator(".konvajs-content canvas").first().evaluate(element=>(element as HTMLCanvasElement).width/element.getBoundingClientRect().width>=2.99));
 const pixels=await sharp(exported).removeAlpha().raw().toBuffer();let blue=0;for(let i=0;i<pixels.length;i+=3)if(pixels[i]===18&&pixels[i+1]===103&&pixels[i+2]===200)blue++;assert(blue>1000);
 const qr=await region(exported,60,176,72,72).removeAlpha().raw().toBuffer();let black=0;for(let i=0;i<qr.length;i+=3)if(qr[i]<30&&qr[i+1]<30&&qr[i+2]<30)black++;assert(black>150);
 // The local city photo changes the coloured header, but not the white body or ribbon.
 await openSettings("Overlay");await page.getByLabel("City photo opacity",{exact:true}).focus();await page.keyboard.press("Home");await attachEmbedded();const noPhoto=await coverBytes(created.id);
 const photoA=await region(exported,1020,65,100,100).removeAlpha().raw().toBuffer(),photoB=await region(noPhoto,1020,65,100,100).removeAlpha().raw().toBuffer();let delta=0;for(let i=0;i<photoA.length;i++)delta+=Math.abs(photoA[i]-photoB[i]);assert(delta>1000,"City photo is visible in the coloured header");
 for(const[left,top]of [[80,900],[620,260]])assert.deepEqual(await region(exported,left,top).raw().toBuffer(),await region(noPhoto,left,top).raw().toBuffer(),"City photo stays outside white body and wave ribbon");
 await page.getByLabel("City photo opacity",{exact:true}).focus();for(let i=0;i<10;i++)await page.keyboard.press("ArrowRight");
 await page.getByLabel("Overlay pattern",{exact:true}).selectOption("grid");await page.getByLabel("Overlay opacity",{exact:true}).focus();await page.keyboard.press("End");await attachEmbedded();const grid=await coverBytes(created.id);
 for(const[left,top]of [[1150,80],[620,260]])assert.deepEqual(await region(exported,left,top).raw().toBuffer(),await region(grid,left,top).raw().toBuffer(),"White pattern does not alter coloured graphics");
 const whiteA=await region(exported,80,900).raw().toBuffer(),whiteB=await region(grid,80,900).raw().toBuffer();assert(whiteB[0]<whiteA[0]-10);
 await page.getByLabel("Overlay pattern",{exact:true}).selectOption("dots");await page.getByLabel("Overlay opacity",{exact:true}).focus();for(let i=0;i<5;i++)await page.keyboard.press("ArrowLeft");await attachEmbedded();await writeFile("artifacts/mockup-square-export.png",await coverBytes(created.id));await page.screenshot({path:"artifacts/admin-square-mockup.png"});
 await page.getByRole("button",{name:"Back to project details",exact:true}).click();await page.getByRole("button",{name:"Publish",exact:true}).click();await page.getByRole("status").filter({hasText:"published"}).waitFor();assert.equal((await publications()).find(entry=>entry.id===created.id)!.payload.en.description,"Unpublished project notes.");
 await page.goto(`${origin}/alvin-ganteng/mockup/${created.id}`);await openSettings("Mockup template");await firstScreen.getByRole("img",{name:"Mockup 1",exact:true}).waitFor();await secondScreen.locator("summary").click();await secondScreen.getByRole("img",{name:"Mockup 2",exact:true}).waitFor();await openSettings("Project identity");assert.equal(await properties.getByLabel("Description",{exact:true}).inputValue(),"Description hanya di bawah kedua mockup.");await openSettings("Overlay");assert.equal(await page.getByLabel("City photo opacity",{exact:true}).inputValue(),"10");assert.equal(await page.locator(".admin-screenshot-card").count(),2);
 const deleteInUse=await context.request.delete(`${origin}/api/alvin-ganteng/media/${importedPhoto.id}`,{headers:{Origin:origin}});assert.equal(deleteInUse.status(),409);
 console.log("PASS simulated: vector phone frames, native screenshot images, high-resolution desktop render, 4800px PNG below upload limit, import and reload");
 const fallbackContext=await browser.newContext({storageState:await context.storageState(),viewport:{width:1280,height:900}});await fallbackContext.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type==="webgl2")return null;return Reflect.apply(original,this,[type,...args]);} as typeof original;});
 await fallbackContext.addInitScript(()=>{
  const encode=HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob=function(callback,type,quality){
   if(this.width===4800&&type==="image/png"){
    callback(new Blob([new Uint8Array(10*1024*1024+1)],{type}));
    return;
   }
   return encode.call(this,callback,type,quality);
  };
 });
 const fallbackPage=await fallbackContext.newPage();const fallbackErrors:string[]=[];fallbackPage.on("pageerror",error=>fallbackErrors.push(error.message));await fallbackPage.goto(`${origin}/alvin-ganteng/mockup/${created.id}`);await fallbackPage.waitForFunction(()=>document.querySelector('.admin-canvas-wrap [data-device-engine]')?.getAttribute("data-device-engine")==="vector");await fallbackPage.getByRole("button",{name:"Attach to project",exact:true}).click();await fallbackPage.getByRole("status").filter({hasText:"draft gallery"}).waitFor();
 const fallbackCover=await coverBytes(created.id);
 const fallbackMetadata=await sharp(fallbackCover).metadata();
 assert.equal(fallbackMetadata.format,"webp");assert.equal(fallbackMetadata.height,4800);assert.equal(fallbackMetadata.width,4800);assert(fallbackCover.length<=10*1024*1024);
 assert.deepEqual(fallbackErrors,[]);await fallbackContext.close();console.log("PASS simulated: oversized PNG becomes a 4800px WebP under 10 MB and attaches without WebGL");
 const unavailableAI=await context.request.post(`${origin}/api/alvin-ganteng/mockups/suggest`,{headers:{Origin:origin},data:{prompt:"Tata ulang",design:(await designs())[0].design}});assert.equal(unavailableAI.status(),503);
 const conflict=await context.request.patch(`${origin}/api/alvin-ganteng/entries/${created.id}`,{headers:{Origin:origin},data:{draft:payload,expected:"2000-01-01T00:00:00Z"}});assert.equal(conflict.status(),409);
 const after=(await entries()).find(e=>e.id===created.id)!;assert.equal((await context.request.post(`${origin}/api/alvin-ganteng/entries/${created.id}`,{headers:{Origin:origin},data:{action:"unpublish",expected:after.updated_at}})).status(),200);assert(!(await publications()).some(p=>p.id===created.id));
 assert.equal((await context.request.delete(`${origin}/api/alvin-ganteng/entries/${created.id}`,{headers:{Origin:origin}})).status(),200);assert(!(await entries()).some(e=>e.id===created.id));
 console.log("PASS simulated: missing Gemini key keeps design safe, stale updates rejected, unpublish and delete persist");
 await page.goto(`${origin}/alvin-ganteng/konten/project`);await page.getByRole("button",{name:"Add content",exact:true}).click();
 await englishFields.getByLabel("Application name").fill("New Mockup Draft");await englishFields.getByLabel("Year").fill("2026");await englishFields.getByLabel("Role").fill("Designer");await englishFields.getByLabel("Description").fill("A new project with a mockup before publication.");
 await page.getByRole("button",{name:/Open mockup editor/}).click();await page.locator(".konvajs-content canvas").waitFor();const tabDraft=(await entries()).find(entry=>entry.draft.id.title==="New Mockup Draft")!;assert(tabDraft);assert(!(await publications()).some(entry=>entry.id===tabDraft.id));
 await page.getByLabel("Preview zoom",{exact:true}).selectOption("2");
 await page.waitForFunction(()=>{const canvas=document.querySelector<HTMLCanvasElement>(".konvajs-content canvas");return canvas&&canvas.style.width==="2400px"&&canvas.width>=7200;});
 await page.locator(".admin-canvas-wrap").evaluate(element=>{element.scrollLeft=340;element.scrollTop=600;});
 await page.screenshot({path:"artifacts/admin-empty-phones-200-percent.png"});
 await page.setViewportSize({width:1536,height:650});
 await page.getByLabel("Preview zoom",{exact:true}).selectOption("fit");
 const fitted = page.locator('.admin-canvas-wrap[data-preview-zoom="fit"]');
 await page.waitForFunction(()=>{
  const wrap=document.querySelector('.admin-canvas-wrap[data-preview-zoom="fit"]');
  const stage=wrap?.querySelector(".konvajs-content");
  return wrap && stage && Math.abs(stage.getBoundingClientRect().width-wrap.clientWidth)<=1;
 });
 const frames = await fitted.evaluate(async element => {
  const stage=element.querySelector(".konvajs-content")!;
  const sizes=[];
  for(let frame=0;frame<12;frame++){
   await new Promise(requestAnimationFrame);
   const {width,height}=stage.getBoundingClientRect();
   sizes.push({width,height,overflow:element.scrollWidth>element.clientWidth || element.scrollHeight>element.clientHeight});
  }
  return sizes;
 });
 assert(frames.every(frame=>!frame.overflow && frame.width===frames[0].width && frame.height===frames[0].height));
 assert(frames[0].height<=650*.8);
 await page.setViewportSize({width:1440,height:1000});
 await page.locator(".admin-canvas-wrap").screenshot({path:"artifacts/admin-close-phone-layout.png"});
 await openSettings("Mockup template");
 const emptyFirst=page.locator('[data-screen-id="screen-0"]');
 const emptySecond=page.locator('[data-screen-id="screen-1"]');
 await page.setViewportSize({width:390,height:844});
 const chooser=page.waitForEvent("filechooser");
 await emptyFirst.getByText("Choose image",{exact:true}).click();
 await (await chooser).setFiles({name:"foto-mobile-1.png",mimeType:"image/png",buffer:screenshot});
 await emptyFirst.getByRole("img",{name:"Mockup 1",exact:true}).waitFor();
 assert.equal(await page.getByRole("dialog").count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 await emptySecond.locator("summary").click();
 await emptySecond.getByLabel("Upload Mockup 2",{exact:true}).setInputFiles({name:"foto-mobile-2.png",mimeType:"image/png",buffer:photo});
 await emptySecond.getByRole("img",{name:"Mockup 2",exact:true}).waitFor();
 await page.setViewportSize({width:1440,height:1000});
 await attachEmbedded();assert((await designs()).some(item=>item.project_id===tabDraft.id));assert(!(await publications()).some(entry=>entry.id===tabDraft.id));
 await page.setViewportSize({width:390,height:844});await page.getByRole("button",{name:"Back to project details",exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:"artifacts/admin-mockup-mobile.png"});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 await page.getByRole("button",{name:"Back to project details",exact:true}).focus();await page.keyboard.press("Enter");assert.equal(await page.getByRole("button",{name:/Open mockup editor/}).isVisible(),true);assert.equal(await englishFields.getByLabel("Application name").inputValue(),"New Mockup Draft");
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Delete",exact:true}).click();await page.getByRole("status").filter({hasText:"Content deleted"}).waitFor();await page.setViewportSize({width:1440,height:1000});
 console.log("PASS simulated: one documentation card opens mockups, form and design edits survive navigation, return supports keyboard and mobile");
 await page.goto(`${origin}/alvin-ganteng/konten/experience`);await page.locator(".admin-content-list article").first().waitFor();
 assert.equal(await page.getByRole("tablist",{name:"Project editor"}).count(),0);
 const rows=page.locator(".admin-content-list article"),firstTitle=await rows.first().locator("h2").innerText(),secondTitle=await rows.nth(1).locator("h2").innerText();
 async function dragRow(from:number,to:number,drop=true){
  const handle=rows.nth(from).getByRole("button",{name:/^Reorder /});await handle.scrollIntoViewIfNeeded();
  const start=await handle.boundingBox(),end=await rows.nth(to).getByRole("button",{name:/^Reorder /}).boundingBox();assert(start&&end);
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);await page.mouse.down();await page.mouse.move(start.x+start.width/2,start.y+start.height/2+8,{steps:3});
  await page.mouse.move(end.x+end.width/2,end.y+end.height/2+(to>from?12:-12),{steps:15});
  if(drop)await page.mouse.up();
 }
 assert.equal(await page.getByRole("button",{name:/^(Naikkan|Turunkan) /}).count(),0);
 const orderRoute="**/api/alvin-ganteng/order/**";
 await page.route(orderRoute,async route=>{await delay(700);await route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Simulasi koneksi terputus."})});});
 await dragRow(0,1);
 await page.waitForFunction(title=>document.querySelector(".admin-content-list article h2")?.textContent===title,secondTitle,{timeout:450});
 await page.getByRole("alert").filter({hasText:"Simulasi koneksi"}).waitFor();assert.equal(await rows.first().locator("h2").innerText(),firstTitle);await page.unroute(orderRoute);
 // Keep the first save pending: further drags, editing and navigation must stay usable.
 const originalIds=(await entries()).filter(e=>e.kind==="experience").sort((a,b)=>a.position-b.position).map(e=>e.id);
 const rapidWrites:{ids:string[];publish:boolean}[]=[];let releaseFirstSave!:()=>void;const firstSaveHeld=new Promise<void>(resolve=>{releaseFirstSave=resolve;});
 await page.route(orderRoute,async route=>{rapidWrites.push(route.request().postDataJSON());if(rapidWrites.length===1)await firstSaveHeld;await route.continue();});
 await dragRow(0,1);
 await page.waitForFunction(()=>document.querySelectorAll('.admin-drag-handle[aria-disabled="false"]').length===3,undefined,{timeout:450});
 assert(await page.getByRole("button",{name:"Add content",exact:true}).isEnabled());assert(await page.getByRole("textbox",{name:"Search content",exact:true}).isEnabled());
 await dragRow(1,2);await page.waitForFunction(()=>!document.querySelector(".admin-row-dragging"));
 await dragRow(0,1);await page.waitForFunction(()=>!document.querySelector(".admin-row-dragging"));
 const latestTitles=await rows.locator("h2").allTextContents();assert.equal(rapidWrites.length,1);
 await rows.first().getByRole("button",{name:"Edit",exact:true}).click();await page.getByRole("heading",{name:"Edit content",exact:true}).waitFor();await page.getByRole("button",{name:"Close form",exact:true}).click();
 await page.getByRole("navigation",{name:"Studio navigation"}).getByRole("link",{name:"Achievements",exact:true}).click();await page.getByRole("heading",{name:"Achievements",exact:true}).waitFor();
 await page.getByRole("navigation",{name:"Studio navigation"}).getByRole("link",{name:"Experience",exact:true}).click();await page.getByRole("heading",{name:"Experience",exact:true}).waitFor();await page.waitForFunction(title=>document.querySelector(".admin-content-list article h2")?.textContent===title,latestTitles[0]);assert.deepEqual(await rows.locator("h2").allTextContents(),latestTitles);
 releaseFirstSave();await page.getByRole("status").filter({hasText:"Draft order saved"}).waitFor();assert.equal(rapidWrites.length,2);await page.unroute(orderRoute);
 await page.reload();await rows.first().waitFor();assert.deepEqual(await rows.locator("h2").allTextContents(),latestTitles);
 assert.equal((await context.request.post(`${origin}/api/alvin-ganteng/order/`,{headers:{Origin:origin},data:{kind:"experience",ids:originalIds,publish:false}})).status(),200);await page.reload();await rows.first().waitFor();assert.equal(await rows.first().locator("h2").innerText(),firstTitle);
 console.log("PASS simulated: three rapid drags while first save is held; controls + editing stay enabled, latest order survives navigation and reload, only two serialized writes");
 let orderWrites=0;const countOrders=(request:import("@playwright/test").Request)=>{if(new URL(request.url()).pathname==="/api/alvin-ganteng/order/"&&request.method()==="POST")orderWrites++;};page.on("request",countOrders);
 await dragRow(0,1,false);await page.keyboard.press("Escape");await page.mouse.up();await page.getByRole("status").filter({hasText:"Reordering canceled"}).waitFor();assert.equal(await rows.first().locator("h2").innerText(),firstTitle);assert.equal(orderWrites,0);page.off("request",countOrders);
 await page.waitForFunction(()=>[...document.querySelectorAll(".admin-content-list article")].every(row=>{const transform=getComputedStyle(row).transform;return !row.classList.contains("admin-row-dragging")&&(transform==="none"||Math.abs(new DOMMatrix(transform).m42)<1);}));
 const deleteRoute="**/api/alvin-ganteng/entries/*/";const previousCount=await rows.count();
 await page.route(deleteRoute,async route=>{if(route.request().method()!=="DELETE")return route.continue();await delay(700);await route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Simulasi hapus gagal."})});});
 page.once("dialog",d=>d.accept());await rows.first().getByRole("button",{name:/^Delete /}).click();
 await page.waitForFunction(count=>document.querySelectorAll(".admin-content-list article").length===count,previousCount-1,{timeout:450});
 await page.getByRole("alert").filter({hasText:"Simulasi hapus gagal"}).waitFor();assert.equal(await rows.count(),previousCount);await page.unroute(deleteRoute);
 console.log("PASS simulated: optimistic reorder and delete respond before delayed server result; both restore on failure");
 await dragRow(0,1);await page.getByRole("status").filter({hasText:"Draft order saved"}).waitFor();
 await page.reload();await rows.first().waitFor();assert.equal(await rows.first().locator("h2").innerText(),secondTitle);
 const keyboardHandle=page.getByRole("button",{name:`Reorder ${secondTitle}`,exact:true});await keyboardHandle.focus();await page.keyboard.press("ArrowDown");await page.getByRole("status").filter({hasText:"Draft order saved"}).waitFor();assert(await keyboardHandle.evaluate(element=>document.activeElement===element));await page.reload();await rows.first().waitFor();assert.equal(await rows.first().locator("h2").innerText(),firstTitle);
 await page.getByRole("button",{name:"Publish order",exact:true}).click();await page.getByRole("status").filter({hasText:"Public order updated"}).waitFor();
 assert.deepEqual((await publications()).filter(e=>e.kind==="experience").sort((a,b)=>a.position-b.position).map(e=>e.id),(await entries()).filter(e=>e.kind==="experience").sort((a,b)=>a.position-b.position).map(e=>e.id));console.log("PASS simulated: mouse drag, Escape cancel without writes, keyboard reorder, publication and reload persistence");
 await page.setViewportSize({width:390,height:844});await page.reload();await rows.first().waitFor();await rows.first().evaluate(element=>element.scrollIntoView({block:"start"}));
 const touch=await context.newCDPSession(page);await touch.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
 const touchStart=await rows.first().getByRole("button",{name:/^Reorder /}).boundingBox(),touchEnd=await rows.nth(1).getByRole("button",{name:/^Reorder /}).boundingBox();assert(touchStart&&touchEnd);
 const tx=touchStart.x+touchStart.width/2,ty=touchStart.y+touchStart.height/2,targetY=touchEnd.y+touchEnd.height/2+12;
 await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:tx,y:ty}]});
 for(let step=1;step<=18;step++){await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:tx,y:ty+(targetY-ty)*step/18}]});await delay(16);}
 await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.getByRole("status").filter({hasText:"Draft order saved"}).waitFor({timeout:5000});
 await page.reload();await rows.first().waitFor();assert.equal(await rows.first().locator("h2").innerText(),secondTitle);await page.screenshot({path:"artifacts/admin-drag-mobile.png"});await touch.detach();console.log("PASS simulated: touch drag saves and survives reload on a 390px screen");
 page.once("dialog",d=>d.accept());await rows.first().getByRole("button",{name:/^Delete /}).click();await page.getByRole("status").filter({hasText:"Content deleted"}).waitFor();
 await page.reload();await rows.first().waitFor();assert.equal(await rows.count(),previousCount-1);console.log("PASS simulated: successful optimistic reorder and delete persist after reload");
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:"artifacts/admin-mobile.png"});
 await page.setViewportSize({width:1440,height:1000});
 for(const kind of ["project","credential"]){await page.goto(`${origin}/alvin-ganteng/konten/${kind}`);await rows.first().waitFor();assert.equal(await page.getByRole("button",{name:/^Reorder /}).count(),await rows.count());}
 await page.goto(`${origin}/alvin-ganteng/konten/project`);await rows.first().waitFor();const hiddenFirst=(await entries()).filter(e=>e.kind==="project").sort((a,b)=>a.position-b.position)[0].id;
 await page.getByRole("textbox",{name:"Search content",exact:true}).fill("system");assert.equal(await rows.count(),2);await dragRow(0,1);await page.getByRole("status").filter({hasText:"Draft order saved"}).waitFor();
 assert.equal((await entries()).filter(e=>e.kind==="project").sort((a,b)=>a.position-b.position)[0].id,hiddenFirst);await page.reload();await rows.first().waitFor();await page.screenshot({path:"artifacts/admin-drag-projects.png"});
 await page.goto(`${origin}/alvin-ganteng/konten/profile`);await rows.first().waitFor();assert.equal(await page.getByRole("button",{name:/^Reorder /}).count(),0);assert.equal(await page.getByRole("button",{name:"Publish order",exact:true}).count(),0);
 console.log("PASS simulated: handles across content menus, filtered reorder preserves hidden entries, profile has no drag controls");
 await context.request.delete(`${origin}/api/alvin-ganteng/auth`,{headers:{Origin:origin}});assert.equal((await context.request.get(`${origin}/api/alvin-ganteng/entries`)).status(),401);
 assert.deepEqual(errors,[]);console.log("PASS simulated: responsive admin, logout revokes session, no browser runtime errors. Live Gemini is outside this fixture.");
}finally{if(browser)await browser.close();server.kill();await fixture.stop();await db.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
