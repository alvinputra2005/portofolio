import { z } from "zod";

export const kinds = ["profile", "experience", "project", "credential", "skill_group", "tech_item", "site_settings"] as const;
export type ContentKind = typeof kinds[number];
export type Data = Record<string, unknown>;
export type Payload = { id: Data; en: Data };
export type ContentEntry = { id: string; kind: ContentKind; position: number; draft: Payload; updated_at: string; published_at?: string | null };
// Historical publications remain readable; Achievements has no admin schema or write API.
export type Publication = { id: string; kind: ContentKind | "achievement"; position: number; payload: Payload; published_at?: string };
export type Field = { key: string; label: string; type?: "text" | "textarea" | "lines" | "number" | "boolean" | "select" | "image" | "pdf" | "gallery" | "socials" | "skills"; required?: boolean; translate?: boolean; options?: string[]; optional?: boolean };

export const defaultCaptionLimit = 140;
export const maxCaptionLimit = 200;

export function captionLength(value: unknown) {
  return typeof value === "string" ? [...value.trim()].length : 0;
}
const text = (key: string, label: string, required = false): Field => ({ key, label, required, translate: true });
const description: Field = { ...text("description", "Description", true), type: "textarea" };
const logo: Field = { key: "logo", label: "Logo", type: "image" };
const gallery: Field = { key: "photos", label: "Documentation (up to 4 images)", type: "gallery" };
const placeholder: Field = { key: "isPlaceholder", label: "Sample content", type: "boolean" };
const captionFields: Field[] = [
  {...text("caption", "Photo hover caption"), type: "textarea", optional: true},
  {key: "captionLimit", label: "Caption character limit", type: "number", optional: true},
];
const articleFields: Field[] = [
  {...text("summary", "Card summary"), type: "textarea", optional: true},
  {...text("detailContext", "Article detail — Background"), type: "textarea", optional: true},
  {...text("detailContribution", "Article detail — Process and contribution"), type: "textarea", optional: true},
  {...text("detailOutcome", "Article detail — Outcome"), type: "textarea", optional: true},
];
export const definitions: Record<ContentKind, { label: string; singleton?: boolean; fields: Field[] }> = {
  profile: { label: "Profile", singleton: true, fields: [text("name", "Display name", true), text("fullName", "Full name", true), text("initials", "Initials"), text("role", "Role or profession", true), { ...text("bio", "Bio", true), type: "textarea" }, { ...text("about", "About (one paragraph per line)", true), type: "lines" }, { key: "heroPortrait", label: "Hero photo", type: "image" }, { key: "aboutPortrait", label: "Profile card photo", type: "image" }, { key: "cardArtwork", label: "Profile card background", type: "image" }, text("university", "Profile card institution"), { key: "universityLogo", label: "Institution logo", type: "image" }, text("email", "Email"), text("location", "Location"), { key: "available", label: "Available for projects", type: "boolean" }, text("projects", "Projects completed (e.g. 10+)"), text("competitions", "Competitions entered"), { key: "semester", label: "Current semester", type: "number", optional: true }, { key: "experience", label: "Years of experience", type: "number" }, { key: "socialLinks", label: "Social links", type: "socials" }, { key: "cvUrl", label: "CV (PDF)", type: "pdf" }] },
  experience: { label: "Experience", fields: [text("company", "Organization", true), text("role", "Role", true), text("period", "Duration or period", true), {...text("dateRange", "Date range"), optional: true}, description, ...articleFields, logo, { key: "photo", label: "Documentation photo", type: "image" }, ...captionFields, { key: "cropY", label: "Vertical photo crop (0–100)", type: "number" }, placeholder] },
  project: { label: "Projects", fields: [text("title", "Application name", true), { key: "category", label: "Category", type: "select", options: ["SaaS", "SCM", "ERP", "Web", "Mobile", "Lainnya"], required: true }, text("year", "Year"), text("role", "Role", true), {...text("projectType", "Project type"), optional: true}, {...text("dateRange", "Development date range"), optional: true}, description, ...articleFields, logo, text("url", "Application link"), text("repository", "Repository link"), gallery, ...captionFields, placeholder] },
  credential: { label: "Credentials", fields: [{ key: "kind", label: "Type", type: "select", options: ["certificate", "award", "activity"], required: true }, text("title", "Title", true), text("issuer", "Issuer", true), text("year", "Year", true), description, {...gallery, label: "Document images (up to 4)"}, { key: "document", label: "PDF document", type: "pdf" }, placeholder] },
  skill_group: { label: "Skill Groups", fields: [text("title", "Group name", true), { key: "icon", label: "Group icon", type: "select", options: ["frontend", "backend", "aiml"], required: true }, description, { key: "skills", label: "Tools and durations", type: "skills" }] },
  tech_item: { label: "Technologies & Tools", fields: [text("name", "Technology name", true), { key: "icon", label: "Icon", type: "image" }] },
  site_settings: { label: "Settings", singleton: true, fields: [text("title", "Site title", true), description, text("footerTitle", "Footer title", true), text("footerDescription", "Footer description", true), text("footerNote", "Footer note"), text("skillsNote", "Skill duration note")] },
};
const safeLink = z.string().max(2000).refine(s => !s || /^(https?:\/\/|mailto:|tel:)/i.test(s), "Enter a valid HTTP, HTTPS, email or telephone link.");
export const assetSchema = z.string().max(2048).refine(s => !s || /^media:[0-9a-f-]{36}$/.test(s) || /^\/images\/[\w./-]+$/.test(s) || /^\/documents\/[\w./-]+$/.test(s), "Choose a file from the media library.");
function fieldSchema(field: Field, english: boolean): z.ZodType {
  if (field.key === "captionLimit") return z.number().int().min(1).max(maxCaptionLimit).nullable();
  let schema: z.ZodType;
  switch (field.type) {
    case "number": schema = field.key === "cropY" ? z.number().finite().min(0).max(100) : z.number().finite().min(0).max(1000).nullable(); break;
    case "boolean": schema = z.boolean(); break;
    case "select": schema = z.enum(field.options as [string, ...string[]]); break;
    case "image": case "pdf": schema = assetSchema; break;
    case "gallery": schema = z.array(assetSchema.nullable()).max(4); break;
    case "lines": schema = z.array(z.string().trim().max(10000)).max(20).transform(lines=>lines.filter(Boolean)).pipe(z.array(z.string()).min(!english&&field.required?1:0)); break;
    case "socials": schema = z.array(z.object({ label: z.string().min(1).max(100), icon: z.enum(["whatsapp", "instagram", "email", "github", "linkedin"]), href: safeLink.nullable() })).max(10); break;
    case "skills": schema = z.array(z.object({ name: z.string().trim().min(1).max(100), icon: assetSchema, months: z.number().int().min(0).max(1200) })).max(50); break;
    default: schema = ["url", "repository"].includes(field.key) ? safeLink : field.key==="email" ? z.union([z.email(),z.literal("")]) : z.string().trim().max(20000).min(!english && field.required ? 1 : 0);
  }
  return schema;
}
export function payloadSchema(kind: ContentKind) {
  const fields = definitions[kind].fields;
  return z.object({ id: z.object(Object.fromEntries(fields.map(f => [f.key, f.optional ? fieldSchema(f, false).optional() : fieldSchema(f, false)]))).strict(), en: z.object(Object.fromEntries(fields.filter(f => f.translate).map(f => [f.key, fieldSchema(f, true).optional()]))).strict() }).superRefine((payload, context) => {
    // Only enforce configured limits so older entries can still be edited.
    const limit = payload.id.captionLimit === null ? defaultCaptionLimit : payload.id.captionLimit;
    if (typeof limit !== "number" || captionLength(localized(payload, "en").caption) <= limit) return;
    context.addIssue({code: "custom", path: [payload.en.caption ? "en" : "id", "caption"], message: `Photo hover caption must be ${limit} characters or fewer.`});
  });
}
export function emptyPayload(kind: ContentKind): Payload {
  return { id: Object.fromEntries(definitions[kind].fields.map(f => [f.key, f.key === "captionLimit" ? defaultCaptionLimit : f.type === "number" ? (f.key === "cropY" ? 50 : null) : f.type === "boolean" ? false : ["lines", "gallery", "socials", "skills"].includes(f.type || "") ? [] : f.type === "select" ? f.options![0] : ""])), en: {} };
}
export function localized(payload: Payload, locale: "id" | "en"): Data {
  if (locale === "id") return payload.id;
  return { ...payload.id, ...Object.fromEntries(Object.entries(payload.en).filter(([, v]) => v !== "" && v != null && (!Array.isArray(v) || v.length > 0))) };
}
export function projectCategoryLabel(category: string) {
  return category === "Lainnya" ? "Other" : category;
}
const projectNameDefaults: Record<string, { name: string; placeholders: string[] }> = {
  "project-scm": {name: "WaspadAI", placeholders: ["SCM system name", "Nama sistem SCM"]},
  "project-saas": {name: "Nolla", placeholders: ["SaaS application name", "Nama aplikasi SaaS"]},
  "project-erp": {name: "Brighter Sukomulyo", placeholders: ["ERP system name", "Nama sistem ERP"]},
};
export function projectDisplayName(id: string, title: string) {
  const project = projectNameDefaults[id];
  return project?.placeholders?.includes(title.trim()) ? project.name : title;
}

export function projectDisplayYear(id: string, year = "") {
  const value = year.trim();
  if (id === "project-scm" && ["", "Development year", "Tahun pengembangan"].includes(value)) {
    // WaspadAI was presented at APTIKOMFEST 2026.
    return "2026";
  }
  return value;
}
export function entryTitle(entry: Pick<ContentEntry, "draft" | "kind">) { const draft = localized(entry.draft, "en"); return String(draft.title || draft.name || draft.role || definitions[entry.kind].label); }
export function mediaIds(value: unknown): string[] {
  const found = new Set<string>();
  function walk(v: unknown) { if (typeof v === "string" && /^media:[0-9a-f-]{36}$/.test(v)) found.add(v.slice(6)); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); }
  walk(value); return [...found];
}
export function mapStrings<T>(value: T, fn: (v: string) => string): T {
  if (typeof value === "string") return fn(value) as T;
  if (Array.isArray(value)) return value.map(v => mapStrings(v, fn)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,mapStrings(v,fn)])) as T;
  return value;
}
