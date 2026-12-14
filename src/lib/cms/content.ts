import { localized, projectDisplayName, projectDisplayYear, type Publication, type Data } from "./model";
import type { Profile, Experience, SoftwareProject, Achievement, Credential } from "../../data/portfolio";

export type ManagedProfile = Profile & { fullName: string; cardArtwork: string; university: string; universityLogo: string; semester?: number | null };
type CardSummary = { summary?: string };
type PhotoCaption = { caption?: string };
export type ManagedExperience = Experience & CardSummary & { caption: string; cropY: number; dateRange: string };
export type ManagedCredential = Credential & { document?: string };
export type ManagedProject = SoftwareProject & CardSummary & PhotoCaption & { url?: string; repository?: string; dateRange?: string };
export type SkillGroup = { id: string; title: string; icon: "design"|"frontend"|"backend"; description: string; skills: {name:string;icon:string;months?:number}[] };
export type Settings = {title:string;description:string;footerTitle:string;footerDescription:string;footerNote:string;skillsNote:string};

const experienceDateRanges: Record<string, Record<"id" | "en", string>> = {
  "experience-01": {id: "September–Desember 2026", en: "September–December 2026"},
  "experience-02": {id: "Februari–Mei 2026", en: "February–May 2026"},
  "experience-03": {id: "September–Desember 2025", en: "September–December 2025"},
};

const designTools = [
  {id: "tech-figma", name: "Figma", icon: "/images/tech/figma.svg", months: 20},
  {id: "tech-canva", name: "Canva", icon: "/images/tech/canva.svg", months: 24},
  {id: "tech-framer", name: "Framer", icon: "/images/tech/framer.webp", months: 8},
];
const hiddenTechIds = new Set([
  "tech-python", "tech-pytorch", "tech-scikitlearn", "tech-tensorflow",
  "tech-jupyter", "tech-matplotlib", "tech-googlecolab", "tech-figjam", ...designTools.map(tool => tool.id),
]);

export function contentFromRows(rows: Publication[], locale: "id"|"en") {
  const sorted = [...rows].sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id));
  const records = (kind: string): (Data & {id:string})[] => sorted.filter(r=>r.kind===kind).map(r=>({...localized(r.payload,locale),id:r.id}));
  const p = records("profile")[0];
  const profile = { name:"",initials:"",fullName:"",role:"",portrait:"",heroPortrait:"",aboutPortrait:"",cardArtwork:"",university:"",universityLogo:"",statistics:{projects:null,competitions:null,experience:null},email:null,available:false,location:"",bio:"",about:[],socialLinks:[],cvUrl:null, ...p, ...(p ? {statistics:{projects:p.projects||null,competitions:p.competitions||null,experience:p.experience??null},portrait:p.heroPortrait} : {}) } as ManagedProfile;
  // Preserve published profile copy while removing the retired tool from existing lists.
  const cleanTools = (text: string) => text.replace("Figma & FigJam", "Figma").replace("Figma, FigJam, and Framer", "Figma and Framer").replace("Figma, FigJam, dan Framer", "Figma dan Framer");
  profile.bio = cleanTools(profile.bio);
  profile.about = profile.about.map(cleanTools);
  const groups = records("skill_group");
  const tools = records("tech_item") as unknown as {id:string;name:string;icon:string}[];
  const activeGroups = ["frontend", "backend"].flatMap(icon => groups.filter(group => group.icon === icon)) as unknown as SkillGroup[];
  const designGroup: SkillGroup = {
    id: "design",
    title: "UI/UX & Product Design",
    icon: "design",
    description: locale === "id" ? "Riset pengguna, eksplorasi ide, dan pembuatan prototipe." : "User research, idea exploration, and prototyping.",
    skills: designTools,
  };
  return {
    profilePresent: Boolean(p), profile,
    experiences: records("experience").map(e => ({
      ...e,
      type: e.role,
      photos: [e.photo || null],
      dateRange: e.dateRange || experienceDateRanges[e.id]?.[locale] || "",
    })) as unknown as ManagedExperience[],
    softwareProjects: (records("project") as unknown as ManagedProject[]).map(project => ({
      ...project,
      title: projectDisplayName(project.id, project.title),
      year: projectDisplayYear(project.id, project.year),
    })),
    achievements: records("achievement") as unknown as (Achievement & CardSummary & PhotoCaption)[],
    credentials: records("credential") as unknown as ManagedCredential[],
    skillGroups: groups.length ? [designGroup, ...activeGroups] : [],
    techItems: tools.length ? [...designTools, ...tools.filter(tool => !hiddenTechIds.has(tool.id) && tool.name.trim().toLowerCase() !== "figjam")] : [],
    settings: {title:"Portofolio",description:"",footerTitle:"",footerDescription:"",footerNote:"",skillsNote:"",...records("site_settings")[0]} as Settings,
  };
}
