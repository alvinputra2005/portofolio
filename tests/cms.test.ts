import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {initialPublications} from "../src/lib/cms/initial";
import {contentFromRows} from "../src/lib/cms/content";
import {kinds,definitions,captionLength,defaultCaptionLimit,emptyPayload,localized,maxCaptionLimit,mediaIds,payloadSchema} from "../src/lib/cms/model";
import {makeDesign,designSchema,applySuggestion,changeTemplate,normalizeDesign} from "../src/lib/mockup/model";
import {localAdminAllowed} from "../src/lib/admin/local-access";

test("direct local admin access is opt-in, loopback-only, and never enabled in production",()=>{
 const allowed={enabled:"true",nodeEnv:"development",host:"127.0.0.1:3000"};assert(localAdminAllowed(allowed));assert(localAdminAllowed({...allowed,host:"localhost:3000"}));assert(localAdminAllowed({...allowed,host:"[::1]:3000"}));
 for(const nodeEnv of ["production","test",undefined])assert(!localAdminAllowed({...allowed,nodeEnv}));
 for(const host of ["example.com","localhost.example.com","192.168.1.2:3000","example.com@localhost:3000",null])assert(!localAdminAllowed({...allowed,host}));
 assert(!localAdminAllowed({...allowed,enabled:"false"}));assert(!localAdminAllowed({...allowed,forwardedHost:"example.com"}));assert(!localAdminAllowed({...allowed,forwardedFor:"203.0.113.10"}));
});

test("seed preserves existing content, captions and crop, with schema-valid bilingual payloads",()=>{
 const rows=initialPublications();assert.equal(rows.length,32);rows.filter(r=>r.kind!=="achievement").forEach(r=>assert.doesNotThrow(()=>payloadSchema(r.kind as typeof kinds[number]).parse(r.payload)));
 const id=contentFromRows(rows,"id"),en=contentFromRows(rows,"en");assert.equal(id.profile.name,"Alvin");assert.equal(id.experiences.length,3);assert.equal(id.experiences[2].cropY,72);assert(id.experiences[0].caption.length>0);assert.notEqual(id.experiences[0].caption,en.experiences[0].caption);
 assert.deepEqual(id.skillGroups.map(group=>group.id),["design","frontend","backend"]);
 assert.deepEqual(id.techItems.slice(0,3).map(tool=>tool.name),["Figma","Canva","Framer"]);
 assert.equal(id.techItems.length,10);
 const reordered=contentFromRows(rows.map(r=>r.id==="experience-03"?{...r,position:-1}:r),"id");assert.equal(reordered.experiences[0].cropY,72);assert.equal(reordered.experiences[0].photos[0],"/images/experience/asprak-alpro.jpeg");
});
test("projects preserve curated CMS order while legacy project years remain correct in both locales",()=>{
 const waspadai = initialPublications().find(row => row.id === "project-scm")!;
 const finable = {...waspadai, id:"finable", position:waspadai.position-1, payload:{id:{...waspadai.payload.id,title:"Finable",year:"2025"},en:{}}};
 for (const locale of ["id", "en"] as const) {
  const projects = contentFromRows([finable, waspadai], locale).softwareProjects;
  assert.deepEqual(projects.map(({title, year}) => [title, year]), [["Finable", "2025"], ["WaspadAI", "2026"]]);
 }
});
test("empty database stays empty and English falls back by field",()=>{
 const empty=contentFromRows([],"id");assert.equal(empty.profilePresent,false);assert.equal(empty.profile.name,"");assert.equal(empty.experiences.length,0);assert.equal(empty.softwareProjects.length,0);assert.equal(empty.credentials.length,0);
 assert.deepEqual(localized({id:{title:"Judul",description:"Deskripsi"},en:{title:"",description:"English"}},"en"),{title:"Judul",description:"English"});
});
test("payload validation rejects unsafe links, malformed media and invalid crop",()=>{
 const p=emptyPayload("project");assert(!payloadSchema("project").safeParse(p).success);Object.assign(p.id,{title:"Proyek",year:"2026",role:"Developer",description:"Sistem"});assert(payloadSchema("project").safeParse(p).success);
 p.id.url="javascript:alert(1)";assert(!payloadSchema("project").safeParse(p).success);p.id.url="https://example.com";p.id.logo="https://evil.invalid/image.png";assert(!payloadSchema("project").safeParse(p).success);
 const e=initialPublications().find(r=>r.kind==="experience")!.payload;e.id.cropY=101;assert(!payloadSchema("experience").safeParse(e).success);
 assert.deepEqual(mediaIds({photos:["media:11111111-1111-4111-a111-111111111111","media:11111111-1111-4111-a111-111111111111"]}),["11111111-1111-4111-a111-111111111111"]);
});
test("AI suggestions preserve locked elements and original assets; invalid code-like output rejected",()=>{
 const design=makeDesign("browser","Waspadai","Deskripsi","media:11111111-1111-4111-a111-111111111111",["media:22222222-2222-4222-a222-222222222222"]);design.nodes[1].locked=true;
 const suggestion=structuredClone(design);suggestion.nodes[1].x=1200;suggestion.nodes[4].asset="/images/other.png";suggestion.nodes[2].fontSize=65;
 const applied=applySuggestion(design,suggestion);assert.deepEqual(applied.nodes[1],design.nodes[1]);assert.equal(applied.nodes[4].asset,design.nodes[4].asset);assert.equal(applied.nodes[2].fontSize,65);
 assert.throws(()=>designSchema.parse({...design,background:"url(javascript:bad)"}));assert.throws(()=>applySuggestion(design,{...design,nodes:design.nodes.slice(1)}));
});
test("square mockups have exactly two stable slots and keep locked files through device changes",()=>{
 const design=makeDesign("phone","Judul","Deskripsi","",["/images/one.png","/images/two.png"]);design.nodes[5].label="Layar penting";design.nodes[5].locked=true;
 assert.equal(design.width,1200);assert.equal(design.height,1200);assert.equal(design.nodes.filter(node=>node.type==="screenshot").length,2);
 const desktop=changeTemplate(design,"browser");assert.deepEqual(desktop.nodes[5],design.nodes[5]);assert.equal(desktop.nodes[4].asset,"/images/one.png");assert.equal(desktop.nodes[4].frame,"browser");assert.doesNotThrow(()=>designSchema.parse(desktop));
 assert.throws(()=>designSchema.parse({...design,nodes:design.nodes.filter(node=>node.id!=="screen-1")}));assert.throws(()=>designSchema.parse({...design,nodes:[...design.nodes,{...design.nodes[4],id:"screen-2"}]}));
});
test("legacy portrait and classic designs migrate to square without losing source references",()=>{
 const current=makeDesign("browser","Nama aplikasi","Deskripsi","/images/logo.png",["/images/one.png","/images/two.png"]);
 const third={...current.nodes[4],id:"screen-2",asset:"/images/three.png"};
 for(const [width,height,presentation]of [[1600,1000,"classic"],[1200,1712,"showcase"]]){
  const old={...current,width,height,presentation,showcase:{...current.showcase,headline:"Legacy headline",tagline:"Legacy handwriting"},nodes:[...current.nodes,third]};
  const migrated=normalizeDesign(old);assert.equal(migrated.width,1200);assert.equal(migrated.height,1200);assert.equal(migrated.nodes.filter(node=>node.type==="screenshot").length,2);assert.deepEqual(migrated.archivedAssets,["/images/three.png"]);assert.equal(migrated.showcase.footer,"Deskripsi");assert(!("headline"in migrated.showcase));assert(!("tagline"in migrated.showcase));assert.doesNotThrow(()=>designSchema.parse(migrated));
 }
});

test("photo caption limits apply to the public caption while older entries can still be saved",()=>{
 for(const kind of ["experience","project"] as const){
  const initial=initialPublications().find(row=>row.kind===kind)!.payload;
  assert.equal(initial.id.captionLimit,defaultCaptionLimit);
  const payload={id:{...initial.id,caption:"The archived caption can be longer.",captionLimit:3},en:{...initial.en,caption:"A😀B"}};
  assert.equal(captionLength(payload.en.caption),3);
  assert(payloadSchema(kind).safeParse(payload).success);
  assert(!payloadSchema(kind).safeParse({...payload,en:{...payload.en,caption:"A😀BC"}}).success);
  assert(!payloadSchema(kind).safeParse({...payload,en:{...payload.en,caption:""}}).success);
  assert(!payloadSchema(kind).safeParse({...payload,id:{...payload.id,captionLimit:maxCaptionLimit+1}}).success);
  const legacy=structuredClone(initial);
  delete legacy.id.captionLimit;
  legacy.en.caption="A".repeat(maxCaptionLimit+1);
  assert(payloadSchema(kind).safeParse(legacy).success);
 }
});

test("saved default phones become slimmer without moving custom or locked layouts",()=>{
 const old=makeDesign("phone","Judul","Deskripsi","",["/images/one.png","/images/two.png"]);old.showcase.popups=true;
 Object.assign(old.nodes[4],{x:300,y:450,width:270,height:495,rotation:-7});Object.assign(old.nodes[5],{x:570,y:310,width:250,height:500,rotation:7});
 const slimmer=normalizeDesign(old);assert.equal(slimmer.showcase.popups,false);assert.deepEqual(slimmer.nodes.map(node=>node.asset),old.nodes.map(node=>node.asset));assert.deepEqual(normalizeDesign(slimmer),slimmer);
 const formerLarge=structuredClone(slimmer);
 Object.assign(formerLarge.nodes[4],{x:250,y:360,width:370,height:680});
 Object.assign(formerLarge.nodes[5],{x:600,y:315,width:350,height:643});
 assert.deepEqual(normalizeDesign(formerLarge),slimmer);
 for(const node of slimmer.nodes.filter(node=>node.frame==="phone")) {
  assert(node.width<300);
  assert(node.height/node.width>2.1);
 }
 const mixed=makeDesign("combined","Judul","","",["/images/one.png","/images/two.png"]);
 const formerMixed=structuredClone(mixed);
 Object.assign(formerMixed.nodes[5],{x:760,y:320,width:320,height:588});
 assert.deepEqual(normalizeDesign(formerMixed),mixed);
 old.nodes[4].x=120;old.nodes[5].locked=true;const custom=normalizeDesign(old);assert.deepEqual(custom.nodes[4],old.nodes[4]);assert.deepEqual(custom.nodes[5],old.nodes[5]);
});
test("city photo remains subtle and user overlays and names survive AI revisions",()=>{
 const design=makeDesign("phone","Judul","Deskripsi","",["/images/one.png"]);assert.equal(design.cityPhoto.opacity,.1);assert.equal(design.cityPhoto.cropY,70);assert.equal(design.nodes[5].asset,"/images/one.png");
 design.overlay={preset:"city",opacity:.12};design.nodes[4].label="Dashboard";const proposal=structuredClone(design);proposal.cityPhoto.opacity=.2;proposal.overlay={preset:"dots",opacity:.3};proposal.nodes[4].label="AI rename";proposal.showcase.footer="AI changed footer";
 const applied=applySuggestion(design,proposal);assert.deepEqual(applied.cityPhoto,design.cityPhoto);assert.deepEqual(applied.overlay,design.overlay);assert.deepEqual(applied.showcase,design.showcase);assert.equal(applied.nodes[4].label,"Dashboard");
 assert.throws(()=>designSchema.parse({...design,cityPhoto:{...design.cityPhoto,opacity:.61}}));assert.throws(()=>designSchema.parse({...design,overlay:{preset:"city",opacity:.31}}));assert.throws(()=>designSchema.parse({...design,showcase:{...design.showcase,prototypeUrl:"javascript:alert(1)"}}));
});
test("PostgreSQL policies isolate drafts, protect admin membership, and publish snapshots atomically",async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema storage;
 create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
 grant usage on schema public,auth,storage to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;grant all on storage.objects to authenticated;
 insert into auth.users values ('aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb');`);
 const sql=await readFile(new URL("../supabase/migrations/001_portfolio.sql",import.meta.url),"utf8");await db.exec(sql);
 await db.exec(`insert into public.portfolio_admins(user_id) values('aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa');insert into public.content_entries(id,kind,position,draft) values('test-project','project',0,'{"id":{"title":"Old"},"en":{}}');`);
 await db.exec("set role anon");assert.equal((await db.query<{ok:boolean}>("select public.is_portfolio_admin() ok")).rows[0].ok,false);
 await assert.rejects(()=>db.query("select * from public.content_entries"));assert.equal((await db.query("select * from public.content_publications")).rows.length,0);await assert.rejects(()=>db.query("insert into public.content_entries(id,kind,draft) values('bad','project','{}')"));
 await db.exec("reset role;set role authenticated;select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',false)");assert.equal((await db.query("select * from public.content_entries")).rows.length,0);await assert.rejects(()=>db.query("insert into public.portfolio_admins(user_id) values('bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb')"));await assert.rejects(()=>db.query("insert into storage.objects(bucket_id,name) values('portfolio-media','bad')"));
 await db.exec("reset role;set role authenticated;select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',false)");assert.equal((await db.query("select * from public.content_entries")).rows.length,1);
 let stamp=(await db.query<{stamp:string}>("select updated_at::text stamp from public.content_entries where id='test-project'")).rows[0].stamp;
 await db.query("select public.publish_portfolio_entry('test-project',$1::timestamptz)",[stamp]);
 await db.exec(`update public.content_entries set draft='{"id":{"title":"Draft new"},"en":{}}' where id='test-project'`);
 await db.exec("reset role;set role anon");const pub=await db.query<{payload:{id:{title:string}}}>("select payload from public.content_publications");assert.equal(pub.rows[0].payload.id.title,"Old");
 await db.exec("reset role;set role authenticated;select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',false)");await assert.rejects(()=>db.query("select public.publish_portfolio_entry('test-project',$1::timestamptz)",[stamp]));stamp=(await db.query<{stamp:string}>("select updated_at::text stamp from public.content_entries")).rows[0].stamp;await db.query("select public.publish_portfolio_entry('test-project',$1::timestamptz)",[stamp]);
 await db.exec("reset role;set role anon");assert.equal((await db.query<{payload:{id:{title:string}}}>("select payload from public.content_publications")).rows[0].payload.id.title,"Draft new");
 await db.exec("reset role");await db.exec(sql);assert.equal((await db.query("select * from public.content_entries")).rows.length,1);
  await db.exec(`insert into public.content_entries(id,kind,position,draft) values('second','project',1,'{"id":{"title":"Second"},"en":{}}');insert into public.portfolio_media(id,name,mime,size,private_path) values('11111111-1111-4111-a111-111111111111','private.png','image/png',10,'private.png');`);
  await db.exec("set role anon");assert.equal((await db.query("select * from public.portfolio_media")).rows.length,0);await db.exec("reset role;set role authenticated;select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',false)");
  await db.query("select public.reorder_portfolio_entries($1::text[],'project',false)",[["second","test-project"]]);assert.equal((await db.query<{id:string}>("select id from public.content_entries order by position")).rows[0].id,"second");
  await assert.rejects(()=>db.query("select public.reorder_portfolio_entries($1::text[],'project',true)",[["second","second"]]));
 await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',false)");await db.query("delete from public.content_publications where id='test-project'");await db.exec("reset role;set role anon");assert.equal((await db.query("select * from public.content_publications")).rows.length,0);
 }finally{await db.close();}
});


test("retired achievement management preserves historical publications and award credentials",()=>{
 assert(!kinds.some(kind=>String(kind)==="achievement"));
 assert(!Object.hasOwn(definitions,"achievement"));
 const rows=initialPublications();
 assert(rows.some(row=>row.kind==="achievement"));
 assert(contentFromRows(rows,"en").achievements.length>0);
 assert(kinds.includes("credential"));
});


test("mockup background selection survives layout changes and legacy designs default to city",()=>{
 const current=makeDesign("phone","SobatNira","Production traceability","",[]);
 current.cityPhoto.source="sugarcane";
 assert.equal(designSchema.parse(current).cityPhoto.source,"sugarcane");
 assert.equal(changeTemplate(current,"combined").cityPhoto.source,"sugarcane");
 const {source,...legacyPhoto}=current.cityPhoto;void source;
 assert.equal(designSchema.parse({...current,cityPhoto:legacyPhoto}).cityPhoto.source,"city");
 assert(!designSchema.safeParse({...current,cityPhoto:{...current.cityPhoto,source:"unsupported"}}).success);
});


test("Balinese temple background stays selected after changing the mockup layout",()=>{
 const design=makeDesign("phone","SARASTRA","Smart tourism","",[]);
 design.cityPhoto.source="bali-temple";
 assert.equal(designSchema.parse(design).cityPhoto.source,"bali-temple");
 assert.equal(changeTemplate(design,"combined").cityPhoto.source,"bali-temple");
});


test("penjor background accepts stronger photo visibility and survives layout changes",()=>{
 const design=makeDesign("phone","SARASTRA","Smart tourism","",[]);
 design.cityPhoto={source:"bali-penjor",enabled:true,opacity:.5,cropY:25};
 assert.equal(designSchema.parse(design).cityPhoto.source,"bali-penjor");
 assert.equal(changeTemplate(design,"combined").cityPhoto.opacity,.5);
 assert(!designSchema.safeParse({...design,cityPhoto:{...design.cityPhoto,opacity:.61}}).success);
});


test("financial education background stays selected across mockup layouts",()=>{
 const design=makeDesign("phone","Finable","Accessible financial learning","",[]);
 design.cityPhoto={source:"financial-learning",enabled:true,opacity:.25,cropY:45};
 assert.equal(designSchema.parse(design).cityPhoto.source,"financial-learning");
 assert.deepEqual(changeTemplate(design,"combined").cityPhoto,design.cityPhoto);
});
